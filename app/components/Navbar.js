"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import WebsiteLeadModal from "./WebsiteLeadModal";

const LINKS = [
  { label: "Features", href: "/features" },
  { label: "Solutions", href: "/solutions" },
  { label: "Pricing", href: "/solutions#pricing" },
  { label: "About", href: "/about" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <header className="fixed top-4 left-0 right-0 z-50 px-4 pointer-events-none">
        <div className="pointer-events-auto max-w-4xl mx-auto flex items-center justify-between gap-4 px-3 py-2 rounded-xl bg-[#121212] border border-[#262626]">
          <Link href="/" className="flex items-center gap-2 text-white pl-1 shrink-0">
            <span className="size-7 rounded-lg bg-[#1d1d1d] border border-[#2e2e2e] flex items-center justify-center text-[#D9F93D]">
              <span className="material-symbols-outlined text-base">grid_view</span>
            </span>
            <span className="font-display text-sm font-bold tracking-tight whitespace-nowrap">Clarity CRM</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={`text-xs font-medium transition-colors whitespace-nowrap ${
                    active ? "text-white" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/login"
              className={`text-xs font-medium transition-colors whitespace-nowrap ${
                pathname === "/login" ? "text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              Log In
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowLeadModal(true)}
              className="hidden sm:inline-flex items-center justify-center rounded-lg h-8 px-4 bg-[#D9F93D] hover:bg-[#e5ff63] text-[#090909] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="md:hidden size-8 rounded-lg bg-[#1c1c1c] border border-[#2d2d2d] flex items-center justify-center text-white"
            >
              <span className="material-symbols-outlined text-lg">{mobileOpen ? "close" : "menu"}</span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="pointer-events-auto md:hidden max-w-4xl mx-auto mt-2 rounded-xl bg-[#121212] border border-[#262626] px-4 py-3 flex flex-col gap-2">
            {LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-2 text-xs font-medium text-zinc-300 hover:text-white border-b border-[#1f1f1f]"
              >
                {link.label}
              </Link>
            ))}
            <div className="flex gap-2 pt-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 flex items-center justify-center rounded-lg h-9 bg-[#1e1e1e] border border-[#2f2f2f] text-white text-xs font-semibold"
              >
                Log In
              </Link>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  setShowLeadModal(true);
                }}
                className="flex-1 rounded-lg h-9 bg-[#D9F93D] text-[#090909] text-xs font-bold"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      <WebsiteLeadModal isOpen={showLeadModal} onClose={() => setShowLeadModal(false)} />
    </>
  );
}
