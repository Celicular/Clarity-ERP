"use client";

import { useState } from "react";
import "./features.css";
import Navbar from "../components/Navbar";
import SiteFooter from "../components/SiteFooter";
import WebsiteLeadModal from "../components/WebsiteLeadModal";

const MODULES = [
  {
    id: "unified-workspace",
    code: "01",
    category: "Sales & Projects",
    title: "Leads, Proposals & Dev Matching",
    summary: "Capture leads manually or via webhooks, detect duplicates, send versioned proposals, and convert won deals into skill-matched projects atomically.",
    image: "/showcase/LEADS.png",
    points: ["Exact + Levenshtein duplicate detection", "Kanban drag-and-drop & follow-up alerts", "Skill, workload & rating dev scoring"],
  },
  {
    id: "project-delivery",
    code: "02",
    category: "Delivery",
    title: "Project Workspaces & Task Boards",
    summary: "Role-gated workspaces combining 4-column task boards, subtasks, project timelines, time logs, file uploads, and bug tracking.",
    image: "/showcase/KANBAN.png",
    points: ["Tasks + nested subtask checklists", "Project bugs & general bug reports", "Per-project time logs & file vaults"],
  },
  {
    id: "payroll-engine",
    code: "03",
    category: "Finance & HR",
    title: "Invoicing, Ledger & Payroll",
    summary: "Create line-item invoices with printable PDF previews, reconcile partial/full payments, log expenses, and dispatch employee payslips.",
    image: "/showcase/FINANCE.png",
    points: ["Chronological project ledger", "Printable A4 payslips & confirmation", "Shift tracking & leave approvals"],
  },
  {
    id: "real-time-chat",
    code: "04",
    category: "Comms",
    title: "Real-Time Chat, Tickets & Webmail",
    summary: "Standalone WebSocket channels with read receipts and media uploads, HR/IT support tickets, and encrypted IMAP/SMTP webmail.",
    image: "/showcase/CHAT.png",
    points: ["Postgres LISTEN/NOTIFY live badges", "AES-256-GCM encrypted IMAP credentials", "Sandboxed HTML mail & attachment support"],
  },
];

export default function FeaturesPage() {
  const [selectedId, setSelectedId] = useState("all");
  const [showLeadModal, setShowLeadModal] = useState(false);

  const visible = selectedId === "all" ? MODULES : MODULES.filter((m) => m.id === selectedId);

  return (
    <div className="min-h-screen w-full bg-[#080808] text-zinc-100 flex flex-col">
      <Navbar />

      <section className="relative w-full min-h-[75vh] bg-[#080808] pt-36 pb-20 px-6 md:px-12 lg:px-16 flex flex-col justify-end border-b border-[#18181b]">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D9F93D]">
              Clarity CRM Architecture
            </p>
            <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight text-white leading-[0.98]">
              Engineered for every operational detail.
            </h1>
            <p className="text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
              Built on transactional PostgreSQL, HTTP-only JWT sessions, and a dedicated WebSocket sync layer.
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedId("all")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  selectedId === "all"
                    ? "bg-[#D9F93D] text-[#090909]"
                    : "bg-[#151517] border border-[#26262b] text-zinc-400 hover:text-white"
                }`}
              >
                All Modules
              </button>
              {MODULES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    selectedId === m.id
                      ? "bg-[#D9F93D] text-[#090909]"
                      : "bg-[#151517] border border-[#26262b] text-zinc-400 hover:text-white"
                  }`}
                >
                  {m.title}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 aspect-[16/10] w-full rounded-xl overflow-hidden border border-[#252529] bg-[#121214]">
            <img
              src="/showcase/HERO.png"
              alt="Clarity CRM full overview"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {visible.map((mod, idx) => (
        <section
          key={mod.id}
          id={mod.id}
          className={`w-full py-20 sm:py-28 px-6 md:px-12 lg:px-16 border-b border-[#1d1d21] ${
            idx % 2 === 0 ? "bg-[#151517]" : "bg-[#080808]"
          }`}
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 flex flex-col gap-5">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D9F93D]">
                {mod.code} · {mod.category}
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06]">
                {mod.title}
              </h2>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                {mod.summary}
              </p>
              <ul className="space-y-3 pt-2">
                {mod.points.map((pt) => (
                  <li key={pt} className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-zinc-200">
                    <span className="material-symbols-outlined text-base text-[#D9F93D]">check_circle</span>
                    {pt}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7 rounded-xl overflow-hidden border border-[#28282e] bg-[#0b0b0d]">
              <img src={mod.image} alt={mod.title} className="w-full h-full object-cover" />
            </div>
          </div>
        </section>
      ))}

      <SiteFooter onRequestDemo={() => setShowLeadModal(true)} />

      <WebsiteLeadModal isOpen={showLeadModal} onClose={() => setShowLeadModal(false)} />
    </div>
  );
}
