"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";

type IconProps = { className?: string; style?: React.CSSProperties };

function EyeIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" /><line x1="2" x2="22" y1="2" y2="22" />
    </svg>
  );
}

function MailIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function LockIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function ShieldCheckIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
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

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const passwordStrength = (() => {
    if (!password) return { level: 0, label: "", color: "" };
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 1) return { level: 1, label: "Weak", color: "#EF4444" };
    if (score <= 2) return { level: 2, label: "Fair", color: "#F59E0B" };
    if (score <= 3) return { level: 3, label: "Good", color: "#6366F1" };
    return { level: 4, label: "Strong", color: "#10B981" };
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email) { setError("Email is required"); return; }
    if (!password) { setError("Password is required"); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
    if (password !== confirmPassword) { setError("Passwords do not match"); return; }

    setLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Signup failed");

      setSuccess("Account created successfully! Redirecting...");
      setTimeout(() => { window.location.href = "/login"; }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden"
      style={{ background: "#FFFFFF" }}>

      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.08) 0%, rgba(129,140,248,0.05) 40%, transparent 70%)", animation: "float 8s ease-in-out infinite" }} />
        <div className="absolute -bottom-32 -right-32 w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(129,140,248,0.06) 0%, rgba(99,102,241,0.05) 45%, transparent 70%)", animation: "float 10s ease-in-out infinite 2s" }} />
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: "linear-gradient(rgba(99,102,241,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.05) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4" style={{ animation: "fade-in-up 0.6s ease-out forwards" }}>
        {/* Brand */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex flex-col items-center cursor-pointer">
            <Image src="/neurocruit-logo.png" alt="Neurocruit" width={56} height={56} className="rounded-2xl mb-4" style={{ boxShadow: "0 0 40px rgba(99,102,241,0.15)" }} />
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: "#0F172A" }}>
              Neuro<span style={{ color: "#6366F1" }}>cruit</span>
            </h1>
          </Link>
          <p className="text-sm mt-1" style={{ color: "#94A3B8" }}>AI-Powered Talent Intelligence</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl p-8 backdrop-blur-xl"
          style={{ background: "rgba(255,255,255,0.9)", border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 8px 40px rgba(0,0,0,0.06)" }}>

          <h2 className="text-xl font-semibold mb-1" style={{ color: "#0F172A" }}>Create your account</h2>
          <p className="text-sm mb-6" style={{ color: "#94A3B8" }}>Start matching top talent with AI precision</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2" style={{ color: "#475569" }}>Email Address</label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <MailIcon className="w-4 h-4" style={{ color: focusedField === "email" ? "#6366F1" : "#64748B", transition: "color 200ms" }} />
                </div>
                <input id="email" type="email" autoComplete="email" placeholder="you@university.edu"
                  className="w-full pl-10 pr-4 py-3 rounded-xl text-sm placeholder:text-slate-500 outline-none"
                  style={{
                    color: "#0F172A",
                    background: "rgba(0,0,0,0.02)",
                    border: `1px solid ${focusedField === "email" ? "rgba(99,102,241,0.5)" : "rgba(0,0,0,0.1)"}`,
                    boxShadow: focusedField === "email" ? "0 0 20px rgba(99,102,241,0.1)" : "none",
                    transition: "border 200ms, box-shadow 200ms",
                  }}
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocusedField("email")} onBlur={() => setFocusedField(null)} required />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-2" style={{ color: "#475569" }}>Password</label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <LockIcon className="w-4 h-4" style={{ color: focusedField === "password" ? "#6366F1" : "#64748B", transition: "color 200ms" }} />
                </div>
                <input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Min 6 characters"
                  className="w-full pl-10 pr-11 py-3 rounded-xl text-sm placeholder:text-slate-500 outline-none"
                  style={{
                    color: "#0F172A",
                    background: "rgba(0,0,0,0.02)",
                    border: `1px solid ${focusedField === "password" ? "rgba(99,102,241,0.5)" : "rgba(0,0,0,0.1)"}`,
                    boxShadow: focusedField === "password" ? "0 0 20px rgba(99,102,241,0.1)" : "none",
                    transition: "border 200ms, box-shadow 200ms",
                  }}
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusedField("password")} onBlur={() => setFocusedField(null)} required />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer p-0.5"
                  onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} tabIndex={-1}>
                  {showPassword ? <EyeOffIcon className="w-4 h-4" style={{ color: "#64748B" }} /> : <EyeIcon className="w-4 h-4" style={{ color: "#64748B" }} />}
                </button>
              </div>
              {password && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-1 flex-1 rounded-full" style={{ background: i <= passwordStrength.level ? passwordStrength.color : "rgba(0,0,0,0.1)", transition: "background 200ms" }} />
                    ))}
                  </div>
                  <span className="text-xs font-medium" style={{ color: passwordStrength.color }}>{passwordStrength.label}</span>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium mb-2" style={{ color: "#475569" }}>Confirm Password</label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <ShieldCheckIcon className="w-4 h-4" style={{ color: focusedField === "confirm" ? "#6366F1" : "#64748B", transition: "color 200ms" }} />
                </div>
                <input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder="Re-enter your password"
                  className="w-full pl-10 pr-11 py-3 rounded-xl text-sm placeholder:text-slate-500 outline-none"
                  style={{
                    color: "#0F172A",
                    background: "rgba(0,0,0,0.02)",
                    border: `1px solid ${focusedField === "confirm"
                      ? "rgba(99,102,241,0.5)"
                      : confirmPassword && confirmPassword !== password ? "rgba(239,68,68,0.5)"
                      : confirmPassword && confirmPassword === password ? "rgba(16,185,129,0.5)"
                      : "rgba(0,0,0,0.1)"}`,
                    boxShadow: focusedField === "confirm" ? "0 0 20px rgba(99,102,241,0.1)" : "none",
                    transition: "border 200ms, box-shadow 200ms",
                  }}
                  value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                  onFocus={() => setFocusedField("confirm")} onBlur={() => setFocusedField(null)} required />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer p-0.5"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label={showConfirmPassword ? "Hide password" : "Show password"} tabIndex={-1}>
                  {showConfirmPassword ? <EyeOffIcon className="w-4 h-4" style={{ color: "#64748B" }} /> : <EyeIcon className="w-4 h-4" style={{ color: "#64748B" }} />}
                </button>
              </div>
              {confirmPassword && confirmPassword !== password && (
                <p className="text-xs mt-1.5" style={{ color: "#EF4444" }}>Passwords do not match</p>
              )}
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm"
                style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#FCA5A5" }}>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><line x1="15" x2="9" y1="9" y2="15" /><line x1="9" x2="15" y1="9" y2="15" />
                </svg>
                {error}
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm"
                style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)", color: "#6EE7B7" }}>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />
                </svg>
                {success}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white cursor-pointer outline-none disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: loading ? "#4F46E5" : "linear-gradient(135deg, #6366F1, #4F46E5)", boxShadow: "0 0 30px rgba(99,102,241,0.25)", transition: "box-shadow 200ms" }}>
              {loading ? (
                <span className="inline-flex items-center gap-2"><LoaderIcon className="w-4 h-4 animate-spin" />Creating account...</span>
              ) : "Create Account"}
            </button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px" style={{ background: "rgba(0,0,0,0.1)" }} />
            <span className="text-xs" style={{ color: "#94A3B8" }}>or</span>
            <div className="flex-1 h-px" style={{ background: "rgba(0,0,0,0.1)" }} />
          </div>

          <p className="text-center text-sm" style={{ color: "#94A3B8" }}>
            Already have an account?{" "}
            <Link href="/login" className="font-medium cursor-pointer" style={{ color: "#6366F1" }}>Sign in</Link>
          </p>
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs" style={{ color: "#94A3B8" }}>&copy; {new Date().getFullYear()} Neurocruit. All rights reserved.</p>
          <div className="flex items-center justify-center gap-1 mt-1.5">
            <ShieldCheckIcon className="w-3 h-3" style={{ color: "#10B981" }} />
            <span className="text-xs" style={{ color: "#94A3B8" }}>256-bit SSL encrypted</span>
          </div>
        </div>
      </div>
    </div>
  );
}
