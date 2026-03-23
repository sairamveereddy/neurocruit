"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";

type IconProps = { className?: string; style?: React.CSSProperties };

function HomeIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" /><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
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

function UserIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" />
    </svg>
  );
}

function LogOutIcon({ className, style }: IconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" x2="9" y1="12" y2="12" />
    </svg>
  );
}

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: HomeIcon },
  { name: "Upload", href: "/upload", icon: UploadIcon },
  { name: "Profile", href: "/profile", icon: UserIcon },
];

export default function Sidebar({ current }: { current: string }) {
  return (
    <aside className="h-screen w-[72px] flex flex-col items-center py-5 shrink-0"
      style={{ background: "#0F1420", borderRight: "1px solid rgba(99,102,241,0.1)" }}>

      {/* Logo */}
      <Link href="/" className="mb-8 cursor-pointer" title="Neurocruit Home">
        <Image src="/neurocruit-logo.svg" alt="Neurocruit" width={20} height={20} className="rounded" />
      </Link>

      {/* Nav */}
      <nav className="flex flex-col gap-2 flex-1 items-center w-full px-2">
        {navItems.map((item) => {
          const isActive = current === item.href;
          return (
            <Link key={item.name} href={item.href}
              className="relative flex flex-col items-center justify-center w-12 h-12 rounded-xl cursor-pointer group"
              style={{
                background: isActive ? "rgba(99,102,241,0.15)" : "transparent",
                transition: "background 200ms",
              }}
              title={item.name}>
              {isActive && (
                <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full" style={{ background: "#6366F1" }} />
              )}
              <item.icon className="w-5 h-5" style={{ color: isActive ? "#818CF8" : "#64748B", transition: "color 200ms" }} />
              <span className="text-[10px] mt-1 font-medium" style={{ color: isActive ? "#818CF8" : "#64748B" }}>
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <Link href="/login" className="flex flex-col items-center justify-center w-12 h-12 rounded-xl cursor-pointer mb-2"
        style={{ transition: "background 200ms" }} title="Sign Out">
        <LogOutIcon className="w-5 h-5" style={{ color: "#64748B" }} />
        <span className="text-[10px] mt-1 font-medium" style={{ color: "#64748B" }}>Logout</span>
      </Link>
    </aside>
  );
}
