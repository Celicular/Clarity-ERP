"use client";

import { useState } from "react";
import Link from "next/link";

export default function SiteFooter({ onRequestDemo }) {
  const [footerEmail, setFooterEmail] = useState("");
  const [footerSubscribed, setFooterSubscribed] = useState(false);

  function handleFooterNotify(e) {
    e.preventDefault();
    if (!footerEmail.trim()) return;
    setFooterSubscribed(true);
    setFooterEmail("");
    setTimeout(() => setFooterSubscribed(false), 3000);
  }

  return (
    <footer className="mt-auto w-full bg-[#080808] border-t border-[#181818] pt-20 pb-8 px-6 md:px-12 lg:px-16 overflow-hidden text-zinc-100">
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 pb-16">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-bold tracking-tight text-white">Clarity CRM</span>
            <span className="text-zinc-600">·</span>
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
              <span>In collaboration with</span>
              <img
                src="/showcase/astrax.png"
                alt="Astrax"
                className="h-5 w-auto object-contain"
              />
              <span className="font-display font-bold text-white tracking-tight">Astrax</span>
            </div>
          </div>

          <p className="text-xs text-zinc-500 max-w-sm leading-relaxed">
            Stay updated on new Clarity CRM modules, automated workflows, and quarterly product drops.
          </p>

          <form onSubmit={handleFooterNotify} className="flex gap-2 max-w-sm mt-1">
            <input
              type="email"
              required
              value={footerEmail}
              onChange={(e) => setFooterEmail(e.target.value)}
              placeholder="you@company.com"
              className="flex-1 h-10 px-3.5 rounded-lg bg-[#121212] border border-[#262626] text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-[#D9F93D]"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-[#1c1c1c] border border-[#2e2e2e] hover:border-zinc-400 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              {footerSubscribed ? "Saved" : "Notify me"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 grid grid-cols-3 gap-8 text-xs">
          <div className="flex flex-col gap-3">
            <div className="font-semibold text-white">Platform</div>
            <Link href="/features" className="text-zinc-500 hover:text-white transition-colors">Features</Link>
            <Link href="/solutions" className="text-zinc-500 hover:text-white transition-colors">Solutions</Link>
            <Link href="/solutions#pricing" className="text-zinc-500 hover:text-white transition-colors">Pricing</Link>
            <Link href="/about" className="text-zinc-500 hover:text-white transition-colors">About</Link>
          </div>
          <div className="flex flex-col gap-3">
            <div className="font-semibold text-white">Modules</div>
            <Link href="/features#unified-workspace" className="text-zinc-500 hover:text-white transition-colors">Leads &amp; Proposals</Link>
            <Link href="/features#project-delivery" className="text-zinc-500 hover:text-white transition-colors">Project Workspaces</Link>
            <Link href="/features#payroll-engine" className="text-zinc-500 hover:text-white transition-colors">Finance &amp; Payroll</Link>
            <Link href="/features#real-time-chat" className="text-zinc-500 hover:text-white transition-colors">Chat &amp; Webmail</Link>
          </div>
          <div className="flex flex-col gap-3">
            <div className="font-semibold text-white">Workspace</div>
            <Link href="/login" className="text-zinc-500 hover:text-white transition-colors">Sign In</Link>
            {onRequestDemo ? (
              <button
                type="button"
                onClick={onRequestDemo}
                className="text-left text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                Request Demo
              </button>
            ) : (
              <Link href="/solutions" className="text-zinc-500 hover:text-white transition-colors">Request Demo</Link>
            )}
            <Link href="/solutions#pricing" className="text-zinc-500 hover:text-white transition-colors">Enterprise</Link>
          </div>
        </div>
      </div>

      <div className="w-full select-none pointer-events-none font-display text-center text-[11.5vw] leading-[0.88] font-extrabold tracking-tighter text-[#111111] whitespace-nowrap py-4">
        CLARITY CRM
      </div>

      <div className="w-full pt-6 border-t border-[#161616] flex flex-col sm:flex-row justify-between items-center text-xs font-medium text-zinc-500 gap-4">
        <span>© {new Date().getFullYear()} Clarity CRM. All rights reserved.</span>
        <div className="flex items-center gap-2 text-zinc-400">
          <span>In collaboration with</span>
          <img
            src="/showcase/astrax.png"
            alt="Astrax"
            className="h-4 w-auto object-contain"
          />
          <span className="font-display text-white font-bold tracking-tight">Astrax</span>
        </div>
      </div>
    </footer>
  );
}
