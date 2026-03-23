"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShootingStars } from "@/components/ShootingStars";
import { StarsBackground } from "@/components/StarsBackground";

type IconProps = { className?: string; style?: React.CSSProperties };

interface MatchedResume {
  id: number;
  filename: string;
  job_title: string;
  years_of_experience: number;
  skills: string;
  programming_languages: string;
  achievements: string;
  similarity_score: number;
}

interface JobRequirements {
  "Job title": string;
  Skills: string;
  "Programming Languages": string;
  "Years of experience": number;
}

interface ApiResponse {
  matches: MatchedResume[];
  matchCount: number;
  returnedCount: number;
  vectorSearchUsed: boolean;
  llmEnhanced?: boolean;
  extractedSkills?: string[];
  extractedLanguages?: string[];
  jobRequirements?: JobRequirements;
}

function SparklesIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    </svg>
  );
}

function SearchIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function FileTextIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" />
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

function ArrowLeftIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 19-7-7 7-7" /><path d="M19 12H5" />
    </svg>
  );
}

function getScoreColor(score: number) {
  if (score >= 80) return "#34D399";
  if (score >= 60) return "#A78BFA";
  if (score >= 40) return "#FBBF24";
  return "#EF4444";
}

function getScoreLabel(score: number) {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  return "Low";
}

export default function RecruitersPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [resumes, setResumes] = useState<MatchedResume[]>([]);
  const [error, setError] = useState("");
  const [jobReqs, setJobReqs] = useState<JobRequirements | null>(null);
  const [matchCount, setMatchCount] = useState(0);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError("");
    setResumes([]);
    setJobReqs(null);
    setMatchCount(0);
    setSearched(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/search/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobDescription: query,
          extractFromJd: true,
          topN: 20,
          threshold: 0.3,
        }),
      });

      if (!response.ok) throw new Error("Failed to fetch matches. Please try again.");

      const data: ApiResponse = await response.json();

      if (data.jobRequirements) setJobReqs(data.jobRequirements);
      setMatchCount(data.matchCount);

      const sorted = data.matches
        .map((m) => ({ ...m, similarity_score: Math.min(m.similarity_score * 100, 100) }))
        .sort((a, b) => b.similarity_score - a.similarity_score);

      setResumes(sorted);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden" style={{ background: "#FFFFFF" }}>
      <div className="fixed inset-0 z-0">
        <StarsBackground starDensity={0.00035} />
        <ShootingStars starColor="#1E293B" trailColor="#D97706" minSpeed={15} maxSpeed={30} minDelay={2500} maxDelay={6000} starWidth={10} starHeight={1} />
      </div>

      <div className="pointer-events-none fixed inset-0 z-[1]" aria-hidden="true">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full opacity-[0.06]"
          style={{ background: "radial-gradient(ellipse, rgba(251,191,36,0.12) 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full opacity-[0.05]"
          style={{ background: "radial-gradient(circle, rgba(167,139,250,0.1) 0%, transparent 70%)" }} />
      </div>

      {/* Navbar */}
      <nav className="sticky top-0 z-50 mx-auto max-w-6xl" style={{ animation: "fade-in 0.6s ease-out" }}>
        <div className="mx-4 mt-4 flex items-center justify-between rounded-2xl px-6 py-3.5"
          style={{
            background: "rgba(255,255,255,0.8)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
            border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
          }}>
          <Link href="/" className="flex items-center gap-3 cursor-pointer">
            <Image src="/neurocruit-logo.svg" alt="Neurocruit" width={20} height={20} className="rounded" />
            <span className="text-xl font-bold tracking-tight" style={{ color: "#0F172A" }}>
              Neuro<span style={{ color: "#A78BFA" }}>cruit</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer transition-colors duration-200 hover:text-slate-900"
              style={{ color: "#94A3B8" }}>
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              Home
            </Link>
            <Link href="/evaluate"
              className="px-5 py-2 rounded-xl text-sm font-medium cursor-pointer transition-colors duration-200 hover:text-slate-900"
              style={{ color: "#34D399" }}>
              Resume Check
            </Link>
            <Link href="/login"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all duration-300 hover:shadow-[0_0_30px_rgba(202,138,4,0.5)]"
              style={{
                background: "linear-gradient(135deg, #CA8A04, #A16207)",
                boxShadow: "0 0 20px rgba(202,138,4,0.3), inset 0 1px 0 rgba(255,255,255,0.1)",
              }}>
              Sign In
            </Link>
          </div>
        </div>
      </nav>

      {/* Header */}
      <section className="relative z-10 mx-auto max-w-4xl px-6 pt-16 pb-8 text-center" style={{ animation: "fade-in-up 0.7s ease-out" }}>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6 text-sm font-medium cursor-default"
          style={{ background: "rgba(202,138,4,0.1)", border: "1px solid rgba(202,138,4,0.2)", color: "#FBBF24" }}>
          <SparklesIcon className="w-4 h-4" />
          Recruiter Intelligence
        </div>
        <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight" style={{ color: "#0F172A" }}>
          Find Your Perfect <span style={{ color: "#FBBF24" }}>Candidates</span>
        </h1>
        <p className="text-lg max-w-2xl mx-auto mb-10" style={{ color: "#94A3B8" }}>
          Describe who you&apos;re looking for in plain English. Our AI will extract requirements
          and rank the best matching resumes from our database.
        </p>
      </section>

      {/* Search Input */}
      <section className="relative z-10 mx-auto max-w-3xl px-6 pb-8" style={{ animation: "fade-in-up 0.7s ease-out 0.1s both" }}>
        <form onSubmit={handleSearch}>
          <div className="rounded-2xl p-1" style={{
            background: "rgba(0,0,0,0.02)", border: "1px solid rgba(202,138,4,0.15)",
            boxShadow: "0 8px 40px rgba(0,0,0,0.06)",
          }}>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Looking for an AI/ML Engineer with 10 years of experience in Alpharetta, GA. Must have expertise in Python, TensorFlow, PyTorch, and cloud platforms like AWS or GCP. Experience with NLP and computer vision is preferred..."
              className="w-full min-h-[140px] px-5 py-4 rounded-xl text-sm placeholder:text-slate-500 outline-none resize-vertical"
              style={{ background: "transparent", color: "#0F172A" }}
            />
            <div className="flex items-center justify-between px-3 pb-3">
              <p className="text-xs" style={{ color: "#64748B" }}>
                {query.length > 0 ? `${query.length} characters` : "Describe the role, skills, experience, and location"}
              </p>
              <button type="submit" disabled={loading || !query.trim()}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-[0_0_30px_rgba(202,138,4,0.5)]"
                style={{
                  background: "linear-gradient(135deg, #CA8A04, #A16207)",
                  boxShadow: "0 0 20px rgba(202,138,4,0.25), inset 0 1px 0 rgba(255,255,255,0.1)",
                }}>
                {loading ? (
                  <><LoaderIcon className="w-4 h-4 animate-spin" />Analyzing...</>
                ) : (
                  <><SearchIcon className="w-4 h-4" />Find Candidates</>
                )}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Results */}
      <section className="relative z-10 mx-auto max-w-4xl px-6 pb-20">
        {/* AI-Extracted Requirements */}
        {jobReqs && (
          <div className="mb-6 p-5 rounded-2xl" style={{
            background: "rgba(124,58,237,0.06)", border: "1px solid rgba(124,58,237,0.12)",
            animation: "fade-in-up 0.4s ease-out",
          }}>
            <div className="flex items-center gap-2 mb-4">
              <SparklesIcon className="w-4 h-4" style={{ color: "#A78BFA" }} />
              <span className="text-sm font-semibold" style={{ color: "#0F172A" }}>AI-Extracted Requirements</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {jobReqs["Job title"] && (
                <div className="sm:col-span-2">
                  <p className="text-[10px] uppercase font-medium tracking-wider mb-1" style={{ color: "#64748B" }}>Job Title</p>
                  <p className="text-sm font-medium" style={{ color: "#0F172A" }}>{jobReqs["Job title"]}</p>
                </div>
              )}
              {jobReqs.Skills && (
                <div>
                  <p className="text-[10px] uppercase font-medium tracking-wider mb-1.5" style={{ color: "#64748B" }}>Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {jobReqs.Skills.split(",").map((skill, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md text-xs font-medium"
                        style={{ background: "rgba(167,139,250,0.1)", color: "#A78BFA", border: "1px solid rgba(167,139,250,0.15)" }}>
                        {skill.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {jobReqs["Programming Languages"] && (
                <div>
                  <p className="text-[10px] uppercase font-medium tracking-wider mb-1.5" style={{ color: "#64748B" }}>Languages</p>
                  <div className="flex flex-wrap gap-1.5">
                    {jobReqs["Programming Languages"].split(",").map((lang, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md text-xs font-medium"
                        style={{ background: "rgba(52,211,153,0.1)", color: "#34D399", border: "1px solid rgba(52,211,153,0.15)" }}>
                        {lang.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {jobReqs["Years of experience"] > 0 && (
                <div>
                  <p className="text-[10px] uppercase font-medium tracking-wider mb-1" style={{ color: "#64748B" }}>Experience</p>
                  <p className="text-sm font-medium" style={{ color: "#0F172A" }}>{jobReqs["Years of experience"]}+ years</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Results header */}
        {searched && (
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold" style={{ color: "#0F172A" }}>Matching Candidates</h2>
              {matchCount > 0 && (
                <span className="text-xs font-medium px-2.5 py-1 rounded-lg"
                  style={{ background: "rgba(52,211,153,0.1)", color: "#34D399", border: "1px solid rgba(52,211,153,0.15)" }}>
                  {matchCount} found
                </span>
              )}
            </div>
            {resumes.length > 0 && (
              <span className="text-xs font-medium px-2.5 py-1 rounded-lg"
                style={{ background: "rgba(167,139,250,0.1)", color: "#A78BFA" }}>
                AI Enhanced
              </span>
            )}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-2xl p-5 animate-pulse" style={{ background: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.06)" }}>
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl" style={{ background: "rgba(0,0,0,0.06)" }} />
                  <div className="flex-1">
                    <div className="h-4 w-56 rounded mb-2" style={{ background: "rgba(0,0,0,0.06)" }} />
                    <div className="h-3 w-40 rounded" style={{ background: "rgba(0,0,0,0.03)" }} />
                  </div>
                  <div className="w-14 h-14 rounded-full" style={{ background: "rgba(0,0,0,0.04)" }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 p-4 rounded-xl mb-4"
            style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)", color: "#FCA5A5" }}>
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" /><line x1="15" x2="9" y1="9" y2="15" /><line x1="9" x2="15" y1="9" y2="15" />
            </svg>
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* Empty state */}
        {searched && !loading && resumes.length === 0 && !error && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: "rgba(202,138,4,0.08)", border: "1px solid rgba(202,138,4,0.12)" }}>
              <SearchIcon className="w-7 h-7" style={{ color: "#CA8A04" }} />
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: "#0F172A" }}>No matches found</p>
            <p className="text-xs" style={{ color: "#64748B" }}>Try broadening your search or using different keywords</p>
          </div>
        )}

        {/* Initial state */}
        {!searched && (
          <div className="flex flex-col items-center justify-center py-20 text-center" style={{ animation: "fade-in-up 0.7s ease-out 0.2s both" }}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: "rgba(202,138,4,0.08)", border: "1px solid rgba(202,138,4,0.12)" }}>
              <SearchIcon className="w-7 h-7" style={{ color: "#CA8A04" }} />
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: "#0F172A" }}>Describe your ideal candidate</p>
            <p className="text-xs max-w-sm" style={{ color: "#64748B" }}>
              Type a job description or requirements in plain English and our AI will find the best matches
            </p>
          </div>
        )}

        {/* Results list */}
        {resumes.length > 0 && (
          <div className="space-y-4">
            {resumes.map((resume, index) => {
              const score = resume.similarity_score;
              return (
                <div key={resume.id || resume.filename}
                  className="rounded-2xl p-5 transition-all duration-300 hover:bg-black/[0.02] hover:shadow-md"
                  style={{
                    background: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.06)",
                    animation: `fade-in-up 0.3s ease-out ${index * 0.05}s both`,
                  }}>
                  <div className="flex items-start gap-4">
                    {/* Rank */}
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-sm font-bold"
                      style={{
                        background: index < 3 ? "rgba(202,138,4,0.12)" : "rgba(0,0,0,0.02)",
                        color: index < 3 ? "#FBBF24" : "#64748B",
                        border: index < 3 ? "1px solid rgba(202,138,4,0.2)" : "1px solid rgba(0,0,0,0.06)",
                      }}>
                      #{index + 1}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <FileTextIcon className="w-3.5 h-3.5 shrink-0" style={{ color: "#64748B" }} />
                        <p className="text-sm font-medium truncate" style={{ color: "#0F172A" }}>{resume.filename}</p>
                      </div>
                      {resume.job_title && (
                        <p className="text-xs mb-2" style={{ color: "#94A3B8" }}>{resume.job_title}</p>
                      )}
                      <div className="flex items-center gap-3 text-xs flex-wrap" style={{ color: "#64748B" }}>
                        {resume.years_of_experience > 0 && <span>{resume.years_of_experience} yrs exp</span>}
                        {resume.skills && (
                          <div className="flex items-center gap-1 flex-wrap">
                            {resume.skills.split(",").slice(0, 4).map((s, i) => (
                              <span key={i} className="px-1.5 py-0.5 rounded text-[10px]"
                                style={{ background: "rgba(0,0,0,0.02)", color: "#64748B", border: "1px solid rgba(0,0,0,0.06)" }}>
                                {s.trim()}
                              </span>
                            ))}
                            {resume.skills.split(",").length > 4 && (
                              <span className="text-[10px]" style={{ color: "#64748B" }}>
                                +{resume.skills.split(",").length - 4} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Score ring */}
                    <div className="relative w-14 h-14 shrink-0">
                      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                        <circle cx="28" cy="28" r="23" fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="3" />
                        <circle cx="28" cy="28" r="23" fill="none"
                          stroke={getScoreColor(score)} strokeWidth="3"
                          strokeDasharray={`${(score / 100) * 144.5} 144.5`}
                          strokeLinecap="round"
                          style={{ transition: "stroke-dasharray 0.8s ease-out" }} />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xs font-bold" style={{ color: getScoreColor(score) }}>
                          {score.toFixed(0)}%
                        </span>
                        <span className="text-[8px]" style={{ color: "#64748B" }}>{getScoreLabel(score)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 mt-4 pt-4" style={{ borderTop: "1px solid rgba(0,0,0,0.06)" }}>
                    <button
                      onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_URL}/resumes/${resume.filename}`, "_blank")}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors duration-200 hover:bg-black/[0.04]"
                      style={{ background: "rgba(0,0,0,0.02)", color: "#A78BFA", border: "1px solid rgba(0,0,0,0.06)" }}>
                      <ExternalLinkIcon className="w-3 h-3" />
                      View Resume
                    </button>
                    <a
                      href={`${process.env.NEXT_PUBLIC_API_URL}/resumes/download/${resume.filename}`}
                      download
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors duration-200 hover:bg-black/[0.04]"
                      style={{ background: "rgba(0,0,0,0.02)", color: "#34D399", border: "1px solid rgba(0,0,0,0.06)" }}>
                      <DownloadIcon className="w-3 h-3" />
                      Download
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
