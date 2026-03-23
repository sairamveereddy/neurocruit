"use client";

import React, { useState } from "react";
import Sidebar from "../../components/Sidebar";

type IconProps = { className?: string; style?: React.CSSProperties };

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
    "Job title": string;
    Skills: string;
    "Programming Languages": string;
    "Years of experience": number;
  };
}

function SearchIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function SparklesIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    </svg>
  );
}

function FileIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" />
    </svg>
  );
}

function DownloadIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" />
    </svg>
  );
}

function ExternalLinkIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function LoaderIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

function ChevronDownIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function getScoreColor(score: number) {
  if (score >= 80) return "#059669";
  if (score >= 60) return "#6366F1";
  if (score >= 40) return "#D97706";
  return "#EF4444";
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
  const [extractFromJd, setExtractFromJd] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [extractedJobRequirements, setExtractedJobRequirements] = useState<null | {
    "Job title": string;
    Skills: string;
    "Programming Languages": string;
    "Years of experience": number;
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
      const skillsArray = skillsRequired ? skillsRequired.split(",").map((s) => s.trim()).filter(Boolean) : [];
      const langsArray = programmingLanguages ? programmingLanguages.split(",").map((l) => l.trim()).filter(Boolean) : [];

      if (extractFromJd && !jd.trim()) {
        throw new Error("Please provide a job description for AI-powered matching.");
      } else if (!extractFromJd && !jobTitle && !skillsRequired && !programmingLanguages && yearsOfExperience === "") {
        throw new Error("Please provide at least one search criteria.");
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/search/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobDescription: jd,
          jobTitle,
          skillsRequired: skillsArray,
          programmingLanguages: langsArray,
          yearsOfExperience: yearsOfExperience !== "" ? Number(yearsOfExperience) : undefined,
          topN: 10,
          threshold: 0.6,
          extractFromJd,
        }),
      });

      if (!response.ok) throw new Error("Network response was not ok");

      const data: ApiResponse = await response.json();

      if (data.extractedSkills) setExtractedSkills(data.extractedSkills);
      if (data.extractedLanguages) setExtractedLanguages(data.extractedLanguages);
      if (data.jobRequirements) setExtractedJobRequirements(data.jobRequirements);

      setMatchCount(data.matchCount);
      setVectorSearchUsed(data.vectorSearchUsed);

      const matchedResumes = data.matches
        .map((match) => ({
          filename: match.filename,
          job_title: match.job_title,
          years_of_experience: match.years_of_experience,
          skills: match.skills,
          programming_languages: match.programming_languages,
          score: Math.min(match.similarity_score * 100, 100),
        }))
        .sort((a, b) => b.score - a.score);

      setResumes(matchedResumes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch resumes. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (field: string, focused: string | null) => ({
    background: "rgba(0,0,0,0.02)",
    border: `1px solid ${focused === field ? "rgba(99,102,241,0.5)" : "rgba(0,0,0,0.1)"}`,
    boxShadow: focused === field ? "0 0 20px rgba(99,102,241,0.06)" : "none",
    transition: "border 200ms, box-shadow 200ms",
  });

  const [focusedField, setFocusedField] = useState<string | null>(null);

  return (
    <div className="min-h-screen flex" style={{ background: "#FFFFFF" }}>
      <Sidebar current="/dashboard" />

      <main className="flex-1 flex flex-col min-h-screen">
        {/* Header */}
        <header className="h-14 flex items-center px-6 shrink-0"
          style={{ background: "rgba(255,255,255,0.9)", borderBottom: "1px solid rgba(0,0,0,0.06)", backdropFilter: "blur(12px)" }}>
          <h1 className="text-base font-semibold tracking-tight" style={{ color: "#0F172A" }}>Dashboard</h1>
          <div className="ml-auto flex items-center gap-3">
            {vectorSearchUsed && (
              <span className="text-xs font-medium px-2.5 py-1 rounded-lg"
                style={{ background: "rgba(99,102,241,0.08)", color: "#6366F1", border: "1px solid rgba(99,102,241,0.12)" }}>
                Vector Search
              </span>
            )}
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold text-white"
              style={{ background: "linear-gradient(135deg, #6366F1, #4F46E5)" }}>
              U
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left: Input */}
          <section className="w-[480px] shrink-0 flex flex-col overflow-y-auto p-6"
            style={{ borderRight: "1px solid rgba(0,0,0,0.06)" }}>
            <form onSubmit={handleSearch} className="flex flex-col gap-5">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <SparklesIcon className="w-4 h-4" style={{ color: "#6366F1" }} />
                  <h2 className="text-sm font-semibold" style={{ color: "#0F172A" }}>Job Description</h2>
                  {extractFromJd && (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                      style={{ background: "rgba(99,102,241,0.08)", color: "#6366F1" }}>
                      AI-powered
                    </span>
                  )}
                </div>
                <textarea
                  id="jd"
                  className="w-full min-h-[220px] px-4 py-3 rounded-xl text-sm placeholder:text-slate-400 outline-none resize-vertical"
                  style={{ ...inputStyle("jd", focusedField), color: "#0F172A" }}
                  value={jd}
                  onChange={(e) => setJd(e.target.value)}
                  onFocus={() => setFocusedField("jd")}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Paste your job description here... Our AI will extract skills, languages, experience, and job title automatically."
                  required={extractFromJd}
                />
              </div>

              {extractFromJd ? (
                <div className="px-3 py-2.5 rounded-lg text-xs leading-relaxed"
                  style={{ background: "rgba(99,102,241,0.04)", border: "1px solid rgba(99,102,241,0.1)", color: "#64748B" }}>
                  <span className="font-medium" style={{ color: "#6366F1" }}>AI extraction active:</span>{" "}
                  Job title, skills, languages, and experience will be extracted automatically.
                </div>
              ) : (
                <div className="px-3 py-2.5 rounded-lg text-xs leading-relaxed"
                  style={{ background: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.08)", color: "#64748B" }}>
                  <span className="font-medium" style={{ color: "#475569" }}>Manual mode:</span>{" "}
                  Using your specified criteria to search.
                </div>
              )}

              {/* Advanced toggle */}
              <button type="button"
                className="flex items-center gap-1.5 text-xs font-medium cursor-pointer self-start"
                style={{ color: "#94A3B8", transition: "color 200ms" }}
                onClick={() => setShowAdvanced(!showAdvanced)}>
                <ChevronDownIcon className="w-3.5 h-3.5" style={{ transform: showAdvanced ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 200ms" }} />
                {showAdvanced ? "Hide advanced options" : "Advanced options"}
              </button>

              {showAdvanced && (
                <div className="flex flex-col gap-4 pl-3" style={{ borderLeft: "2px solid rgba(99,102,241,0.12)" }}>
                  <div>
                    <label htmlFor="jobTitle" className="block text-xs font-medium mb-1.5" style={{ color: "#475569" }}>Job Title</label>
                    <input id="jobTitle" className="w-full px-3 py-2.5 rounded-lg text-sm placeholder:text-slate-400 outline-none"
                      style={{ ...inputStyle("jobTitle", focusedField), color: "#0F172A" }}
                      value={jobTitle} onChange={(e) => setJobTitle(e.target.value)}
                      onFocus={() => setFocusedField("jobTitle")} onBlur={() => setFocusedField(null)}
                      placeholder="e.g. Senior Full Stack Developer" />
                  </div>
                  <div>
                    <label htmlFor="skills" className="block text-xs font-medium mb-1.5" style={{ color: "#475569" }}>Skills (comma separated)</label>
                    <input id="skills" className="w-full px-3 py-2.5 rounded-lg text-sm placeholder:text-slate-400 outline-none"
                      style={{ ...inputStyle("skills", focusedField), color: "#0F172A" }}
                      value={skillsRequired} onChange={(e) => setSkillsRequired(e.target.value)}
                      onFocus={() => setFocusedField("skills")} onBlur={() => setFocusedField(null)}
                      placeholder="e.g. React, Node.js, AWS" />
                  </div>
                  <div>
                    <label htmlFor="langs" className="block text-xs font-medium mb-1.5" style={{ color: "#475569" }}>Languages (comma separated)</label>
                    <input id="langs" className="w-full px-3 py-2.5 rounded-lg text-sm placeholder:text-slate-400 outline-none"
                      style={{ ...inputStyle("langs", focusedField), color: "#0F172A" }}
                      value={programmingLanguages} onChange={(e) => setProgrammingLanguages(e.target.value)}
                      onFocus={() => setFocusedField("langs")} onBlur={() => setFocusedField(null)}
                      placeholder="e.g. JavaScript, Python" />
                  </div>
                  <div>
                    <label htmlFor="yoe" className="block text-xs font-medium mb-1.5" style={{ color: "#475569" }}>Min Years of Experience</label>
                    <input id="yoe" type="number" min="0" max="30"
                      className="w-full px-3 py-2.5 rounded-lg text-sm placeholder:text-slate-400 outline-none"
                      style={{ ...inputStyle("yoe", focusedField), color: "#0F172A" }}
                      value={yearsOfExperience} onChange={(e) => setYearsOfExperience(e.target.value === "" ? "" : Number(e.target.value))}
                      onFocus={() => setFocusedField("yoe")} onBlur={() => setFocusedField(null)}
                      placeholder="e.g. 3" />
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={!extractFromJd} onChange={(e) => setExtractFromJd(!e.target.checked)}
                      className="w-3.5 h-3.5 rounded" style={{ accentColor: "#6366F1" }} />
                    <span className="text-xs" style={{ color: "#64748B" }}>Override AI extraction with manual values</span>
                  </label>
                </div>
              )}

              <button type="submit" disabled={loading}
                className="py-3 rounded-xl text-sm font-semibold text-white cursor-pointer outline-none disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{ background: loading ? "#4F46E5" : "linear-gradient(135deg, #6366F1, #4F46E5)", boxShadow: "0 2px 16px rgba(99,102,241,0.2)", transition: "box-shadow 200ms" }}>
                {loading ? (
                  <>
                    <LoaderIcon className="w-4 h-4 animate-spin" />
                    {extractFromJd ? "Analyzing with AI..." : "Searching..."}
                  </>
                ) : (
                  <>
                    <SearchIcon className="w-4 h-4" />
                    {extractFromJd ? "Find Matches with AI" : "Search Resumes"}
                  </>
                )}
              </button>

              {error && (
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs"
                  style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.12)", color: "#DC2626" }}>
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" /><line x1="15" x2="9" y1="9" y2="15" /><line x1="9" x2="15" y1="9" y2="15" />
                  </svg>
                  {error}
                </div>
              )}
            </form>
          </section>

          {/* Right: Results */}
          <section className="flex-1 overflow-y-auto p-6" style={{ background: "#FAFAFA" }}>
            <div className="max-w-2xl mx-auto flex flex-col gap-5">

              {/* Extracted Requirements */}
              {extractedJobRequirements && (
                <div className="rounded-xl p-5" style={{ background: "rgba(99,102,241,0.04)", border: "1px solid rgba(99,102,241,0.1)" }}>
                  <div className="flex items-center gap-2 mb-4">
                    <SparklesIcon className="w-4 h-4" style={{ color: "#6366F1" }} />
                    <h3 className="text-sm font-semibold" style={{ color: "#0F172A" }}>AI-Extracted Requirements</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {extractedJobRequirements["Job title"] && (
                      <div className="col-span-2">
                        <p className="text-[10px] uppercase font-medium tracking-wider mb-1" style={{ color: "#94A3B8" }}>Job Title</p>
                        <p className="text-sm" style={{ color: "#0F172A" }}>{extractedJobRequirements["Job title"]}</p>
                      </div>
                    )}
                    {extractedJobRequirements.Skills && (
                      <div>
                        <p className="text-[10px] uppercase font-medium tracking-wider mb-1.5" style={{ color: "#94A3B8" }}>Skills</p>
                        <div className="flex flex-wrap gap-1">
                          {extractedJobRequirements.Skills.split(",").map((skill, i) => (
                            <span key={i} className="px-2 py-0.5 rounded-md text-xs font-medium"
                              style={{ background: "rgba(99,102,241,0.08)", color: "#6366F1", border: "1px solid rgba(99,102,241,0.12)" }}>
                              {skill.trim()}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {extractedJobRequirements["Programming Languages"] && (
                      <div>
                        <p className="text-[10px] uppercase font-medium tracking-wider mb-1.5" style={{ color: "#94A3B8" }}>Languages</p>
                        <div className="flex flex-wrap gap-1">
                          {extractedJobRequirements["Programming Languages"].split(",").map((lang, i) => (
                            <span key={i} className="px-2 py-0.5 rounded-md text-xs font-medium"
                              style={{ background: "rgba(5,150,105,0.08)", color: "#059669", border: "1px solid rgba(5,150,105,0.12)" }}>
                              {lang.trim()}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {extractedJobRequirements["Years of experience"] !== undefined && (
                      <div>
                        <p className="text-[10px] uppercase font-medium tracking-wider mb-1" style={{ color: "#94A3B8" }}>Experience</p>
                        <p className="text-sm" style={{ color: "#0F172A" }}>{extractedJobRequirements["Years of experience"]}+ years</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Manual input display */}
              {!extractedJobRequirements && (jobTitle || skillsRequired || programmingLanguages || yearsOfExperience !== "" || extractedSkills.length > 0 || extractedLanguages.length > 0) && (
                <div className="rounded-xl p-5" style={{ background: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.06)" }}>
                  <h3 className="text-sm font-semibold mb-3" style={{ color: "#0F172A" }}>Search Criteria</h3>
                  <div className="space-y-2 text-sm">
                    {jobTitle && <p><span style={{ color: "#94A3B8" }}>Title:</span> <span style={{ color: "#0F172A" }}>{jobTitle}</span></p>}
                    {skillsRequired && <p><span style={{ color: "#94A3B8" }}>Skills:</span> <span style={{ color: "#0F172A" }}>{skillsRequired}</span></p>}
                    {programmingLanguages && <p><span style={{ color: "#94A3B8" }}>Languages:</span> <span style={{ color: "#0F172A" }}>{programmingLanguages}</span></p>}
                    {yearsOfExperience !== "" && <p><span style={{ color: "#94A3B8" }}>Experience:</span> <span style={{ color: "#0F172A" }}>{yearsOfExperience}+ years</span></p>}
                    {extractedSkills.length > 0 && !skillsRequired && <p><span style={{ color: "#94A3B8" }}>Extracted Skills:</span> <span style={{ color: "#0F172A" }}>{extractedSkills.join(", ")}</span></p>}
                    {extractedLanguages.length > 0 && !programmingLanguages && <p><span style={{ color: "#94A3B8" }}>Extracted Languages:</span> <span style={{ color: "#0F172A" }}>{extractedLanguages.join(", ")}</span></p>}
                  </div>
                </div>
              )}

              {/* Results header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold" style={{ color: "#0F172A" }}>Matching Resumes</h2>
                  {matchCount > 0 && (
                    <span className="text-xs font-medium px-2 py-0.5 rounded-lg"
                      style={{ background: "rgba(5,150,105,0.08)", color: "#059669" }}>
                      {matchCount} found
                    </span>
                  )}
                </div>
                {extractFromJd && resumes.length > 0 && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-lg"
                    style={{ background: "rgba(99,102,241,0.08)", color: "#6366F1" }}>
                    AI Enhanced
                  </span>
                )}
              </div>

              {/* Empty state */}
              {resumes.length === 0 && !loading && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                    style={{ background: "rgba(99,102,241,0.06)" }}>
                    <SearchIcon className="w-7 h-7" style={{ color: "#6366F1" }} />
                  </div>
                  <p className="text-sm font-medium mb-1" style={{ color: "#0F172A" }}>No results yet</p>
                  <p className="text-xs" style={{ color: "#94A3B8" }}>
                    Paste a job description and click search to find matching candidates
                  </p>
                </div>
              )}

              {/* Loading skeleton */}
              {loading && (
                <div className="flex flex-col gap-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="rounded-xl p-4 animate-pulse" style={{ background: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.06)" }}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg" style={{ background: "rgba(0,0,0,0.06)" }} />
                        <div className="flex-1">
                          <div className="h-3.5 w-48 rounded mb-2" style={{ background: "rgba(0,0,0,0.06)" }} />
                          <div className="h-3 w-32 rounded" style={{ background: "rgba(0,0,0,0.04)" }} />
                        </div>
                        <div className="w-12 h-12 rounded-full" style={{ background: "rgba(0,0,0,0.04)" }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Results list */}
              {resumes.length > 0 && (
                <div className="flex flex-col gap-3">
                  {resumes.map((resume, index) => (
                    <div key={resume.filename}
                      className="rounded-xl p-4 group transition-shadow duration-200 hover:shadow-md"
                      style={{
                        background: "#FFFFFF",
                        border: "1px solid rgba(0,0,0,0.06)",
                        animation: `fade-in-up 0.3s ease-out ${index * 0.05}s both`,
                      }}>
                      <div className="flex items-start gap-3">
                        {/* Rank */}
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold"
                          style={{
                            background: index === 0 ? "rgba(99,102,241,0.08)" : "rgba(0,0,0,0.03)",
                            color: index === 0 ? "#6366F1" : "#94A3B8",
                          }}>
                          #{index + 1}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <FileIcon className="w-3.5 h-3.5 shrink-0" style={{ color: "#94A3B8" }} />
                            <p className="text-sm font-medium truncate" style={{ color: "#0F172A" }}>{resume.filename}</p>
                          </div>
                          {resume.job_title && (
                            <p className="text-xs mb-1" style={{ color: "#64748B" }}>{resume.job_title}</p>
                          )}
                          <div className="flex items-center gap-3 text-xs" style={{ color: "#94A3B8" }}>
                            {resume.years_of_experience !== undefined && (
                              <span>{resume.years_of_experience} yrs exp</span>
                            )}
                          </div>
                        </div>

                        {/* Score ring */}
                        <div className="relative w-12 h-12 shrink-0">
                          <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
                            <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="3" />
                            <circle cx="22" cy="22" r="18" fill="none"
                              stroke={getScoreColor(resume.score)}
                              strokeWidth="3"
                              strokeDasharray={`${(resume.score / 100) * 113} 113`}
                              strokeLinecap="round"
                              style={{ transition: "stroke-dasharray 0.6s ease-out" }} />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-[11px] font-bold" style={{ color: getScoreColor(resume.score) }}>
                              {resume.score.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 mt-3 pt-3" style={{ borderTop: "1px solid rgba(0,0,0,0.06)" }}>
                        <button
                          onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_URL}/resumes/${resume.filename}`, "_blank")}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors duration-200 hover:bg-indigo-50"
                          style={{ background: "rgba(99,102,241,0.06)", color: "#6366F1", border: "1px solid rgba(99,102,241,0.1)" }}>
                          <ExternalLinkIcon className="w-3 h-3" />
                          View
                        </button>
                        <a
                          href={`${process.env.NEXT_PUBLIC_API_URL}/resumes/download/${resume.filename}`}
                          download
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors duration-200 hover:bg-emerald-50"
                          style={{ background: "rgba(5,150,105,0.06)", color: "#059669", border: "1px solid rgba(5,150,105,0.1)" }}>
                          <DownloadIcon className="w-3 h-3" />
                          Download
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
