"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CursorFX from "@/components/landing/CursorFX";

const FEATURES = [
  {
    title: "Digital Campus ID &amp; QR",
    desc: "Replace plastic cards with a cryptographically signed JWT QR code that lives on every student's phone with anti-tamper security.",
    accent: "from-blue-500 to-indigo-600",
    borderGlow: "hover:border-blue-500/40",
    pillColor: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    tag: "Identity",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875A.875.875 0 014.625 4h14.75a.875.875 0 01.875.875v14.25a.875.875 0 01-.875.875H4.625a.875.875 0 01-.875-.875V4.875zM8.25 8.25h2.25v2.25H8.25V8.25zm5.25 0h2.25v2.25h-2.25V8.25zM8.25 13.5h2.25v2.25H8.25V13.5zm5.25 0h2.25v2.25h-2.25V13.5z" />
    ),
  },
  {
    title: "Real-time QR Attendance",
    desc: "Lecturers scan student QR codes in seconds. Instant verification, automated timestamps, geolocation filtering, and exportable logs.",
    accent: "from-emerald-500 to-teal-600",
    borderGlow: "hover:border-emerald-500/40",
    pillColor: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    tag: "Attendance",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5L7.5 3m13.5 4.5L16.5 3M3 16.5L7.5 21m13.5-4.5L16.5 21M7.5 12h9" />
    ),
  },
  {
    title: "Paystack Smart Wallet",
    desc: "Seamless Naira payments for tuition, faculty dues, cafeteria meals, and library fees with instant automated receipts.",
    accent: "from-amber-500 to-orange-600",
    borderGlow: "hover:border-amber-500/40",
    pillColor: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    tag: "Finance",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    ),
  },
  {
    title: "Timetables &amp; Class Radar",
    desc: "Lecturers publish schedules live. Students receive instant notifications for room updates, rescheduling, or emergency cancellations.",
    accent: "from-purple-500 to-indigo-600",
    borderGlow: "hover:border-purple-500/40",
    pillColor: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    tag: "Schedule",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    ),
  },
  {
    title: "Coursework, Quizzes &amp; AI",
    desc: "Distribute course materials, conduct timed assessments with anti-cheat detection, and leverage built-in AI academic assistants.",
    accent: "from-rose-500 to-pink-600",
    borderGlow: "hover:border-rose-500/40",
    pillColor: "text-rose-400 bg-rose-500/10 border-rose-500/20",
    tag: "LMS & AI",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    ),
  },
  {
    title: "Multi-tenant Administration",
    desc: "Single deployment, completely isolated university namespaces. Bulk user provisioning, department controls, and audit trails.",
    accent: "from-cyan-500 to-blue-600",
    borderGlow: "hover:border-cyan-500/40",
    pillColor: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
    tag: "Enterprise",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
    ),
  },
];

export default function Home() {
  const [navScrolled, setNavScrolled] = useState(false);
  const [wallet, setWallet] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observerOptions = {
      threshold: 0.12,
      rootMargin: "0px 0px -60px 0px",
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("revealed");
      });
    }, observerOptions);

    document.querySelectorAll(".scroll-reveal").forEach((el) => observer.observe(el));

    const onScroll = () => setNavScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Count the wallet balance up on mount for an eye-catching reveal.
  useEffect(() => {
    const target = 24500;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setWallet(target);
      return;
    }
    const duration = 1700;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setWallet(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Cursor-driven 3D parallax tilt + glare for the hero ID card.
  const handleTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--ry", `${(px - 0.5) * 22}deg`);
    el.style.setProperty("--rx", `${(0.5 - py) * 18}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
  };

  const resetTilt = () => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "50%");
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#060b18] text-slate-100 selection:bg-indigo-500/30 selection:text-white">
      {/* Interactive cursor effect */}
      <CursorFX />

      {/* Google AI Dev-style Subtle Ambient Radial Glows */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        {/* Top Centered Hero Glow */}
        <div className="absolute top-0 left-1/2 h-[750px] w-[1000px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-gradient-to-b from-indigo-500/20 via-blue-600/10 to-transparent blur-[160px]" />
        {/* Subtle accent glows */}
        <div className="absolute top-1/3 right-[-10%] h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[180px]" />
        <div className="absolute bottom-1/4 left-[-10%] h-[600px] w-[600px] rounded-full bg-indigo-600/10 blur-[180px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px] opacity-40" />
      </div>

      {/* Top announcement strip */}
      <div className="relative z-40 border-b border-white/5 bg-[#060b18]/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2.5 px-4 py-2 text-center text-[12px] tracking-wide text-slate-300">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-semibold text-indigo-300">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-indigo-400" />
            </span>
            NEW
          </span>
          <span className="text-slate-400">Onboarding universities for the 2026/2027 academic session</span>
          <span className="hidden text-slate-600 sm:inline">·</span>
          <Link href="/register-institution" className="inline-flex items-center font-medium text-indigo-400 hover:text-indigo-300 hover:underline">
            Register institution &rarr;
          </Link>
        </div>
      </div>

      {/* Google AI Dev-style Navigation */}
      <nav
        className={`sticky top-0 z-50 transition-all duration-300 ${
          navScrolled
            ? "border-b border-white/10 bg-[#060b18]/85 backdrop-blur-xl shadow-lg shadow-black/20"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-blue-500 to-cyan-400 p-[1px] shadow-lg shadow-indigo-500/20">
              <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#060b18]">
                <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-cyan-300 bg-clip-text text-sm font-black tracking-tight text-transparent">
                  CI
                </span>
              </div>
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-base font-semibold tracking-tight text-white group-hover:text-indigo-200 transition">Campus ID</span>
              <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">Univ&middot;OS</span>
            </div>
          </Link>

          <div className="hidden items-center gap-7 rounded-full border border-white/10 bg-white/[0.03] px-6 py-2 backdrop-blur-md md:flex">
            <a href="#overview" className="text-sm font-medium text-slate-300 transition hover:text-white">Overview</a>
            <a href="#features" className="text-sm font-medium text-slate-300 transition hover:text-white">Platform</a>
            <a href="#roles" className="text-sm font-medium text-slate-300 transition hover:text-white">For Universities</a>
            <a href="#security" className="text-sm font-medium text-slate-300 transition hover:text-white">Security</a>
            <Link href="/news" className="text-sm font-medium text-slate-300 transition hover:text-white">News</Link>
          </div>

          <div className="flex items-center gap-3.5">
            <Link
              href="/login"
              className="text-sm font-medium text-slate-300 transition hover:text-white px-2 py-1"
            >
              Sign in
            </Link>
            <Link
              href="/register-institution"
              className="group relative inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 via-blue-600 to-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-[0_0_20px_-3px_rgba(79,70,229,0.5)] transition-all hover:shadow-[0_0_30px_-3px_rgba(79,70,229,0.8)] hover:scale-[1.02]"
            >
              <span>Get started</span>
              <svg className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section — Centered Google AI Dev Style */}
      <section id="overview" className="relative px-6 pt-20 pb-16 sm:pt-28 sm:pb-24 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          {/* Centered Pill Badge */}
          <div className="scroll-reveal inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs text-indigo-300 shadow-inner backdrop-blur-md">
            <svg className="h-3.5 w-3.5 text-indigo-400" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
            </svg>
            <span className="font-medium tracking-wide">The Unified Operating System for African Universities</span>
          </div>

          {/* Centered Large Headline */}
          <h1 className="scroll-reveal mt-8 font-display text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
            Build the next generation of{" "}
            <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-cyan-300 bg-clip-text text-transparent">
              campus operations.
            </span>
          </h1>

          {/* Centered Subtitle */}
          <p className="scroll-reveal mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-300/90 sm:text-xl">
            Replace plastic ID cards, paper attendance sheets, and fragmented portals.
            Campus ID brings identity, payments, attendance, and coursework under one modern, cryptographically secure platform.
          </p>

          {/* Centered Action Buttons */}
          <div className="scroll-reveal mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/register-institution"
              className="group inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-indigo-500 via-blue-600 to-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-[0_10px_35px_-10px_rgba(79,70,229,0.8)] transition-all hover:scale-[1.02] hover:shadow-[0_14px_45px_-10px_rgba(79,70,229,1)]"
            >
              <span>Onboard your institution</span>
              <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 5l7 7-7 7" />
              </svg>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-7 py-3.5 text-base font-medium text-slate-200 backdrop-blur-md transition hover:border-white/30 hover:bg-white/[0.08] hover:text-white"
            >
              <span>Sign in to campus</span>
            </Link>
          </div>

          {/* Trust points */}
          <div className="scroll-reveal mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-medium text-slate-400">
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span>Production-deployed</span>
            </div>
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span>JWT &amp; bcrypt security</span>
            </div>
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span>Naira-native Paystack wallet</span>
            </div>
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span>100% Tenant isolation</span>
            </div>
          </div>

          {/* Floating Interactive 3D ID Card Showcase below CTAs */}
          <div className="scroll-reveal relative mt-16 flex justify-center">
            <div
              ref={stageRef}
              onMouseMove={handleTilt}
              onMouseLeave={resetTilt}
              className="hero-stage relative mx-auto h-[430px] w-full max-w-[380px]"
            >
              {/* Aura behind card */}
              <div className="hero-aura" />
              <div className="hero-orbit hero-orbit-1">
                <span className="hero-orbit-dot" />
              </div>
              <div className="hero-orbit hero-orbit-2">
                <span className="hero-orbit-dot hero-orbit-dot-amber" />
              </div>

              {/* Tilt Card */}
              <div className="hero-tilt">
                <div className="hero-id-card">
                  <div className="id-card-inner relative">
                    <div className="id-card-sheen" />
                    <div className="id-card-glare" />
                    <div className="id-card-scan" />

                    <div className="id-card-header">
                      <div className="id-card-logo">CI</div>
                      <div className="id-card-title">CAMPUS · ID</div>
                      <div className="ml-auto inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[8px] font-bold tracking-wider text-emerald-300">
                        <span className="h-1 w-1 rounded-full bg-emerald-400 id-card-live" />
                        ACTIVE
                      </div>
                    </div>

                    <div className="id-card-avatar">
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                      </svg>
                    </div>
                    <div className="id-card-name">Adaeze Okonkwo</div>
                    <div className="id-card-dept">Computer Science · 300L</div>

                    <div className="mt-3 flex items-center justify-between rounded-md border border-white/5 bg-black/20 px-2.5 py-2">
                      <div>
                        <div className="text-[8px] uppercase tracking-wider text-slate-500">Student ID</div>
                        <div className="text-[11px] font-mono font-semibold text-slate-200">CIU/24/CSC/0142</div>
                      </div>
                      <div className="id-card-chip" aria-hidden>
                        <span />
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>

                    <div className="id-card-barcode">
                      {[...Array(20)].map((_, i) => (
                        <div key={i} />
                      ))}
                    </div>

                    <div className="id-card-verified">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      VERIFIED
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Stat Chips */}
              <div className="hero-chip hero-chip-attendance hidden sm:block">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20">
                    <svg className="h-4 w-4 text-emerald-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Attendance recorded</div>
                    <div className="text-xs font-semibold text-white">CSC301 · 09:14 AM</div>
                  </div>
                </div>
              </div>

              <div className="hero-chip hero-chip-wallet hidden sm:block">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/20">
                    <span className="font-bold text-amber-300 text-xs">&#8358;</span>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Wallet balance</div>
                    <div className="text-xs font-semibold tabular-nums text-white">
                      &#8358; {wallet.toLocaleString()}.00
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Audited Stack Strip */}
      <section className="relative border-y border-white/5 bg-white/[0.015] py-9">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <p className="mb-6 text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
            Engineered on a resilient modern infrastructure
          </p>
          <div className="grid grid-cols-2 items-center gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              "Next.js 16",
              "MongoDB Atlas",
              "Bun · Hono",
              "Paystack",
              "JWT + Bcrypt",
              "Multi-Tenant SaaS",
            ].map((label) => (
              <div
                key={label}
                className="text-center font-display text-sm font-medium tracking-tight text-slate-400 transition hover:text-white"
              >
                {label}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Bento Strip */}
      <section className="relative px-6 py-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { num: "9+", suffix: "", label: "Integrated modules", sub: "Auth, QR, Wallet, LMS, AI" },
            { num: "3", suffix: "", label: "User role tiers", sub: "Student · Lecturer · Admin" },
            { num: "<5", suffix: "min", label: "Instant onboarding", sub: "From signup to active campus" },
            { num: "100", suffix: "%", label: "Tenant isolation", sub: "Hardware & DB namespace separation" },
          ].map((s) => (
            <div
              key={s.label}
              className="scroll-reveal rounded-2xl border border-white/10 bg-[#0c1322]/70 p-6 backdrop-blur-sm transition hover:border-indigo-500/30"
            >
              <div className="flex items-baseline gap-1">
                <span className="font-display text-4xl font-bold tracking-tight text-white">{s.num}</span>
                <span className="text-xl font-semibold text-indigo-400">{s.suffix}</span>
              </div>
              <div className="mt-2 text-sm font-semibold text-slate-200">{s.label}</div>
              <div className="mt-0.5 text-xs text-slate-400">{s.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Bento Grid — Google AI Dev Style */}
      <section id="features" className="relative px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="scroll-reveal mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-indigo-400">Platform &amp; Modules</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Powerful tools for every campus workflow.
            </h2>
            <p className="mt-4 text-base text-slate-400">
              Built on a unified user record. Seamlessly transition between identity verification, course management, payments, and automated attendance.
            </p>
          </div>

          <div className="scroll-reveal mt-16 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article
                key={f.title}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0c1322]/80 p-7 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 ${f.borderGlow} hover:shadow-xl hover:shadow-indigo-500/5`}
              >
                {/* Subtle top card accent highlight */}
                <div
                  aria-hidden
                  className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${f.accent} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
                />

                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${f.accent} shadow-md transition-transform duration-300 group-hover:scale-105`}
                    >
                      <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor">
                        {f.icon}
                      </svg>
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wider ${f.pillColor}`}>
                      {f.tag}
                    </span>
                  </div>

                  <h3
                    className="mt-6 font-display text-xl font-bold text-white transition group-hover:text-indigo-200"
                    dangerouslySetInnerHTML={{ __html: f.title }}
                  />
                  <p
                    className="mt-2.5 text-sm leading-relaxed text-slate-400"
                    dangerouslySetInnerHTML={{ __html: f.desc }}
                  />
                </div>

                <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-indigo-400 transition group-hover:text-indigo-300">
                  <span>Explore module</span>
                  <svg className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 5l7 7-7 7" />
                  </svg>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Roles Section — Google AI Dev Card Layout */}
      <section id="roles" className="relative px-6 py-24 lg:px-8 border-t border-white/5 bg-gradient-to-b from-[#060b18] via-[#080f22] to-[#060b18]">
        <div className="mx-auto max-w-7xl">
          <div className="scroll-reveal mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-indigo-400">Tailored Experience</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              One platform. Three distinct portals.
            </h2>
            <p className="mt-4 text-base text-slate-400">
              Purpose-built interfaces designed specifically for students, academic staff, and institution leadership.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {[
              {
                role: "Students",
                tagline: "Your entire campus life on your smartphone",
                accent: "from-blue-500 to-indigo-600",
                badge: "Student Portal",
                badgeColor: "text-blue-400 bg-blue-500/10 border-blue-500/20",
                items: [
                  "Permanent digital QR ID with offline caching",
                  "Live schedule with automated class reminders",
                  "Paystack Naira wallet for fees and cafeteria",
                  "Assignment submissions and online quizzes",
                  "Real-time attendance logs & CGPA tracking",
                ],
              },
              {
                role: "Lecturers",
                tagline: "Teach, verify, grade, and notify seamlessly",
                accent: "from-indigo-500 to-purple-600",
                badge: "Faculty Suite",
                badgeColor: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
                featured: true,
                items: [
                  "1-tap QR scanning to record student attendance",
                  "Real-time timetable updates & class announcements",
                  "Upload course notes & set timed assessments",
                  "AI Lecturer Assistant for grading & missing submissions",
                  "Automated at-risk student email notifications",
                ],
              },
              {
                role: "Administrators",
                tagline: "Command and control for the modern university",
                accent: "from-cyan-500 to-teal-600",
                badge: "Command Center",
                badgeColor: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
                items: [
                  "Bulk user onboarding with auto-assigned IDs",
                  "Institutional department and course catalog controls",
                  "Real-time campus-wide attendance analytics",
                  "Financial transaction oversight & revenue reports",
                  "Tenant-scoped security, role permissions & audit logs",
                ],
              },
            ].map((r) => (
              <div
                key={r.role}
                className={`scroll-reveal group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0c1322]/90 p-8 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 ${
                  r.featured
                    ? "border-indigo-500/40 shadow-[0_0_40px_-10px_rgba(79,70,229,0.3)] ring-1 ring-indigo-500/30"
                    : "hover:border-white/20"
                }`}
              >
                <div
                  aria-hidden
                  className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${r.accent}`}
                />

                <div>
                  <div className="flex items-center justify-between">
                    <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${r.badgeColor}`}>
                      {r.badge}
                    </span>
                    {r.featured && (
                      <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300 border border-indigo-500/30">
                        Popular
                      </span>
                    )}
                  </div>

                  <h3 className="mt-6 font-display text-2xl font-bold tracking-tight text-white">{r.role}</h3>
                  <p className="mt-1 text-sm text-slate-400">{r.tagline}</p>

                  <ul className="mt-8 space-y-3.5">
                    {r.items.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm text-slate-300">
                        <div className="mt-1 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-400">
                          <svg className="h-2.5 w-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-white/5">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 transition hover:text-indigo-300"
                  >
                    <span>Sign in as {r.role.toLowerCase()}</span>
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 5l7 7-7 7" />
                    </svg>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works / 3-Step Sequence */}
      <section className="relative px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="scroll-reveal mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-indigo-400">Fast Deployment</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Go live on campus in three steps.
            </h2>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {[
              {
                step: "01",
                title: "Register your institution",
                desc: "Get your unique institution namespace code and the primary university administrator account configured in seconds.",
              },
              {
                step: "02",
                title: "Provision your community",
                desc: "Admins upload faculty and student rosters. Users instantly receive secure activation invitations with unique login tokens.",
              },
              {
                step: "03",
                title: "Deploy digital campus services",
                desc: "Students and lecturers sign in, generate their cryptographic QR identity, and initiate attendance, payments, and learning.",
              },
            ].map((s, i) => (
              <div
                key={s.step}
                className="scroll-reveal relative rounded-2xl border border-white/10 bg-[#0c1322]/80 p-8 backdrop-blur-md transition hover:border-indigo-500/30"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-4xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                    {s.step}
                  </span>
                  {i < 2 && (
                    <svg
                      className="hidden h-5 w-10 text-indigo-400/30 lg:block"
                      viewBox="0 0 60 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M0 10h50m-6-6l6 6-6 6" />
                    </svg>
                  )}
                </div>
                <h3 className="mt-6 font-display text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Section — Google Dev Architecture Cards */}
      <section id="security" className="relative px-6 py-24 lg:px-8 border-t border-white/5 bg-[#070d1c]">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-12">
            <div className="scroll-reveal lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-indigo-400">Enterprise Security</p>
              <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
                Engineered for security from the core.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-slate-400">
                Every endpoint is protected with signed JWTs. Password credentials are salted with 12 bcrypt rounds.
                Tenants are strictly isolated at the database collection layer to guarantee complete data confidentiality.
              </p>

              <div className="mt-8">
                <Link
                  href="/register-institution"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-400 transition hover:text-indigo-300"
                >
                  <span>Explore enterprise architecture</span>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  title: "JWT Authentication",
                  desc: "Signed access tokens with automated expiration, token rotation, and strict scope verification.",
                  icon: "M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z",
                  color: "text-blue-400 bg-blue-500/10 border-blue-500/20",
                },
                {
                  title: "Bcrypt Salting",
                  desc: "12-round bcrypt hash algorithms with prevention against historical password reuse.",
                  icon: "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z",
                  color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
                },
                {
                  title: "Tenant Data Isolation",
                  desc: "Every record is institution-scoped. Cross-tenant access is structurally impossible at the query engine level.",
                  icon: "M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21",
                  color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
                },
                {
                  title: "DDoS &amp; Rate Limiting",
                  desc: "Intelligent IP and account-based rate limiting on sensitive authentication and payment endpoints.",
                  icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
                  color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
                },
              ].map((s) => (
                <div
                  key={s.title}
                  className="scroll-reveal rounded-2xl border border-white/10 bg-[#0c1322]/80 p-6 backdrop-blur-md transition hover:border-white/20"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${s.color}`}>
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d={s.icon} />
                    </svg>
                  </div>
                  <h4 className="mt-4 font-display text-base font-bold text-white">{s.title}</h4>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner — Google AI Dev Centered Style */}
      <section className="relative px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="scroll-reveal relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-b from-[#111a33] to-[#0a1024] p-12 text-center shadow-2xl sm:p-16 lg:p-20">
            {/* Background Glow */}
            <div aria-hidden className="absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-indigo-500/20 blur-[100px]" />

            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
                Ready to transform your university?
              </span>
              <h2 className="mt-6 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
                Bring your campus into the modern digital era.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-slate-300">
                Deploy Campus ID for your institution this semester. Get your administration signed in and onboard your first faculty and students today.
              </p>

              <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link
                  href="/register-institution"
                  className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 via-blue-600 to-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-[0_10px_35px_-10px_rgba(79,70,229,0.8)] transition-all hover:scale-[1.02]"
                >
                  <span>Register your institution</span>
                  <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 5l7 7-7 7" />
                  </svg>
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-base font-medium text-white backdrop-blur transition hover:bg-white/10"
                >
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modern Developer-Centric Footer */}
      <footer className="relative border-t border-white/10 bg-[#040813] py-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:grid-cols-5">
            <div className="col-span-2 lg:col-span-2">
              <Link href="/" className="flex items-center gap-3">
                <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-indigo-600 to-blue-500 p-[1px]">
                  <div className="flex h-full w-full items-center justify-center rounded-[7px] bg-[#040813]">
                    <span className="bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-xs font-black tracking-tight text-transparent">
                      CI
                    </span>
                  </div>
                </div>
                <div className="flex flex-col leading-none">
                  <span className="font-display text-base font-semibold tracking-tight text-white">Campus ID</span>
                  <span className="text-[9px] font-medium uppercase tracking-[0.2em] text-slate-500">Univ&middot;OS</span>
                </div>
              </Link>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-400">
                The unified operating system for the modern university. Identity, attendance, payments, and coursework &mdash; under one roof.
              </p>
              <p className="mt-3 text-[11px] text-slate-600">
                Built with precision &middot; Empowering the African campus ecosystem.
              </p>
            </div>

            <div>
              <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-200">Platform</h4>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
                <li><a href="#features" className="hover:text-indigo-300 transition">Features</a></li>
                <li><a href="#roles" className="hover:text-indigo-300 transition">For Universities</a></li>
                <li><a href="#security" className="hover:text-indigo-300 transition">Security</a></li>
                <li><Link href="/news" className="hover:text-indigo-300 transition">Updates &amp; News</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-200">Portals</h4>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
                <li><Link href="/login" className="hover:text-indigo-300 transition">Sign in</Link></li>
                <li><Link href="/register-institution" className="hover:text-indigo-300 transition">Register institution</Link></li>
                <li><Link href="/forgot-password" className="hover:text-indigo-300 transition">Account recovery</Link></li>
                <li><Link href="/activate-account" className="hover:text-indigo-300 transition">Activate token</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-200">Legal &amp; Info</h4>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
                <li><a href="#" className="hover:text-indigo-300 transition">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-indigo-300 transition">Terms of Service</a></li>
                <li><a href="#" className="hover:text-indigo-300 transition">Data Isolation</a></li>
                <li><a href="mailto:hello@smartunivid.xyz" className="hover:text-indigo-300 transition">Contact Team</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start gap-4 border-t border-white/5 pt-8 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500">
            <p>
              &copy; {new Date().getFullYear()} Campus ID &middot; smartunivid.xyz. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                All Systems Operational
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
