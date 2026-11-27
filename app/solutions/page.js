"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "../components/Navbar";
import SiteFooter from "../components/SiteFooter";
import WebsiteLeadModal from "../components/WebsiteLeadModal";

export default function SolutionsPage() {
  const [annual, setBillingAnnual] = useState(true);
  const [teamSize, setTeamSize] = useState(15);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const hoursSaved = teamSize * 4;

  const plans = [
    {
      name: "Starter",
      desc: "For lean teams replacing scattered spreadsheets.",
      price: annual ? 39 : 49,
      features: ["Up to 5 team members", "Leads & Kanban pipeline", "10 GB uploads", "Real-time team channels"],
      cta: "Start Free Trial",
      featured: false,
    },
    {
      name: "Professional",
      desc: "For scaling agencies & SaaS operations.",
      price: annual ? 119 : 149,
      features: [
        "Everything in Starter",
        "Up to 25 team members",
        "Developer skill matching",
        "Google Meet auto-generation",
        "Project invoicing & ledger",
      ],
      cta: "Get Full Access",
      featured: true,
    },
    {
      name: "Enterprise",
      desc: "For multi-department organizations with custom audit & hosting.",
      price: null,
      features: [
        "Everything in Professional",
        "Unlimited team members",
        "Custom sub-role hierarchy",
        "Full audit logs & dedicated Postgres",
      ],
      cta: "Contact Sales",
      featured: false,
    },
  ];

  return (
    <div className="min-h-screen w-full bg-[#080808] text-zinc-100 flex flex-col">
      <Navbar />

      <section className="relative w-full min-h-[70vh] bg-[#080808] pt-36 pb-20 px-6 md:px-12 lg:px-16 flex flex-col justify-end overflow-hidden border-b border-[#18181b]">
        <img
          src="https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1800&q=80"
          alt="Clarity CRM workflow automation"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/65 to-[#080808]/40" />

        <div className="relative z-10 max-w-4xl flex flex-col gap-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D9F93D]">
            Clarity CRM Solutions
          </p>
          <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight text-white leading-[0.98]">
            Automate the Handoffs.
          </h1>
          <p className="text-base sm:text-lg text-zinc-300 max-w-2xl leading-relaxed">
            Connect inbound leads, proposals, developer allocation, invoices, and payroll inside one transactional core.
          </p>
          <div className="pt-2">
            <button
              onClick={() => setShowLeadModal(true)}
              className="h-12 px-7 rounded-xl bg-[#D9F93D] hover:bg-[#e5ff63] text-[#090909] text-sm font-bold transition-colors cursor-pointer"
            >
              Book Architecture Demo
            </button>
          </div>
        </div>
      </section>

      <section className="w-full bg-[#151517] text-zinc-100 py-24 px-6 md:px-12 lg:px-16 border-b border-[#232327]">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center pb-20 border-b border-[#242429]">
          <div className="lg:col-span-6 flex flex-col gap-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9F93D]">
              Unified Operations
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.06]">
              Zero blind handoffs between Sales, Dev, and Finance.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              When a proposal is accepted, deal value syncs directly to the lead, converts atomically into an assigned project, and feeds the financial ledger.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              {[
                { label: "Webhook Intake", val: "Duplicate-checked" },
                { label: "Dev Matching", val: "Skill + load scored" },
                { label: "Invoice Sync", val: "Partial & paid auto-calc" },
                { label: "Attendance", val: "Shift & break ledger" },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-[#1c1c20] border border-[#2a2a30] p-4">
                  <div className="text-xs font-bold text-white">{s.label}</div>
                  <div className="text-[11px] text-zinc-400 mt-1">{s.val}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#2a2a30] bg-[#0b0b0d]">
            <img
              src="/showcase/ADMIN.png"
              alt="Clarity CRM Operations Overview"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="w-full pt-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">Team Impact Estimator</p>
            <h3 className="font-display text-3xl font-bold text-white">Estimate weekly hours reclaimed</h3>
            <p className="text-sm text-zinc-400">
              Adjust headcount across Sales, Development, Finance, and HR.
            </p>
            <div className="pt-4 flex items-center gap-4">
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={teamSize}
                onChange={(e) => setTeamSize(Number(e.target.value))}
                className="flex-1 accent-[#D9F93D]"
              />
              <span className="text-sm font-bold text-white w-24 text-right tabular-nums">{teamSize} seats</span>
            </div>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="bg-[#0e0e10] border border-[#26262b] rounded-xl p-5">
              <div className="text-xs text-zinc-400">Reclaimed / wk</div>
              <div className="text-4xl font-black text-white mt-1">{hoursSaved}h</div>
            </div>
            <div className="bg-[#0e0e10] border border-[#26262b] rounded-xl p-5">
              <div className="text-xs text-zinc-400">Tools Replaced</div>
              <div className="text-4xl font-black text-[#D9F93D] mt-1">6+</div>
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="w-full px-6 md:px-12 lg:px-16 py-28 bg-[#080808]">
        <div className="w-full">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D9F93D] mb-2">Pricing</p>
              <h2 className="font-display text-4xl sm:text-6xl font-bold text-white tracking-tight">
                Simple, Transparent Pricing
              </h2>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-[#141416] border border-[#26262b] self-start">
              <button
                type="button"
                onClick={() => setBillingAnnual(false)}
                className={`px-5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  !annual ? "bg-[#26262b] text-white" : "text-zinc-500 hover:text-white"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingAnnual(true)}
                className={`px-5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  annual ? "bg-[#D9F93D] text-[#090909] font-bold" : "text-zinc-500 hover:text-white"
                }`}
              >
                Annual (-20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {plans.map((p) => (
              <div
                key={p.name}
                className={`rounded-2xl p-8 flex flex-col border ${
                  p.featured
                    ? "bg-[#151517] border-[#D9F93D]/60"
                    : "bg-[#111113] border-[#222226]"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-2xl font-bold text-white">{p.name}</h3>
                  {p.featured && (
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D9F93D]">
                      Most Popular
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 pb-6 mb-6 border-b border-[#222226]">{p.desc}</p>
                <div className="mb-6">
                  <span className="text-5xl font-bold text-white">{p.price ? `$${p.price}` : "Custom"}</span>
                  {p.price && <span className="text-zinc-500 text-xs"> / mo</span>}
                </div>
                <ul className="space-y-3 mb-8 text-xs text-zinc-300 flex-1">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5">
                      <span className={`material-symbols-outlined text-base ${p.featured ? "text-[#D9F93D]" : "text-zinc-500"}`}>
                        check_circle
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/login"
                  className={`w-full py-3.5 rounded-xl text-center text-xs font-bold transition-colors ${
                    p.featured
                      ? "bg-[#D9F93D] hover:bg-[#e5ff63] text-[#090909]"
                      : "bg-[#1d1d20] border border-[#2f2f35] text-white hover:border-zinc-500"
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter onRequestDemo={() => setShowLeadModal(true)} />

      <WebsiteLeadModal isOpen={showLeadModal} onClose={() => setShowLeadModal(false)} />
    </div>
  );
}
