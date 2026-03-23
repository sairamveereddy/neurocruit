const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const { Pool } = require('pg');
const dotenv = require('dotenv');
const { S3Client, ListObjectsV2Command, GetObjectCommand, CopyObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { PDFLoader } = require('langchain/document_loaders/fs/pdf');
const { RecursiveCharacterTextSplitter } = require('langchain/text_splitter');

// Load environment variables
dotenv.config();

// Configure PostgreSQL connection
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'resume_matcher',
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
});

// AWS Credentials
const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
const AWS_REGION = process.env.AWS_REGION || 'us-east-1';
const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'resume-ranking-bucket';
const PREFIX = process.env.S3_PREFIX || 'resume_input/';
const PROCESSED_PREFIX = PREFIX.replace(/\/$/, '') + '_processed/';

// Initialize AWS clients
const s3Client = new S3Client({
  credentials: {
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY
  },
  region: AWS_REGION
});

// Initialize Bedrock client
const bedrockRuntime = new BedrockRuntimeClient({
  credentials: {
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY
  },
  region: AWS_REGION
});

// Helper function for delay
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// Retry function with exponential backoff
async function retryWithExponentialBackoff(fn, maxRetries = 5, initialDelay = 1000) {
  let retries = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      if ((error.name === 'ThrottlingException' || error.name === 'TooManyRequestsException') && retries < maxRetries) {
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

// Function to download a file from S3
async function downloadFromS3(bucket, key, localPath) {
  try {
    const command = new GetObjectCommand({ Bucket: bucket, Key: key });
    const response = await s3Client.send(command);
    const chunks = [];
    for await (const chunk of response.Body) {
      chunks.push(chunk);
    }
    await fs.writeFile(localPath, Buffer.concat(chunks));
    return true;
  } catch (error) {
    console.error(`Error downloading ${key} from S3:`, error);
    return false;
  }
}

// Function to move a file within S3
async function moveFileInS3(bucket, sourceKey, destinationKey) {
  try {
    // Keep the original source key without normalization
    const normalizedSourceKey = sourceKey;
    
    // Copy the object to new location
    const copyCommand = new CopyObjectCommand({
      Bucket: bucket,
      CopySource: encodeURIComponent(`${bucket}/${normalizedSourceKey}`),
      Key: destinationKey
    });
    
    try {
      await s3Client.send(copyCommand);
    } catch (copyError) {
      console.error(`Error copying file in S3:`, copyError);
      // If copy failed, don't attempt to delete the source
      return false;
    }

    // Delete the object from old location only if copy was successful
    const deleteCommand = new DeleteObjectCommand({
      Bucket: bucket,
      Key: normalizedSourceKey
    });
    
    try {
      await s3Client.send(deleteCommand);
    } catch (deleteError) {
      console.error(`Warning: File was copied but couldn't be deleted from source:`, deleteError);
      // We still return true because the copy worked
    }

    console.log(`Successfully moved ${sourceKey} to ${destinationKey}`);
    return true;
  } catch (error) {
    console.error(`Error moving file in S3:`, error);
    return false;
  }
}

// Process a PDF file and extract content
async function processPDF(pdfPath, resumeId) {
  try {
    // Use langchain's PDF loader to extract text
    const loader = new PDFLoader(pdfPath);
    const docs = await loader.load();
    
    // Split documents into manageable chunks
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200
    });
    const chunks = await splitter.splitDocuments(docs);
    
    // Extract relevant information from text
    const content = chunks.map(c => c.pageContent).join('\n\n');
    const truncatedContent = content.length > 12000 ? content.substring(0, 12000) : content;
    
    // Extract key information using Bedrock Claude model
    const extractedInfo = await extractResumeInfo(truncatedContent);
    
    return {
      content: truncatedContent,
      chunks: chunks,
      ...extractedInfo
    };
  } catch (error) {
    console.error(`Error processing PDF ${pdfPath}:`, error);
    throw error;
  }
}

// Extract resume information using Claude AI
async function extractResumeInfo(text) {
  try {
    const prompt = {
      anthropic_version: "bedrock-2023-05-31",
      max_tokens: 4000,
      messages: [
        {
          role: "user",
          content: `From the RESUME CONTEXT below, extract:
- Skills (comma-separated)
- Programming Languages (comma-separated)
- Years of experience (integer only)
- Job title (give a generic name for that job title, don't add junior senior etc)
STRICT INSTRUCTIONS: Respond ONLY with STRICT JSON using keys:
'Skills', 'Programming Languages', 'Years of experience', 'Job title'. DO NOT use markdown/code-block/extra explanation.

RESUME CONTEXT:
${text}`
        }
      ]
    };

    // Call Claude model via AWS Bedrock
    const command = new InvokeModelCommand({
      modelId: "arn:aws:bedrock:us-east-1:533267224629:inference-profile/us.anthropic.claude-3-7-sonnet-20250219-v1:0",
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(prompt),
    });

    const response = await retryWithExponentialBackoff(async () => bedrockRuntime.send(command));
    const responseBuffer = await response.body;
    const responseText = new TextDecoder().decode(responseBuffer);
    const result = JSON.parse(responseText);
    const content = result.content[0].text;
    
    // Parse the response
    const cleanedText = content
      .trim()
      .replace(/^\`+|\`+$/g, '')
      .replace(/\n/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    
    const parsedInfo = JSON.parse(cleanedText);
    
    return {
      skills: parsedInfo['Skills'] || '',
      programming_languages: parsedInfo['Programming Languages'] || '',
      years_of_experience: parseInt(parsedInfo['Years of experience'] || '0', 10) || 0,
      job_title: parsedInfo['Job title'] || ''
    };
  } catch (error) {
    console.error('Error extracting resume info:', error);
    return {
      skills: '',
      programming_languages: '',
      years_of_experience: 0,
      job_title: ''
    };
  }
}

// Function to generate embeddings using AWS Bedrock
async function generateEmbedding(text) {
  const makeRequest = async () => {
    // Combine all text fields for embedding
    const preparedText = text.replace(/\n+/g, ' ').trim();
    
    // Use AWS Bedrock Titan Embeddings - using smaller v1 model to match 768 dimensions
    const command = new InvokeModelCommand({
      modelId: "amazon.titan-embed-text-v1",
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        inputText: preparedText
      })
    });

    const response = await bedrockRuntime.send(command);
    const responseBuffer = await response.body;
    const responseText = new TextDecoder().decode(responseBuffer);
    const result = JSON.parse(responseText);
    
    // Verify the dimensions
    const embedding = result.embedding;
    
    // Log info about the embedding
    console.log(`Generated embedding with ${embedding.length} dimensions`);
    
    if (embedding.length !== 768) {
      console.log("Warning: Embedding dimensions don't match expected 768 dimensions.");
      
      // If the dimension is too large, we can downsample
      if (embedding.length > 768) {
        // Simple approach: take every other element to reduce dimensions
        // There are more sophisticated methods but this is a quick fix
        const downsampled = [];
        const step = Math.floor(embedding.length / 768);
        for (let i = 0; i < embedding.length && downsampled.length < 768; i += step) {
          downsampled.push(embedding[i]);
        }
        
        // Ensure we have exactly 768 dimensions
        while (downsampled.length < 768) {
          downsampled.push(0);
        }
        
        console.log(`Downsampled embedding from ${embedding.length} to ${downsampled.length} dimensions`);
        return downsampled;
      }
      
      // If dimensions are too small (unlikely), we can upsample
      // But this would likely produce poor results
    }
    
    return embedding;
  };

  return await retryWithExponentialBackoff(makeRequest);
}

// Process resumes from S3, extract information, generate embeddings, and store in DB
async function processS3ResumesAndGenerateEmbeddings() {
  console.log('Starting to process resumes from S3 and generate embeddings...');
  const start = Date.now();
  
  try {
    let continuationToken = null;
    let totalProcessed = 0;
    let failedFiles = [];
    let processedFiles = new Set(); // Track processed files to avoid duplicates
    const batchSize = 10; // Number of files to list from S3 at once
    const maxResumes = process.env.MAX_RESUMES ? parseInt(process.env.MAX_RESUMES, 10) : 200;
    
    console.log(`Processing up to ${maxResumes} resumes from bucket: ${BUCKET_NAME}`);
    console.log(`Files will be sourced from prefix: ${PREFIX}`);
    console.log(`Processed files will be moved to: ${PROCESSED_PREFIX}`);

    while (true) {
      // List objects in the S3 bucket
      const command = new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: PREFIX,
        MaxKeys: batchSize,
        ...(continuationToken && { ContinuationToken: continuationToken })
      });

      const response = await s3Client.send(command);
      
      // Create temporary directory for downloads
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'resume-processor-'));
      
      try {
        // Process each PDF file from this batch
        for (const obj of response.Contents || []) {
          // Skip non-PDF files
          if (!obj.Key.toLowerCase().endsWith('.pdf')) {
            continue;
          }

          // Skip if already processed
          if (processedFiles.has(obj.Key)) {
            continue;
          }

          const fileBaseName = path.basename(obj.Key, '.pdf');
          const tempPdfPath = path.join(tempDir, `${fileBaseName}.pdf`);
          const filename = path.basename(obj.Key);

          try {
            console.log(`\nProcessing: ${obj.Key}`);
            
            // Add delay between processing each file (2 seconds)
            await delay(2000);
            
            // Download PDF from S3
            if (!await downloadFromS3(BUCKET_NAME, obj.Key, tempPdfPath)) {
              failedFiles.push(obj.Key);
              console.error(`Failed to download: ${obj.Key}`);
              continue;
            }

            // Process the PDF and extract info
            const resumeData = await processPDF(tempPdfPath, fileBaseName);
            
            // Check if the profile already exists in the database
            const { rows } = await pool.query(
              'SELECT id FROM resume_profiles WHERE filename = $1',
              [filename]
            );
            
            let resumeId;
            
            if (rows.length > 0) {
              // Update existing profile
              resumeId = rows[0].id;
              await pool.query(`
                UPDATE resume_profiles 
                SET job_title = $1, 
                    years_of_experience = $2, 
                    skills = $3, 
                    programming_languages = $4,
                    updated_at = NOW()
                WHERE id = $5
              `, [
                resumeData.job_title,
                resumeData.years_of_experience,
                resumeData.skills,
                resumeData.programming_languages,
                resumeId
              ]);
              console.log(`Updated existing profile for ${filename} with ID ${resumeId}`);
            } else {
              // Insert new profile
              const result = await pool.query(`
                INSERT INTO resume_profiles 
                (filename, job_title, years_of_experience, skills, programming_languages, created_at, updated_at) 
                VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
                RETURNING id
              `, [
                filename,
                resumeData.job_title,
                resumeData.years_of_experience,
                resumeData.skills,
                resumeData.programming_languages
              ]);
              
              resumeId = result.rows[0].id;
              console.log(`Created new profile for ${filename} with ID ${resumeId}`);
            }
            
            // Generate embedding for the profile
            const textForEmbedding = `
              Job Title: ${resumeData.job_title || ''}
              Skills: ${resumeData.skills || ''}
              Programming Languages: ${resumeData.programming_languages || ''}
              Years of Experience: ${resumeData.years_of_experience || 0}
            `.trim();
            
            const embedding = await generateEmbedding(textForEmbedding);
            
            // Store embeddings as JSON since embedding column might not be available
            try {
              // First try updating with the embedding column (for compatibility with older versions)
              await pool.query(
                'UPDATE resume_profiles SET embedding = $1::vector, updated_at = NOW() WHERE id = $2',
                [JSON.stringify(embedding), resumeId]
              );
            } catch (embeddingError) {
              // If embedding column doesn't exist, store in embedding_json field instead
              console.log("Falling back to JSON embedding storage");
              await pool.query(
                'UPDATE resume_profiles SET embedding_json = $1::jsonb, updated_at = NOW() WHERE id = $2',
                [JSON.stringify(embedding), resumeId]
              );
            }
            
            console.log(`Generated and stored embedding for ${filename}`);
            
            // Move the processed file to the 'processed' folder in S3
            const destinationKey = PROCESSED_PREFIX + path.basename(obj.Key);
            await moveFileInS3(BUCKET_NAME, obj.Key, destinationKey);
            
            totalProcessed++;
            console.log(`Done: ${obj.Key} (Total processed: ${totalProcessed} of ${maxResumes})`);

            // Check if we've reached the maximum number of resumes
            if (totalProcessed >= maxResumes) {
              console.log(`Reached maximum number of resumes (${maxResumes}). Stopping processing.`);
              continuationToken = null; // This will stop the outer loop
              break; // This will break the inner loop
            }

          } catch (error) {
            console.error(`Failed to process ${obj.Key}:`, error);
            failedFiles.push(obj.Key);
          }
          
          // Clean up the temporary file
          try {
            if (await fs.access(tempPdfPath).then(() => true).catch(() => false)) {
              await fs.unlink(tempPdfPath);
            }
          } catch (error) {
            console.error(`Error cleaning up ${tempPdfPath}:`, error);
          }
          
          // Mark file as processed regardless of success/failure
          processedFiles.add(obj.Key);
        }
      } finally {
        // Clean up temporary directory
        try {
          await fs.rm(tempDir, { recursive: true, force: true });
        } catch (error) {
          console.error(`Error cleaning up temp directory ${tempDir}:`, error);
        }
      }

      // Check if there are more files to process
      if (!response.IsTruncated || totalProcessed >= maxResumes) {
        break;
      }
      
      continuationToken = response.NextContinuationToken;
    }
    
    console.log(`\nProcessing Summary:`);
    console.log(`- Total processed: ${totalProcessed}`);
    console.log(`- Successful: ${totalProcessed - failedFiles.length}`);
    console.log(`- Failed: ${failedFiles.length}`);
    
    if (failedFiles.length > 0) {
      console.log('\nFailed files:');
      failedFiles.forEach(file => console.log(`- ${file}`));
    }
    
    // Try to create vector index if the column exists
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_resume_embedding ON resume_profiles USING ivfflat (embedding vector_l2_ops)
        WITH (lists = 100);
      `);
      console.log(`Vector index created or already exists`);
    } catch (indexError) {
      console.log(`Note: Vector index not created - embedding column may not exist: ${indexError.message}`);
    }
    
    console.log(`\nCompleted in ${(Date.now() - start) / 1000} seconds`);
    
  } catch (error) {
    console.error('Error processing resumes and generating embeddings:', error);
  } finally {
    await pool.end();
  }
}

/**
 * Full Resume Processing Pipeline:
 * 
 * 1. Retrieves PDF resumes from the specified S3 bucket
 * 2. Downloads each PDF locally for processing
 * 3. Uses Langchain to extract and chunk text content
 * 4. Uses AWS Bedrock Claude AI to extract structured information:
 *    - Job title
 *    - Skills
 *    - Programming languages
 *    - Years of experience
 * 5. Stores or updates this information in the PostgreSQL database
 * 6. Generates embeddings using AWS Bedrock Titan
 * 7. Stores these embeddings in the database
 * 8. Creates vector indexes for similarity search
 * 9. Moves processed files to a different S3 location
 * 
 * Environment variables:
 * - DB_USER, DB_HOST, DB_NAME, DB_PASSWORD, DB_PORT: Database configuration
 * - AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION: AWS credentials
 * - S3_BUCKET_NAME, S3_PREFIX: S3 bucket configuration
 * - MAX_RESUMES: Maximum number of resumes to process
 */

// Run the full processing pipeline
processS3ResumesAndGenerateEmbeddings().catch(console.error);
