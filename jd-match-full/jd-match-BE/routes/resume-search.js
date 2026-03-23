const express = require('express');
const router = express.Router();
const { pgPool, pg } = require('../config/database');
const { BedrockRuntime } = require('@aws-sdk/client-bedrock-runtime');

// Configure AWS Bedrock
const bedrockRuntime = new BedrockRuntime({
  region: process.env.AWS_REGION || 'us-east-1',
});

// Global caches for performance optimization
const jdCache = new Map(); // Cache for job description analysis

// Helper function for delay
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// Retry function with exponential backoff
async function retryWithExponentialBackoff(fn, maxRetries = 5, initialDelay = 1000) {
  let retries = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (error.name === 'ThrottlingException' && retries < maxRetries) {
        const delayTime = initialDelay * Math.pow(2, retries);
        console.log(`Rate limited. Retrying in ${delayTime}ms... (Attempt ${retries + 1}/${maxRetries})`);
        await delay(delayTime);
        retries++;
      } else {
        throw error;
      }
    }
  }
}

// Helper function to parse LLM output
const parseLLMOutput = (responseText) => {
  try {
    // Remove any code block marks and clean the text
    responseText = responseText
      .trim()
      .replace(/^\`\`\`json|\`\`\`|\`/g, '')
      .replace(/\n/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Try parsing as JSON
    return JSON.parse(responseText);
  } catch (error) {
    console.error(`Could not parse LLM output as JSON: ${error}`);
    console.log('Output was:\n', responseText);
    return null;
  }
};

/**
 * Step 1: Extract tags from JD using LLM to search the DB table
 * This function extracts key information from a job description using Claude AI model
 */
async function extractJdTags(jdText) {
  const prompt = `Given the following job description, extract:
- Skills (comma-separated list of ALL technical skills, frameworks, tools, and specialized knowledge areas required)
- Programming Languages (comma-separated list of programming languages only)
- Years of experience required (integer, use the highest if a range is provided, or estimate if not explicit)
- Job title (primary role/position being advertised)

Important guidelines:
1. For Skills, include ALL technical skills, frameworks, platforms (like AWS), and specialized knowledge areas, but NOT programming languages.
2. For Programming Languages, ONLY include actual programming languages (Java, Python, etc.)
3. Make sure to separate each skill and language with commas.
4. Be comprehensive - include ALL skills and technologies mentioned in the description.

Respond ONLY with valid JSON using the keys: 'Skills', 'Programming Languages', 'Years of experience', 'Job title'.

Job Description:
${jdText}`;

  try {
    // Check cache first
    const cacheKey = jdText.trim();
    if (jdCache.has(cacheKey)) {
      console.log('Using cached JD tags');
      return jdCache.get(cacheKey);
    }
    
    // Wrap the API call in the retry function
    const result = await retryWithExponentialBackoff(async () => {
      const response = await bedrockRuntime.invokeModel({
        modelId: "arn:aws:bedrock:us-east-1:533267224629:inference-profile/us.anthropic.claude-3-7-sonnet-20250219-v1:0",
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: "bedrock-2023-05-31",
          max_tokens: 1000,
          messages: [
            {
              role: "user",
              content: prompt
            }
          ]
        }),
      });
      
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      const content = responseBody.content[0].text;
      return parseLLMOutput(content);
    });
    
    // Add to cache
    jdCache.set(cacheKey, result);
    
    return result;
  } catch (error) {
    console.error('Error extracting JD tags:', error);
    return null;
  }
}

/**
 * Step 2 & 3: Search the query in the DB table and get the results
 * This function matches resumes based on JD tags extracted in Step 1
 */
router.post('/match', async (req, res) => {
  try {
    // Create unique timer label with timestamp to avoid duplicate labels
    const timeLabel = `matchResumes_${Date.now()}`;
    console.time(timeLabel);
    const {
      jobDescription,
      jobTitle,
      skillsRequired,
      programmingLanguages,
      yearsOfExperience,
      extractFromJd = true, // Default to true if not provided
      topN,
      threshold
    } = req.body;

    // Validate request - job description is required only when using AI extraction
    if (extractFromJd && !jobDescription) {
      return res.status(400).json({ error: 'Job description is required for AI extraction' });
    }
    
    // Validate that at least one search criteria is provided when using manual entry
    if (!extractFromJd && !jobTitle && (!skillsRequired || skillsRequired.length === 0) && 
        (!programmingLanguages || programmingLanguages.length === 0) && 
        (yearsOfExperience === undefined || yearsOfExperience === 0)) {
      return res.status(400).json({ error: 'At least one search criteria is required for manual entry' });
    }

    let jdTags;
    
    // Check if we should use manual entries or AI extraction
    if (!extractFromJd && (jobTitle || skillsRequired?.length || programmingLanguages?.length || yearsOfExperience !== undefined)) {
      console.log('Using manual input for job requirements...');
      // Create jdTags from manual inputs
      jdTags = {
        'Job title': jobTitle || '',
        'Skills': Array.isArray(skillsRequired) ? skillsRequired.join(', ') : (skillsRequired || ''),
        'Programming Languages': Array.isArray(programmingLanguages) ? programmingLanguages.join(', ') : (programmingLanguages || ''),
        'Years of experience': yearsOfExperience || 0
      };
    } else {
      // Step 1: Extract job requirements using LLM
      console.log('Extracting job requirements from description...');
      jdTags = await extractJdTags(jobDescription);
      
      if (!jdTags) {
        return res.status(500).json({ error: 'Failed to extract job requirements' });
      }
    }

    console.log('Using tags:', jdTags, 'extractFromJd:', extractFromJd);
    
    // Step 2: Build search query for database
    let query = `
      SELECT 
        id,
        filename, 
        job_title, 
        years_of_experience, 
        skills, 
        programming_languages
      FROM resume_profiles
      WHERE 1=1
    `;
    
    const queryParams = [];
    let paramCount = 1;

    // Check if we have any filters to apply
    let hasFilters = false;

    // Years of experience filter (if specified and > 0)
    if (jdTags['Years of experience'] && jdTags['Years of experience'] > 0) {
      query += ` AND years_of_experience >= $${paramCount}`;
      queryParams.push(jdTags['Years of experience']);
      paramCount++;
      hasFilters = true;
    }

    // Build skills filter with partial matching
    if (jdTags['Skills'] && jdTags['Skills'].trim() !== '') {
      const skillsList = jdTags['Skills'].split(',').map(s => s.trim()).filter(s => s !== '');
      if (skillsList.length > 0) {
        const skillConditions = skillsList.map(skill => {
          queryParams.push(`%${skill.toLowerCase()}%`);
          return `LOWER(skills) LIKE $${paramCount++}`;
        });
        query += ` AND (${skillConditions.join(' OR ')})`;
        hasFilters = true;
      }
    }

    // Build programming languages filter with partial matching
    if (jdTags['Programming Languages'] && jdTags['Programming Languages'].trim() !== '') {
      const langsList = jdTags['Programming Languages'].split(',').map(l => l.trim()).filter(l => l !== '');
      if (langsList.length > 0) {
        const langConditions = langsList.map(lang => {
          queryParams.push(`%${lang.toLowerCase()}%`);
          return `LOWER(programming_languages) LIKE $${paramCount++}`;
        });
        query += ` AND (${langConditions.join(' OR ')})`;
        hasFilters = true;
      }
    }
    
    // Add job title filter (optional) when specifically provided in manual mode
    // or when requested in AI mode via configuration
    if (jdTags['Job title'] && jdTags['Job title'].trim() !== '') {
      // For manual mode, always filter by job title
      // For AI extraction mode, only filter if explicitly requested (commented out for now)
      if (!extractFromJd) {
        queryParams.push(`%${jdTags['Job title'].toLowerCase()}%`);
        query += ` AND LOWER(job_title) LIKE $${paramCount++}`;
        hasFilters = true;
      }
    }
    
    // If no filters were applied in manual mode, add a warning
    if (!extractFromJd && !hasFilters) {
      console.warn('Warning: No filters were applied in manual mode search');
    }

    // Job title similarity (optional) - COMMENTED OUT to focus on skills matching
    // This allows more diverse job titles (like Full Stack Developer) to match when searching for Backend skills
    /*
    if (jdTags['Job title']) {
      queryParams.push(`%${jdTags['Job title'].toLowerCase()}%`);
      query += ` AND LOWER(job_title) LIKE $${paramCount++}`;
    }
    */

    // No limit on results - return all matches
    console.log('Executing query:', query);
    console.log('Query params:', queryParams);

    // Step 3: Execute query and get results
    const { rows } = await pg.query(query, queryParams);
    
    if (!rows || rows.length === 0) {
      return res.status(200).json({
        matches: [],
        matchCount: 0,
        returnedCount: 0,
        jobRequirements: jdTags
      });
    }

    // Calculate a simple match score based on matches with required skills and languages
    const candidates = rows.map(candidate => {
      let score = 0;
      let maxScore = 0;
      
      // Initialize variables that might be needed for debugging later
      let requiredSkills = [];
      let candidateSkills = [];
      let matchedSkills = [];
      let requiredLangs = [];
      let candidateLangs = [];
      let matchedLangs = [];
      
      // Score for years of experience (0-20 points) - Reduced from 30
      if (jdTags['Years of experience'] && candidate.years_of_experience) {
        const expScore = Math.min(20, (candidate.years_of_experience / jdTags['Years of experience']) * 20);
        score += expScore;
        maxScore += 20;
      }
      
      // Score for skills (0-60 points) - Increased from 40 to emphasize skills matching
      if (jdTags['Skills'] && candidate.skills) {
        requiredSkills = jdTags['Skills'].toLowerCase().split(',').map(s => s.trim());
        candidateSkills = candidate.skills.toLowerCase().split(',').map(s => s.trim());
        
        matchedSkills = requiredSkills.filter(skill => 
          candidateSkills.some(cSkill => cSkill.includes(skill) || skill.includes(cSkill))
        );
        
        const skillScore = requiredSkills.length > 0 ? 
          Math.min(60, (matchedSkills.length / requiredSkills.length) * 60) : 0;
        
        score += skillScore;
        maxScore += 60;
      }
      
      // Score for programming languages (0-20 points) - Reduced from 30
      if (jdTags['Programming Languages'] && candidate.programming_languages) {
        requiredLangs = jdTags['Programming Languages'].toLowerCase().split(',').map(l => l.trim());
        candidateLangs = candidate.programming_languages.toLowerCase().split(',').map(l => l.trim());
        
        matchedLangs = requiredLangs.filter(lang => 
          candidateLangs.some(cLang => cLang.includes(lang) || lang.includes(cLang))
        );
        
        const langScore = requiredLangs.length > 0 ? 
          Math.min(20, (matchedLangs.length / requiredLangs.length) * 20) : 0;
        
        score += langScore;
        maxScore += 20;
      }
      
      // Normalize score to 0-100 scale
      const normalizedScore = maxScore > 0 ? (score / maxScore) * 100 : 50;
      
      // For debugging - show detailed score breakdown
      const enableDebugging = process.env.DEBUG === 'true' || true; // Always enable debugging for now
      if (enableDebugging) {
        console.log(`Score calculation for ${candidate.filename}:`);
        
        // Only log skills metrics if skills were evaluated
        if (jdTags['Skills'] && candidate.skills) {
          console.log(`- Skills matched: ${matchedSkills.length}/${requiredSkills.length}`);
        } else {
          console.log(`- Skills: Not evaluated`);
        }
        
        // Only log languages metrics if languages were evaluated
        if (jdTags['Programming Languages'] && candidate.programming_languages) {
          console.log(`- Languages matched: ${matchedLangs.length}/${requiredLangs.length}`);
        } else {
          console.log(`- Languages: Not evaluated`);
        }
        
        console.log(`- Years of experience: ${candidate.years_of_experience}/${jdTags['Years of experience'] || 'N/A'}`);
        console.log(`- Total score: ${Math.round(normalizedScore)}/100`);
      }
      
      return {
        ...candidate,
        match_score: Math.round(normalizedScore),
        similarity_score: normalizedScore / 100 // Add similarity_score as a decimal (0-1 range) for frontend compatibility
      };
    });
    
    // Sort candidates by score but include all matches
    const sortedCandidates = candidates.sort((a, b) => b.similarity_score - a.similarity_score);
    const allMatches = sortedCandidates; // Return all matches, no slicing

    // Extract JD tags for the response
    const extractedSkills = jdTags['Skills'] ? jdTags['Skills'].split(',').map(skill => skill.trim()) : [];
    const extractedLanguages = jdTags['Programming Languages'] ? jdTags['Programming Languages'].split(',').map(lang => lang.trim()) : [];

    // Format the response
    const response = {
      matches: allMatches,
      matchCount: candidates.length,
      returnedCount: allMatches.length,
      jobRequirements: jdTags,
      extractedSkills,
      extractedLanguages,
      vectorSearchUsed: false, // This endpoint doesn't use vector search
      llmEnhanced: extractFromJd // Flag to indicate if LLM was used
    };

    console.timeEnd(timeLabel);
    return res.status(200).json(response);
  } catch (error) {
    console.error('Error matching resumes:', error);
    return res.status(500).json({ error: 'An error occurred while matching resumes' });
  }
});
module.exports = router;
