"use client";

import React, { useState } from "react";
import Sidebar from "../../components/Sidebar";

interface Resume {
  filename: string;
  job_title?: string;
  years_of_experience?: number;
  skills?: string;
  programming_languages?: string;
  score: number;
}

interface ApiResponse {
  matches: {
    id: number;
    filename: string;
    job_title: string;
    years_of_experience: number;
    skills: string;
    programming_languages: string;
    achievements: string;
    similarity_score: number;
  }[];
  matchCount: number;
  returnedCount: number;
  vectorSearchUsed: boolean;
  llmEnhanced?: boolean;
  extractedSkills?: string[];
  extractedLanguages?: string[];
  jobRequirements?: {
    'Job title': string;
    'Skills': string;
    'Programming Languages': string;
    'Years of experience': number;
  };
}

export default function DashboardPage() {
  const [jd, setJd] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [skillsRequired, setSkillsRequired] = useState("");
  const [programmingLanguages, setProgrammingLanguages] = useState("");
  const [yearsOfExperience, setYearsOfExperience] = useState<number | "">(""); 
  const [loading, setLoading] = useState(false);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [error, setError] = useState("");
  const [extractedSkills, setExtractedSkills] = useState<string[]>([]);
  const [extractedLanguages, setExtractedLanguages] = useState<string[]>([]);
  const [matchCount, setMatchCount] = useState(0);
  const [vectorSearchUsed, setVectorSearchUsed] = useState(false);
  const [extractFromJd, setExtractFromJd] = useState(true); // Set to true by default
  const [extractedJobRequirements, setExtractedJobRequirements] = useState<null | {
    'Job title': string;
    'Skills': string;
    'Programming Languages': string;
    'Years of experience': number;
  }>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResumes([]);
    setExtractedSkills([]);
    setExtractedLanguages([]);
    setMatchCount(0);
    setVectorSearchUsed(false);
    setExtractedJobRequirements(null);
    
    try {
      // Convert skills and programming languages to arrays
      const skillsArray = skillsRequired
        ? skillsRequired.split(',').map(skill => skill.trim()).filter(skill => skill)
        : [];
        
      const programmingLanguagesArray = programmingLanguages
        ? programmingLanguages.split(',').map(lang => lang.trim()).filter(lang => lang)
        : [];
      
      // We need a job description since AI extraction is the default
      if (!jd.trim()) {
        throw new Error("Please provide a job description to match resumes against.");
      }
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/match`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jobDescription: jd,
          jobTitle: jobTitle,
          skillsRequired: skillsArray,
          programmingLanguages: programmingLanguagesArray,
          yearsOfExperience: yearsOfExperience !== "" ? Number(yearsOfExperience) : undefined,
          topN: 10,
          threshold: 0.6,
          extractFromJd: extractFromJd // New flag to indicate if we should extract requirements from JD
        }),
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const data: ApiResponse = await response.json();
      
      // Set extracted information if available
      if (data.extractedSkills) {
        setExtractedSkills(data.extractedSkills);
      }
      if (data.extractedLanguages) {
        setExtractedLanguages(data.extractedLanguages);
      }
      
      // Set extracted job requirements if available
      if (data.jobRequirements) {
        setExtractedJobRequirements(data.jobRequirements);
      }

      // Set match count and vector search flag
      setMatchCount(data.matchCount);
      setVectorSearchUsed(data.vectorSearchUsed);
      
      // Convert matches to Resume format
      const matchedResumes = data.matches
        .map(match => ({
          filename: match.filename,
          job_title: match.job_title,
          years_of_experience: match.years_of_experience,
          skills: match.skills,
          programming_languages: match.programming_languages,
          // The backend is now providing normalized scores in 0-1 range
          // Multiply by 100 to convert to percentage
          score: Math.min(match.similarity_score * 100, 100) // Convert score to percentage, capped at 100%
        }))
        .sort((a, b) => b.score - a.score);
      
      setResumes(matchedResumes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch resumes. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-gray-900 to-gray-800">
      <Sidebar current="/dashboard" />
      <main className="flex-1 flex flex-col min-h-screen bg-[#161C24]">
        {/* Header */}
        <header className="h-16 border-b border-[#1E293B] flex items-center px-8 bg-[#212B36] shadow z-10">
          <h1 className="text-xl font-extrabold text-white tracking-tight">Dashboard</h1>
          <div className="ml-auto flex items-center gap-4">
            <div className="w-9 h-9 rounded-full bg-[#2065D1] flex items-center justify-center text-white font-bold shadow">U</div>
          </div>
        </header>
        {/* Split screen */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left: JD input */}
          <section className="w-1/2 flex flex-col items-center justify-center bg-[#212B36] p-10 overflow-y-auto">
            <form onSubmit={handleSearch} className="w-full max-w-lg bg-[#1E293B] rounded-2xl shadow-xl p-8 flex flex-col gap-5 border border-[#212B36]">
              <h2 className="text-xl text-gray-200 font-semibold">Job Description</h2>
              
              {/* Job Description (required) */}
              <div>
                <label htmlFor="jd" className="block text-gray-300 text-sm font-medium mb-1 flex items-center gap-2">
                  Paste your job description here
                  <span className="bg-blue-700 text-xs text-white px-2 py-0.5 rounded-full">AI-powered</span>
                </label>
                <textarea
                  id="jd"
                  className="min-h-[250px] w-full px-4 py-3 rounded-xl bg-[#161C24] text-white border border-[#212B36] focus:outline-none focus:ring-2 focus:ring-[#2065D1] resize-vertical text-base font-normal"
                  value={jd}
                  onChange={(e) => setJd(e.target.value)}
                  placeholder="We are hiring a Frontend Developer with 2+ years of experience. The candidate should be proficient in JavaScript and React, with experience building responsive UI components and optimizing frontend performance..."
                />
              </div>
              
              <div className="bg-blue-900/30 rounded-lg p-4 border border-blue-800">
                <p className="text-blue-300 text-sm">
                  <span className="font-medium">AI-powered parsing:</span> The system will automatically extract 
                  job title, required skills, programming languages, and experience level from your job description.
                </p>
              </div>
              
              {/* Advanced options (hidden by default) */}
              <details className="mt-2">
                <summary className="text-gray-400 text-sm cursor-pointer hover:text-gray-300">
                  Advanced options (manual entry)
                </summary>
                <div className="mt-4 space-y-4 pl-4 border-l-2 border-[#212B36]">
                  {/* Job Title */}
                  <div>
                    <label htmlFor="jobTitle" className="block text-gray-300 text-sm font-medium mb-1">
                      Job Title
                    </label>
                    <input
                      id="jobTitle"
                      className="w-full px-4 py-3 rounded-xl bg-[#161C24] text-white border border-[#212B36] focus:outline-none focus:ring-2 focus:ring-[#2065D1] text-base font-normal"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="E.g. Senior Full Stack Developer"
                    />
                  </div>
                  
                  {/* Skills Required */}
                  <div>
                    <label htmlFor="skillsRequired" className="block text-gray-300 text-sm font-medium mb-1">
                      Skills Required (comma separated)
                    </label>
                    <input
                      id="skillsRequired"
                      className="w-full px-4 py-3 rounded-xl bg-[#161C24] text-white border border-[#212B36] focus:outline-none focus:ring-2 focus:ring-[#2065D1] text-base font-normal"
                      value={skillsRequired}
                      onChange={(e) => setSkillsRequired(e.target.value)}
                      placeholder="E.g. React, Node.js, AWS, Docker"
                    />
                  </div>
                  
                  {/* Programming Languages */}
                  <div>
                    <label htmlFor="programmingLanguages" className="block text-gray-300 text-sm font-medium mb-1">
                      Programming Languages (comma separated)
                    </label>
                    <input
                      id="programmingLanguages"
                      className="w-full px-4 py-3 rounded-xl bg-[#161C24] text-white border border-[#212B36] focus:outline-none focus:ring-2 focus:ring-[#2065D1] text-base font-normal"
                      value={programmingLanguages}
                      onChange={(e) => setProgrammingLanguages(e.target.value)}
                      placeholder="E.g. JavaScript, TypeScript, Python"
                    />
                  </div>
                  
                  {/* Years of Experience */}
                  <div>
                    <label htmlFor="yearsOfExperience" className="block text-gray-300 text-sm font-medium mb-1">
                      Minimum Years of Experience
                    </label>
                    <input
                      id="yearsOfExperience"
                      type="number"
                      min="0"
                      max="30"
                      className="w-full px-4 py-3 rounded-xl bg-[#161C24] text-white border border-[#212B36] focus:outline-none focus:ring-2 focus:ring-[#2065D1] text-base font-normal"
                      value={yearsOfExperience}
                      onChange={(e) => setYearsOfExperience(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="E.g. 5"
                    />
                  </div>
                  
                  {/* LLM Extraction Toggle */}
                  <div className="flex items-center space-x-2 mt-2">
                    <input
                      type="checkbox"
                      id="extractFromJd"
                      checked={extractFromJd}
                      onChange={(e) => setExtractFromJd(e.target.checked)}
                      className="w-4 h-4 text-[#2065D1] bg-[#161C24] border border-[#212B36] rounded focus:ring-[#2065D1]"
                    />
                    <label htmlFor="extractFromJd" className="text-gray-300 text-sm">
                      Override AI extraction with manual values
                    </label>
                  </div>
                </div>
              </details>
              
              <button
                type="submit"
                className="mt-4 py-4 rounded-xl bg-[#2065D1] hover:bg-blue-700 text-white font-semibold transition-colors duration-200 shadow disabled:opacity-60 text-lg flex items-center justify-center gap-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Analyzing Job Description...
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    Find Matching Resumes with AI
                  </>
                )}
              </button>
              
              {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
            </form>
          </section>
          {/* Right: Analysis & Results */}
          <section className="w-1/2 flex flex-col bg-[#161C24] p-10 overflow-y-auto">
            <div className="flex flex-col gap-6 max-w-lg mx-auto w-full">
              {/* Job Requirements Analysis */}
              <div className="w-full bg-[#1E293B] rounded-2xl shadow-xl p-8 border border-[#212B36]">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
                  Job Requirements
                  {vectorSearchUsed && <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded ml-2">Vector Search</span>}
                  {loading && <span className="text-xs bg-yellow-600 text-white px-2 py-0.5 rounded ml-2 animate-pulse">Searching...</span>}
                </h2>
                
                <div className="space-y-4">
                  {extractedJobRequirements ? (
                    <>
                      {/* Show AI extracted requirements */}
                      <div className="mb-4 py-2 px-3 bg-blue-900/30 rounded-lg border border-blue-800">
                        <p className="text-blue-300 text-xs font-medium">AI extracted requirements</p>
                      </div>
                      
                      {extractedJobRequirements['Job title'] && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-400">Job Title</h3>
                          <p className="text-white mt-1">{extractedJobRequirements['Job title']}</p>
                        </div>
                      )}
                      
                      {extractedJobRequirements['Skills'] && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-400">Required Skills</h3>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {extractedJobRequirements['Skills'].split(',').map((skill, index) => (
                              <span key={index} className="bg-blue-900 text-blue-200 px-2 py-0.5 rounded text-xs">
                                {skill.trim()}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {extractedJobRequirements['Programming Languages'] && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-400">Programming Languages</h3>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {extractedJobRequirements['Programming Languages'].split(',').map((lang, index) => (
                              <span key={index} className="bg-green-900 text-green-200 px-2 py-0.5 rounded text-xs">
                                {lang.trim()}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {extractedJobRequirements['Years of experience'] !== undefined && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-400">Years of Experience</h3>
                          <p className="text-white mt-1">{extractedJobRequirements['Years of experience']}</p>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Show the input requirements when searching */}
                      {jobTitle && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-400">Job Title</h3>
                          <p className="text-white mt-1">{jobTitle}</p>
                        </div>
                      )}
                      
                      {skillsRequired && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-400">Required Skills</h3>
                          <p className="text-white mt-1">{skillsRequired}</p>
                        </div>
                      )}
                      
                      {programmingLanguages && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-400">Programming Languages</h3>
                          <p className="text-white mt-1">{programmingLanguages}</p>
                        </div>
                      )}
                      
                      {yearsOfExperience !== "" && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-400">Years of Experience</h3>
                          <p className="text-white mt-1">{yearsOfExperience}</p>
                        </div>
                      )}
                      
                      {/* Show extracted information if available */}
                      {extractedSkills.length > 0 && !skillsRequired && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-400">Extracted Skills</h3>
                          <p className="text-white mt-1">{extractedSkills.join(", ")}</p>
                        </div>
                      )}
                      
                      {extractedLanguages.length > 0 && !programmingLanguages && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-400">Extracted Languages</h3>
                          <p className="text-white mt-1">{extractedLanguages.join(", ")}</p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Matching Resumes */}
              <div className="w-full bg-[#1E293B] rounded-2xl shadow-xl p-8 border border-[#212B36]">
                <h2 className="text-lg font-semibold text-white mb-4">
                  Matching Resumes 
                  {matchCount > 0 && <span className="text-sm text-gray-400 ml-2">({matchCount} found)</span>}
                  {vectorSearchUsed && <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded ml-2">Vector Search</span>}
                  {extractedJobRequirements && <span className="text-xs bg-purple-600 text-white px-2 py-0.5 rounded ml-2">AI Enhanced</span>}
                </h2>
                {resumes.length === 0 && !loading && (
                  <div className="text-gray-400 text-center mt-8">
                    {error || "No matching resumes found. Try adjusting your job description."}
                  </div>
                )}
                <div className="max-h-[60vh] overflow-y-auto pr-2">
                  <ul className="space-y-4">
                    {resumes.map((resume) => (
                      <li key={resume.filename} className="grid grid-cols-[1fr,auto] gap-4 bg-[#212B36] rounded-xl p-4 border border-[#161C24] shadow-sm">
                        <div className="flex flex-col min-w-0">
                          <span className="text-white font-medium truncate">{resume.filename}</span>
                          <span className="text-sm text-gray-400">Match Score: {resume.score.toFixed(1)}%</span>
                          {resume.job_title && (
                            <span className="text-sm text-gray-400">Title: {resume.job_title}</span>
                          )}
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button
                            onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_URL}/resumes/${resume.filename}`, '_blank')}
                            className="px-4 py-2 rounded bg-[#2065D1] hover:bg-blue-700 text-white text-sm font-semibold transition-colors duration-200 whitespace-nowrap"
                          >
                            View
                          </button>
                          <a
                            href={`${process.env.NEXT_PUBLIC_API_URL}/resumes/download/${resume.filename}`}
                            download
                            className="px-4 py-2 rounded bg-green-500 hover:bg-green-600 text-white text-sm font-semibold transition-colors duration-200 whitespace-nowrap"
                          >
                            Download
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
