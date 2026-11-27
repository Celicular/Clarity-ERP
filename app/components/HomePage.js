"use client";

import Link from "next/link";
import { useState } from "react";
import Navbar from "./Navbar";
import SiteFooter from "./SiteFooter";
import WebsiteLeadModal from "./WebsiteLeadModal";

const SHOWCASE_CARDS = [
  {
    id: "leads",
    category: "Sales",
    title: "Pipeline & Follow-Ups",
    metric: "Auto-dedupe + Kanban",
    image: "/showcase/LEADS.png",
  },
  {
    id: "kanban",
    category: "Delivery",
    title: "Project Task Boards",
    metric: "Skill-matched devs",
    image: "/showcase/KANBAN.png",
  },
  {
    id: "finance",
    category: "Finance",
    title: "Invoices & Live Ledger",
    metric: "Partial + full sync",
    image: "/showcase/FINANCE.png",
  },
  {
    id: "chat",
    category: "Comms",
    title: "Channels & Read Receipts",
    metric: "WebSocket + NOTIFY",
    image: "/showcase/CHAT.png",
  },
];

const DETAIL_SETS = [
  [
    {
      title: "Lead Dedupe & Proposals",
      subtitle: "Versioned client proposals synchronized atomically with deal values and won conversion.",
      image: "/showcase/LEADS.png",
      tag: "Sales Engine",
    },
    {
      title: "Developer Allocation",
      subtitle: "Assign engineers ranked dynamically by skill coverage, active task load, and rating.",
      image: "/showcase/ADMIN.png",
      tag: "Smart Routing",
    },
    {
      title: "Atomic Billing Ledger",
      subtitle: "Line-item invoices, partial payment reconciliation, and expense margins in one ledger.",
      image: "/showcase/FINANCE.png",
      tag: "Finance Core",
    },
  ],
  [
    {
      title: "Live Room Messaging",
      subtitle: "Dedicated WebSocket channels with read receipts, approvals, and instant presence tracking.",
      image: "/showcase/CHAT.png",
      tag: "Realtime WS",
    },
    {
      title: "Sprint & Bug Workspaces",
      subtitle: "Track subtasks, time logs, project files, and QA issues without switching tools.",
      image: "/showcase/KANBAN.png",
      tag: "Engineering",
    },
    {
      title: "Executive Overview",
      subtitle: "Company-wide revenue, headcount attendance, and project health in a single snapshot.",
      image: "/showcase/HERO.png",
      tag: "Command View",
    },
  ],
];

const COLLAGE_TILES = [
  {
    src: "https://images.unsplash.com/photo-1497215842964-222b430dc094?auto=format&fit=crop&w=700&q=80",
    pos: "top-6 left-[3%] rotate-[-4deg]",
    alt: "Workspace studio desk",
  },
  {
    src: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=700&q=80",
    pos: "top-8 right-[4%] rotate-[3deg]",
    alt: "Product engineering meeting",
  },
  {
    src: "/showcase/KANBAN.png",
    pos: "top-[42%] left-[2%] rotate-[2deg] hidden md:block",
    alt: "Clarity CRM Kanban",
  },
  {
    src: "/showcase/FINANCE.png",
    pos: "top-[40%] right-[2%] rotate-[-3deg] hidden md:block",
    alt: "Clarity CRM Finance",
  },
  {
    src: "https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=700&q=80",
    pos: "bottom-8 left-[7%] rotate-[3deg]",
    alt: "Operations review",
  },
  {
    src: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=700&q=80",
    pos: "bottom-6 right-[8%] rotate-[-4deg]",
    alt: "Team sprint planning",
  },
  {
    src: "/showcase/LEADS.png",
    pos: "top-4 left-[36%] -translate-x-1/2 rotate-[2deg] hidden xl:block",
    alt: "Clarity CRM Leads",
  },
  {
    src: "/showcase/CHAT.png",
    pos: "bottom-4 right-[30%] rotate-[2deg] hidden xl:block",
    alt: "Clarity CRM Chat",
  },
];

const TESTIMONIALS = [
  {
    name: "Nadia Patel",
    role: "VP Operations, Northstar",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&q=80",
    quote: "Moving proposals, dev allocation, and invoicing into Clarity CRM cut our handoff delays in half during the first week.",
  },
  {
    name: "Marcus Vance",
    role: "Head of Engineering, Verve",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=160&q=80",
    quote: "Our developers open one workspace for sprints, bug reports, and time logs without wading through disconnected spreadsheets.",
  },
  {
    name: "Elena Rostova",
    role: "Finance Lead, Meridian",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=160&q=80",
    quote: "Every invoice payment updates remaining balances and project profitability immediately inside the ledger.",
  },
  {
    name: "Devon Brooks",
    role: "Founder, Kinetix Labs",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80",
    quote: "From webhook lead capture to monthly payroll dispatch, the entire company runs on one reliable source of truth.",
  },
];

export default function HomePage() {
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  const [detailPage, setDetailPage] = useState(0);
  const [billingAnnual, setBillingAnnual] = useState(true);

  const filteredCards =
    activeCategory === "All"
      ? SHOWCASE_CARDS
      : SHOWCASE_CARDS.filter((c) => c.category === activeCategory);

  const activeDetailCards = DETAIL_SETS[detailPage] || DETAIL_SETS[0];

  return (
    <div className="min-h-screen w-full bg-[#080808] text-zinc-100 flex flex-col">
      <Navbar />

      <section className="relative w-full min-h-screen overflow-hidden bg-[#100d0b] flex flex-col justify-end">
        <img
          src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=2000&q=85"
          alt="Clarity CRM executive workspace"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080808]/95 via-[#080808]/55 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808]/85 via-transparent to-[#080808]/40" />

        <div className="relative z-10 w-full px-6 md:px-12 lg:px-16 pb-10 sm:pb-14 pt-32 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div className="max-w-3xl flex flex-col gap-6">
            <h1 className="font-display text-5xl sm:text-7xl lg:text-[84px] font-bold tracking-tight text-white leading-[0.98]">
              Make it yours.
              <span className="block text-zinc-300 font-medium">Teams that ship.</span>
            </h1>
            <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-xl">
              Clarity CRM unifies inbound leads, proposals, sprint execution, invoicing, payroll, live chat, and webmail inside one full-stack workspace.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => setShowLeadModal(true)}
                className="h-12 px-7 rounded-xl bg-[#D9F93D] hover:bg-[#e5ff63] text-[#090909] text-sm font-bold transition-colors cursor-pointer"
              >
                Start Workspace
              </button>
              <Link
                href="/login"
                className="h-12 px-7 rounded-xl bg-[#151515] border border-[#2f2f2f] hover:border-zinc-500 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
              >
                Sign In
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </Link>
            </div>
          </div>

          <Link
            href="/features"
            className="self-start lg:self-end flex items-center gap-3.5 bg-[#121212] border border-[#2c2c2c] hover:border-[#D9F93D]/70 rounded-xl p-2.5 pr-5 transition-colors shrink-0"
          >
            <img
              src="/showcase/HERO.png"
              alt="Clarity CRM Workspace Preview"
              className="w-20 h-12 object-cover rounded-lg border border-[#262626]"
            />
            <div>
              <div className="text-xs font-bold text-white">Clarity CRM OS</div>
              <div className="text-[11px] text-zinc-400">Live platform preview</div>
            </div>
          </Link>
        </div>
      </section>

      <section className="w-full bg-[#080808] py-32 sm:py-44 px-6">
        <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-8">
          <p className="text-2xl sm:text-4xl font-medium text-zinc-200 leading-snug tracking-tight">
            Clarity CRM is an integrated operating platform for sales, engineering, and finance—built for operators who care about every detail.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-medium text-zinc-400">
            <span className="font-display font-bold text-white tracking-tight">Clarity CRM</span>
            <span className="text-zinc-600">·</span>
            <span>In collaboration with</span>
            <img
              src="/showcase/astrax.png"
              alt="Astrax"
              className="h-5 w-auto object-contain"
            />
            <span className="font-display font-bold text-white tracking-tight">Astrax</span>
          </div>
        </div>
      </section>

      <section className="w-full bg-[#151517] text-zinc-100 py-14 sm:py-24 border-y border-[#232327]">
        <div className="w-full px-6 md:px-12 lg:px-16 pb-8 border-b border-[#252529] flex items-center justify-between text-xs font-medium tracking-wide text-zinc-500">
          <span>Clarity CRM</span>
          <span className="hidden sm:inline">Unified SaaS Suite</span>
          <span>Live Release</span>
        </div>

        <div className="w-full px-6 md:px-12 lg:px-16 pt-12 pb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h2 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.02]">
            Flagships
            <span className="block text-zinc-500 font-medium">Sales, Delivery, Finance.</span>
          </h2>

          <div className="flex flex-wrap gap-2">
            {["All", "Sales", "Delivery", "Finance", "Comms"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeCategory === cat
                    ? "bg-[#D9F93D] text-[#090909]"
                    : "bg-[#1e1e22] border border-[#2b2b30] text-zinc-400 hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full px-6 md:px-12 lg:px-16 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {filteredCards.map((card) => (
            <Link
              key={card.id}
              href="/features"
              className="group flex flex-col gap-3"
            >
              <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#0c0c0e] border border-[#2a2a30] group-hover:border-[#D9F93D]/50 transition-colors">
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="flex items-baseline justify-between gap-2 pt-1">
                <div>
                  <div className="text-base font-bold text-white">{card.title}</div>
                  <div className="text-xs text-zinc-400 mt-0.5">{card.metric}</div>
                </div>
                  <span className="text-xs font-medium text-zinc-500">{card.category}</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="w-full px-6 md:px-12 lg:px-16 pt-14 flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Production interfaces running inside Clarity CRM</span>
          <Link
            href="/features"
            className="px-5 py-2.5 rounded-xl bg-[#D9F93D] hover:bg-[#e5ff63] text-[#090909] text-xs font-bold transition-colors"
          >
            View All
          </Link>
        </div>
      </section>

      <section className="relative w-full min-h-[90vh] bg-[#080808] overflow-hidden flex items-center justify-center py-36 px-6">
        {COLLAGE_TILES.map((tile, idx) => (
          <div
            key={idx}
            className={`absolute ${tile.pos} w-44 sm:w-56 h-28 sm:h-36 rounded-xl overflow-hidden border border-[#28282c] bg-[#141416] opacity-70 hover:opacity-100 transition-opacity`}
          >
            <img src={tile.src} alt={tile.alt} className="w-full h-full object-cover" />
          </div>
        ))}

        <div className="relative z-10 text-center max-w-2xl mx-auto flex flex-col items-center gap-6">
          <h2 className="font-display text-4xl sm:text-6xl font-bold text-white tracking-tight leading-[1.04]">
            Clarity Command
            <span className="block text-zinc-400 font-medium text-2xl sm:text-4xl mt-2">
              Your entire operation in real time.
            </span>
          </h2>
          <button
            onClick={() => setShowLeadModal(true)}
            className="px-8 py-3.5 rounded-xl bg-[#D9F93D] hover:bg-[#e5ff63] text-[#090909] text-sm font-bold transition-colors cursor-pointer"
          >
            Request Live Demo
          </button>
        </div>
      </section>

      <section className="w-full bg-[#151517] text-zinc-100 py-24 sm:py-32 border-y border-[#232327]">
        <div className="w-full px-6 md:px-12 lg:px-16 text-center flex flex-col items-center gap-6 mb-16">
          <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.04]">
            It&apos;s all about the details.
            <span className="block text-zinc-500 font-medium">Built for the teams who run them.</span>
          </h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDetailPage((p) => (p === 0 ? DETAIL_SETS.length - 1 : p - 1))}
              aria-label="Previous feature set"
              className="size-10 rounded-full bg-[#1e1e22] border border-[#2d2d33] hover:border-[#D9F93D] flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">arrow_back</span>
            </button>
            <button
              type="button"
              onClick={() => setDetailPage((p) => (p + 1) % DETAIL_SETS.length)}
              aria-label="Next feature set"
              className="size-10 rounded-full bg-[#1e1e22] border border-[#2d2d33] hover:border-[#D9F93D] flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">arrow_forward</span>
            </button>
          </div>
        </div>

        <div className="w-full px-6 md:px-12 lg:px-16 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {activeDetailCards.map((item) => (
            <div key={item.title} className="flex flex-col gap-4">
              <div className="aspect-[16/11] w-full rounded-xl overflow-hidden bg-[#0c0c0e] border border-[#2a2a30]">
                <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
              </div>
              <div className="pt-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#D9F93D] mb-1">
                  {item.tag}
                </div>
                <h3 className="font-display text-lg font-bold text-white">{item.title}</h3>
                <p className="text-sm text-zinc-400 mt-1 leading-relaxed">{item.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="w-full bg-[#080808] py-28 sm:py-36 px-6 md:px-12 lg:px-16">
        <div className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div>
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-2">
              Real words.
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
              1,400+ active seats.
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-8 text-xs font-medium text-zinc-400">
            <span>99.98% Uptime</span>
            <span>PostgreSQL ACID Sync</span>
            <span>Role-Scoped Workspaces</span>
          </div>
        </div>

        <div className="w-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="rounded-2xl bg-[#131315] border border-[#242428] p-6 flex flex-col justify-between gap-8"
            >
              <p className="text-sm text-zinc-300 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              <div className="flex items-center gap-3">
                <img
                  src={t.avatar}
                  alt={t.name}
                  className="size-10 rounded-full object-cover border border-[#2d2d32]"
                />
                <div>
                  <div className="text-xs font-bold text-white">{t.name}</div>
                  <div className="text-[11px] text-zinc-500">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="w-full bg-[#080808] py-28 sm:py-36 px-6 border-t border-[#151515]">
        <div className="w-full max-w-3xl mx-auto text-center flex flex-col items-center gap-10">
          <h2 className="font-display text-5xl sm:text-7xl lg:text-8xl font-bold text-white tracking-tight leading-[0.96]">
            One platform.
            <span className="block text-zinc-400 font-medium">Own your stack.</span>
          </h2>

          <div className="w-full max-w-md rounded-2xl bg-[#141416] border border-[#26262a] p-7 text-left flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-[#232327] pb-4">
              <div>
                <div className="text-base font-bold text-white">Clarity CRM Pro</div>
                <div className="text-xs text-zinc-400">Complete multi-department suite</div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-white">{billingAnnual ? "$119" : "$149"}</div>
                <div className="text-[11px] text-zinc-500">/ month</div>
              </div>
            </div>

            <div className="flex gap-1 p-1 rounded-lg bg-[#0b0b0c] border border-[#222226]">
              <button
                type="button"
                onClick={() => setBillingAnnual(false)}
                className={`flex-1 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                  !billingAnnual ? "bg-[#232327] text-white" : "text-zinc-500"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingAnnual(true)}
                className={`flex-1 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                  billingAnnual ? "bg-[#232327] text-white" : "text-zinc-500"
                }`}
              >
                Annual (-20%)
              </button>
            </div>

            <ul className="space-y-3 text-xs text-zinc-300">
              {[
                "Leads, Kanban & Versioned Proposals",
                "Skill-Matched Developer Project Boards",
                "Invoices, Payments, Ledger & Payroll",
                "Real-Time Chat, Support Tickets & Webmail",
                "Role-Scoped Dashboards & Audit Logs",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-base text-[#D9F93D]">check_circle</span>
                  {item}
                </li>
              ))}
            </ul>

            <button
              onClick={() => setShowLeadModal(true)}
              className="w-full py-3.5 rounded-xl bg-[#D9F93D] hover:bg-[#e5ff63] text-[#090909] text-sm font-bold transition-colors cursor-pointer"
            >
              Get Started Now
            </button>
          </div>
        </div>
      </section>

      <SiteFooter onRequestDemo={() => setShowLeadModal(true)} />

      <WebsiteLeadModal isOpen={showLeadModal} onClose={() => setShowLeadModal(false)} />
    </div>
  );
}
