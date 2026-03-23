"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShootingStars } from "@/components/ShootingStars";
import { StarsBackground } from "@/components/StarsBackground";

type IconProps = { className?: string; style?: React.CSSProperties };

interface SkillGap {
  skill: string;
  importance: "high" | "medium" | "low";
}

interface EvaluationResult {
  overallScore: number;
  role: string;
  experienceYears: number;
  yourSkills: string[];
  topSkillsForRole: string[];
  missingSkills: SkillGap[];
  improvements: string[];
  strengths: string[];
}

function SparklesIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    </svg>
  );
}

function UploadIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" />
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

function CheckIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function XIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18" /><path d="m6 6 12 12" />
    </svg>
  );
}

function AlertIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4" /><path d="M12 17h.01" />
    </svg>
  );
}

function TrendUpIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" />
    </svg>
  );
}

function getImportanceColor(importance: string) {
  if (importance === "high") return { bg: "rgba(239,68,68,0.1)", color: "#EF4444", border: "rgba(239,68,68,0.15)" };
  if (importance === "medium") return { bg: "rgba(251,191,36,0.1)", color: "#FBBF24", border: "rgba(251,191,36,0.15)" };
  return { bg: "rgba(96,165,250,0.1)", color: "#60A5FA", border: "rgba(96,165,250,0.15)" };
}

export default function EvaluatePage() {
  const [resumeText, setResumeText] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setResumeText(text);
    };
    reader.readAsText(file);
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeText.trim()) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/search/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobDescription: targetRole
            ? `Looking for a ${targetRole} with the following resume content for comparison: ${resumeText.slice(0, 500)}`
            : resumeText.slice(0, 500),
          extractFromJd: true,
          topN: 20,
          threshold: 0.1,
        }),
      });

      if (!response.ok) throw new Error("Failed to evaluate. Please try again.");

      const data = await response.json();
      const jdReqs = data.jobRequirements;
      const matches = data.matches || [];

      const resumeLower = resumeText.toLowerCase();
      const allSkillsInRole: string[] = [];
      const yourSkills: string[] = [];

      matches.forEach((m: { skills?: string; programming_languages?: string }) => {
        if (m.skills) m.skills.split(",").forEach((s: string) => {
          const trimmed = s.trim();
          if (trimmed && !allSkillsInRole.includes(trimmed)) allSkillsInRole.push(trimmed);
        });
        if (m.programming_languages) m.programming_languages.split(",").forEach((l: string) => {
          const trimmed = l.trim();
          if (trimmed && !allSkillsInRole.includes(trimmed)) allSkillsInRole.push(trimmed);
        });
      });

      if (jdReqs?.Skills) {
        jdReqs.Skills.split(",").forEach((s: string) => {
          const trimmed = s.trim();
          if (trimmed && !allSkillsInRole.includes(trimmed)) allSkillsInRole.push(trimmed);
        });
      }
      if (jdReqs?.["Programming Languages"]) {
        jdReqs["Programming Languages"].split(",").forEach((l: string) => {
          const trimmed = l.trim();
          if (trimmed && !allSkillsInRole.includes(trimmed)) allSkillsInRole.push(trimmed);
        });
      }

      allSkillsInRole.forEach((skill) => {
        if (resumeLower.includes(skill.toLowerCase())) yourSkills.push(skill);
      });

      const missingSkills: SkillGap[] = allSkillsInRole
        .filter((s) => !yourSkills.includes(s))
        .slice(0, 12)
        .map((skill, i) => ({
          skill,
          importance: i < 4 ? "high" as const : i < 8 ? "medium" as const : "low" as const,
        }));

      const avgExp = matches.length > 0
        ? matches.reduce((sum: number, m: { years_of_experience?: number }) => sum + (m.years_of_experience || 0), 0) / matches.length
        : 0;

      const skillCoverage = allSkillsInRole.length > 0 ? (yourSkills.length / allSkillsInRole.length) * 100 : 50;

      const strengths: string[] = [];
      if (yourSkills.length > 5) strengths.push(`Strong skill set with ${yourSkills.length} relevant skills identified`);
      if (skillCoverage > 70) strengths.push("Excellent skill coverage for this role");
      if (yourSkills.some((s) => ["react", "python", "aws", "docker", "kubernetes"].includes(s.toLowerCase())))
        strengths.push("Has in-demand industry skills");
      if (strengths.length === 0) strengths.push("Resume contains relevant technical content");

      const improvements: string[] = [];
      if (missingSkills.filter((s) => s.importance === "high").length > 0)
        improvements.push(`Add high-priority skills: ${missingSkills.filter((s) => s.importance === "high").map((s) => s.skill).join(", ")}`);
      if (missingSkills.filter((s) => s.importance === "medium").length > 0)
        improvements.push(`Consider learning: ${missingSkills.filter((s) => s.importance === "medium").map((s) => s.skill).join(", ")}`);
      improvements.push("Quantify achievements with metrics (e.g., 'reduced load time by 40%')");
      improvements.push("Tailor your resume keywords to match specific job descriptions");
      if (avgExp > 5) improvements.push(`Top candidates in this role average ${avgExp.toFixed(0)} years of experience`);

      setResult({
        overallScore: Math.min(Math.round(skillCoverage), 100),
        role: jdReqs?.["Job title"] || targetRole || "General",
        experienceYears: Math.round(avgExp),
        yourSkills,
        topSkillsForRole: allSkillsInRole.slice(0, 15),
        missingSkills,
        improvements,
        strengths,
      });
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
        <ShootingStars starColor="#1E293B" trailColor="#059669" minSpeed={12} maxSpeed={28} minDelay={2500} maxDelay={6000} starWidth={10} starHeight={1} />
      </div>

      <div className="pointer-events-none fixed inset-0 z-[1]" aria-hidden="true">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full opacity-[0.06]"
          style={{ background: "radial-gradient(ellipse, rgba(52,211,153,0.12) 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full opacity-[0.04]"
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
            <span className="text-xl font-bold tracking-tight">
              <span style={{ color: "#0F172A" }}>Neuro</span>
              <span style={{ color: "#A78BFA" }}>cruit</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer transition-colors duration-200 hover:text-[#0F172A]"
              style={{ color: "#94A3B8" }}>
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              Home
            </Link>
            <Link href="/recruiters"
              className="px-5 py-2 rounded-xl text-sm font-medium cursor-pointer transition-colors duration-200 hover:text-[#0F172A]"
              style={{ color: "#FBBF24" }}>
              Recruiters
            </Link>
            <Link href="/login"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all duration-300 hover:shadow-[0_0_30px_rgba(52,211,153,0.5)]"
              style={{
                background: "linear-gradient(135deg, #059669, #047857)",
                boxShadow: "0 0 20px rgba(52,211,153,0.3), inset 0 1px 0 rgba(255,255,255,0.1)",
              }}>
              Sign In
            </Link>
          </div>
        </div>
      </nav>

      {/* Header */}
      <section className="relative z-10 mx-auto max-w-4xl px-6 pt-16 pb-8 text-center" style={{ animation: "fade-in-up 0.7s ease-out" }}>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6 text-sm font-medium cursor-default"
          style={{ background: "rgba(52,211,153,0.1)", border: "1px solid rgba(52,211,153,0.2)", color: "#34D399" }}>
          <TrendUpIcon className="w-4 h-4" />
          Resume Evaluation
        </div>
        <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight" style={{ color: "#0F172A" }}>
          Evaluate Your <span style={{ color: "#34D399" }}>Resume</span>
        </h1>
        <p className="text-lg max-w-2xl mx-auto mb-10" style={{ color: "#94A3B8" }}>
          Upload your resume and see how you compare against candidates in similar roles.
          Discover skill gaps and get actionable improvement tips.
        </p>
      </section>

      {/* Upload Form */}
      <section className="relative z-10 mx-auto max-w-3xl px-6 pb-8" style={{ animation: "fade-in-up 0.7s ease-out 0.1s both" }}>
        <form onSubmit={handleEvaluate}>
          <div className="rounded-2xl p-6 space-y-5" style={{
            background: "rgba(0,0,0,0.02)", border: "1px solid rgba(52,211,153,0.12)",
            boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
          }}>
            {/* Target role */}
            <div>
              <label htmlFor="role" className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "#34D399" }}>
                Target Role (optional)
              </label>
              <input
                id="role"
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Senior AI/ML Engineer, Full Stack Developer, Data Scientist"
                className="w-full px-4 py-3 rounded-xl text-sm placeholder:text-slate-500 outline-none transition-all duration-200 focus:ring-1 focus:ring-emerald-500/30"
                style={{ background: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.06)", color: "#0F172A" }}
              />
            </div>

            {/* File upload */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "#34D399" }}>
                Upload Resume
              </label>
              <label className="flex flex-col items-center justify-center w-full py-8 rounded-xl cursor-pointer transition-all duration-200 hover:bg-black/[0.02] hover:shadow-md"
                style={{ background: "rgba(0,0,0,0.02)", border: "2px dashed rgba(52,211,153,0.2)" }}>
                <UploadIcon className="w-8 h-8 mb-3" style={{ color: "#34D399" }} />
                <span className="text-sm font-medium mb-1" style={{ color: "#0F172A" }}>
                  {fileName || "Click to upload your resume"}
                </span>
                <span className="text-xs" style={{ color: "#64748B" }}>
                  .txt or plain text files supported
                </span>
                <input type="file" accept=".txt,.text" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            {/* Or paste */}
            <div>
              <label htmlFor="resumeText" className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "#94A3B8" }}>
                Or Paste Resume Content
              </label>
              <textarea
                id="resumeText"
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume content here... Include your skills, experience, projects, education, etc."
                className="w-full min-h-[120px] px-4 py-3 rounded-xl text-sm placeholder:text-slate-500 outline-none resize-vertical transition-all duration-200 focus:ring-1 focus:ring-emerald-500/30"
                style={{ background: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.06)", color: "#0F172A" }}
              />
            </div>

            <button type="submit" disabled={loading || !resumeText.trim()}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-[0_0_30px_rgba(52,211,153,0.5)]"
              style={{
                background: "linear-gradient(135deg, #059669, #047857)",
                boxShadow: "0 0 20px rgba(52,211,153,0.25), inset 0 1px 0 rgba(255,255,255,0.1)",
              }}>
              {loading ? (
                <><LoaderIcon className="w-4 h-4 animate-spin" />Evaluating with AI...</>
              ) : (
                <><SparklesIcon className="w-4 h-4" />Evaluate My Resume</>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Error */}
      {error && (
        <section className="relative z-10 mx-auto max-w-3xl px-6 pb-4">
          <div className="flex items-center gap-3 p-4 rounded-xl"
            style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)", color: "#FCA5A5" }}>
            <XIcon className="w-4 h-4 shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        </section>
      )}

      {/* Results */}
      {result && (
        <section className="relative z-10 mx-auto max-w-4xl px-6 pb-20 space-y-6" style={{ animation: "fade-in-up 0.5s ease-out" }}>

          {/* Overall Score */}
          <div className="text-center p-8 rounded-2xl" style={{
            background: "rgba(0,0,0,0.02)", border: "1px solid rgba(52,211,153,0.12)",
          }}>
            <div className="relative w-28 h-28 mx-auto mb-4">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="6" />
                <circle cx="60" cy="60" r="52" fill="none"
                  stroke={result.overallScore >= 70 ? "#34D399" : result.overallScore >= 40 ? "#FBBF24" : "#EF4444"}
                  strokeWidth="6"
                  strokeDasharray={`${(result.overallScore / 100) * 326.7} 326.7`}
                  strokeLinecap="round"
                  style={{ transition: "stroke-dasharray 1s ease-out" }} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold" style={{ color: "#0F172A" }}>{result.overallScore}%</span>
                <span className="text-xs" style={{ color: "#94A3B8" }}>Skill Match</span>
              </div>
            </div>
            <h3 className="text-lg font-semibold mb-1" style={{ color: "#0F172A" }}>
              {result.role} Evaluation
            </h3>
            <p className="text-sm" style={{ color: "#64748B" }}>
              Compared against {result.experienceYears > 0 ? `candidates with ~${result.experienceYears} years experience` : "candidates in similar roles"}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Your Skills */}
            <div className="p-6 rounded-2xl" style={{
              background: "rgba(0,0,0,0.02)", border: "1px solid rgba(52,211,153,0.1)",
            }}>
              <div className="flex items-center gap-2 mb-4">
                <CheckIcon className="w-4 h-4" style={{ color: "#34D399" }} />
                <h3 className="text-sm font-semibold" style={{ color: "#0F172A" }}>Your Skills ({result.yourSkills.length})</h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.yourSkills.length > 0 ? result.yourSkills.map((skill) => (
                  <span key={skill} className="px-2.5 py-1 rounded-lg text-xs font-medium"
                    style={{ background: "rgba(52,211,153,0.1)", color: "#34D399", border: "1px solid rgba(52,211,153,0.15)" }}>
                    {skill}
                  </span>
                )) : (
                  <p className="text-xs" style={{ color: "#64748B" }}>No matching skills detected — try adding more detail to your resume</p>
                )}
              </div>
            </div>

            {/* Missing Skills */}
            <div className="p-6 rounded-2xl" style={{
              background: "rgba(0,0,0,0.02)", border: "1px solid rgba(239,68,68,0.1)",
            }}>
              <div className="flex items-center gap-2 mb-4">
                <AlertIcon className="w-4 h-4" style={{ color: "#EF4444" }} />
                <h3 className="text-sm font-semibold" style={{ color: "#0F172A" }}>Skill Gaps ({result.missingSkills.length})</h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.missingSkills.length > 0 ? result.missingSkills.map((gap) => {
                  const colors = getImportanceColor(gap.importance);
                  return (
                    <span key={gap.skill} className="px-2.5 py-1 rounded-lg text-xs font-medium"
                      style={{ background: colors.bg, color: colors.color, border: `1px solid ${colors.border}` }}>
                      {gap.skill}
                      <span className="ml-1 opacity-60">({gap.importance})</span>
                    </span>
                  );
                }) : (
                  <p className="text-xs" style={{ color: "#34D399" }}>Great! No significant skill gaps detected</p>
                )}
              </div>
            </div>
          </div>

          {/* Strengths */}
          <div className="p-6 rounded-2xl" style={{
            background: "rgba(0,0,0,0.02)", border: "1px solid rgba(167,139,250,0.1)",
          }}>
            <div className="flex items-center gap-2 mb-4">
              <SparklesIcon className="w-4 h-4" style={{ color: "#A78BFA" }} />
              <h3 className="text-sm font-semibold" style={{ color: "#0F172A" }}>Strengths</h3>
            </div>
            <ul className="space-y-2">
              {result.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#A78BFA" }} />
                  <span className="text-sm" style={{ color: "#94A3B8" }}>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Improvement Tips */}
          <div className="p-6 rounded-2xl" style={{
            background: "rgba(0,0,0,0.02)", border: "1px solid rgba(251,191,36,0.1)",
          }}>
            <div className="flex items-center gap-2 mb-4">
              <TrendUpIcon className="w-4 h-4" style={{ color: "#FBBF24" }} />
              <h3 className="text-sm font-semibold" style={{ color: "#0F172A" }}>How to Improve</h3>
            </div>
            <ul className="space-y-3">
              {result.improvements.map((tip, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full shrink-0 text-[10px] font-bold"
                    style={{ background: "rgba(251,191,36,0.1)", color: "#FBBF24", border: "1px solid rgba(251,191,36,0.15)" }}>
                    {i + 1}
                  </span>
                  <span className="text-sm" style={{ color: "#94A3B8" }}>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Top Skills in Role */}
          <div className="p-6 rounded-2xl" style={{
            background: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.06)",
          }}>
            <div className="flex items-center gap-2 mb-4">
              <TrendUpIcon className="w-4 h-4" style={{ color: "#22D3EE" }} />
              <h3 className="text-sm font-semibold" style={{ color: "#0F172A" }}>Top Skills for {result.role} Roles</h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {result.topSkillsForRole.map((skill) => {
                const hasSkill = result.yourSkills.includes(skill);
                return (
                  <span key={skill} className="px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1"
                    style={{
                      background: hasSkill ? "rgba(52,211,153,0.1)" : "rgba(0,0,0,0.03)",
                      color: hasSkill ? "#34D399" : "#64748B",
                      border: `1px solid ${hasSkill ? "rgba(52,211,153,0.15)" : "rgba(0,0,0,0.06)"}`,
                    }}>
                    {hasSkill && <CheckIcon className="w-3 h-3" />}
                    {skill}
                  </span>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
