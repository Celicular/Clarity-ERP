import Link from "next/link";
import Navbar from "../components/Navbar";
import SiteFooter from "../components/SiteFooter";

export default function AboutPage() {
  return (
    <div className="min-h-screen w-full bg-[#080808] text-zinc-100 flex flex-col">
      <Navbar />

      <section className="relative w-full min-h-[75vh] overflow-hidden bg-[#0e0e10] flex items-end pt-36 pb-16 px-6 md:px-12 lg:px-16 border-b border-[#18181b]">
        <img
          src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1800&q=80"
          alt="Clarity CRM team collaborating"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/60 to-[#080808]/30" />

        <div className="relative z-10 w-full flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D9F93D] mb-4">
              Our Story · Clarity CRM
            </p>
            <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight text-white leading-[0.98]">
              We Built What We Couldn&apos;t Find
            </h1>
          </div>

          <div className="flex items-center gap-3 text-sm font-medium text-zinc-300 shrink-0">
            <span>In collaboration with</span>
            <img
              src="/showcase/astrax.png"
              alt="Astrax"
              className="h-6 w-auto object-contain"
            />
            <span className="font-display text-white font-bold tracking-tight">Astrax</span>
          </div>
        </div>
      </section>

      <section className="w-full bg-[#151517] text-zinc-100 py-24 px-6 md:px-12 lg:px-16 border-b border-[#232327]">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-14">
          <div className="lg:col-span-7 space-y-6 text-base sm:text-lg leading-relaxed text-zinc-300">
            <p className="text-white text-xl sm:text-2xl font-medium leading-snug">
              It started with a spreadsheet that grew too large. Then a CRM that didn&apos;t connect to engineering. Then a project tracker that knew nothing about invoices or payroll.
            </p>
            <p>
              Modern teams suffer from <strong className="text-white">Software Sprawl</strong>—spending more time copying context between disconnected apps than shipping work.
            </p>
            <p>
              Clarity CRM brings sales pipelines, versioned proposals, skill-matched project execution, invoicing, time &amp; leave tracking, support tickets, real-time messaging, and IMAP webmail into one unified PostgreSQL workspace.
            </p>
            <div className="rounded-2xl bg-[#0c0c0e] border border-[#26262b] p-7 mt-8">
              <div className="font-display text-2xl font-bold text-white mb-2">
                &ldquo;Absolute clarity is the absence of friction.&rdquo;
              </div>
              <div className="text-[#D9F93D] text-xs font-semibold uppercase tracking-widest">
                Clarity CRM Engineering · In collaboration with Astrax
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            {[
              { title: "Single Source of Truth", desc: "Transactional PostgreSQL keeps leads, projects, invoices, and attendance synchronized.", icon: "database" },
              { title: "Role-Scoped by Design", desc: "Sales, Development, Finance, and HR each see focused tools without operational noise.", icon: "admin_panel_settings" },
              { title: "Real-Time Awareness", desc: "WebSockets and Postgres NOTIFY push updates instantaneously across rooms and badges.", icon: "bolt" },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl bg-[#1c1c20] border border-[#2a2a30] p-6 flex items-start gap-4">
                <span className="material-symbols-outlined text-2xl text-[#D9F93D]">{item.icon}</span>
                <div>
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
            <Link
              href="/login"
              className="mt-2 py-4 px-6 rounded-xl bg-[#D9F93D] hover:bg-[#e5ff63] text-[#090909] font-bold text-xs text-center transition-colors"
            >
              Open Workspace
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
