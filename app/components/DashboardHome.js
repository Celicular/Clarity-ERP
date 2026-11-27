"use client";

import { useState, useEffect } from "react";
import FollowUpsWidget from "./FollowUpsWidget";

function fmtMoney(val) {
  const n = parseFloat(val) || 0;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

function revenueTrend(mtd, lastMonth) {
  const cur = parseFloat(mtd) || 0;
  const prev = parseFloat(lastMonth) || 0;
  if (prev === 0) return null;
  const pct = ((cur - prev) / prev) * 100;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% vs last month`;
}

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 17) return "Good afternoon";
  return "Good evening";
}

function SkeletonCard() {
  return (
    <div className="bg-[#151517] border border-[#242428] rounded-xl p-5 flex items-center gap-4 animate-pulse">
      <div className="size-11 rounded-lg bg-[#222226] shrink-0" />
      <div className="flex flex-col gap-2 flex-1">
        <div className="h-7 w-16 bg-[#222226] rounded" />
        <div className="h-3 w-24 bg-[#222226] rounded" />
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color, bg, border, sub, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`bg-[#151517] border ${border} rounded-xl p-5 flex items-center gap-4 hover:border-[#34343a] transition-all group ${
        onClick ? "cursor-pointer" : ""
      }`}
    >
      <div className={`size-11 rounded-lg ${bg} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
        <span className={`material-symbols-outlined text-xl ${color}`}>{icon}</span>
      </div>
      <div>
        <div className="font-display text-2xl font-bold text-white tabular-nums">{value}</div>
        <div className="text-xs text-zinc-400 mt-0.5">{label}</div>
        {sub && <div className="text-[10px] text-zinc-500 mt-1">{sub}</div>}
      </div>
    </div>
  );
}

function buildAdminCards(s, onViewChange) {
  const trend = revenueTrend(s.revenue_mtd, s.revenue_last_month);
  return [
    {
      label: "Total Users",
      value: String(s.total_users ?? "—"),
      icon: "group",
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      border: "border-[#252525]",
      sub: `${s.active_users ?? 0} active`,
      onClick: () => onViewChange?.("users"),
    },
    {
      label: "Active Projects",
      value: String(s.active_projects ?? "—"),
      icon: "folder_open",
      color: "text-orange-400",
      bg: "bg-orange-500/10",
      border: "border-[#252525]",
      sub: `${s.total_projects ?? 0} total`,
      onClick: () => onViewChange?.("projects"),
    },
    {
      label: "Revenue (MTD)",
      value: fmtMoney(s.revenue_mtd),
      icon: "payments",
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-[#252525]",
      sub: trend ?? `All-time: ${fmtMoney(s.revenue_all_time)}`,
      onClick: () => onViewChange?.("projects"),
    },
    {
      label: "Open Tasks",
      value: String(s.open_tasks ?? "—"),
      icon: "task_alt",
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      border: "border-[#252525]",
      sub: `${s.completed_tasks ?? 0} completed`,
      onClick: () => onViewChange?.("projects"),
    },
    {
      label: "Pending Follow-Ups",
      value: String(s.pending_followups ?? "—"),
      icon: "calendar_today",
      color: s.overdue_followups > 0 ? "text-red-400" : "text-sky-400",
      bg: s.overdue_followups > 0 ? "bg-red-500/10" : "bg-sky-500/10",
      border: s.overdue_followups > 0 ? "border-red-500/30" : "border-[#252525]",
      sub: s.overdue_followups > 0 ? `${s.overdue_followups} overdue` : "All on track",
      onClick: () => onViewChange?.("leads"),
    },
    {
      label: "Open Leads",
      value: String(s.open_leads ?? "—"),
      icon: "leaderboard",
      color: "text-yellow-400",
      bg: "bg-yellow-500/10",
      border: "border-[#252525]",
      sub: `${s.won_leads ?? 0} won`,
      onClick: () => onViewChange?.("leads"),
    },
    {
      label: "Active Clients",
      value: String(s.active_clients ?? "—"),
      icon: "business",
      color: "text-indigo-400",
      bg: "bg-indigo-500/10",
      border: "border-[#252525]",
      onClick: () => onViewChange?.("clients"),
    },
    {
      label: "Open Invoices",
      value: String(s.open_invoices ?? "—"),
      icon: "receipt_long",
      color: "text-pink-400",
      bg: "bg-pink-500/10",
      border: "border-[#252525]",
      onClick: () => onViewChange?.("projects"),
    },
    {
      label: "Leave Requests",
      value: String(s.pending_leaves ?? "—"),
      icon: "event_busy",
      color: "text-rose-400",
      bg: "bg-rose-500/10",
      border: "border-[#252525]",
      sub: "Pending approval",
      onClick: () => onViewChange?.("leaves"),
    },
  ];
}

function buildEmployeeCards(s, dept, onViewChange) {
  const common = [
    {
      label: "My Open Tasks",
      value: String(s.my_open_tasks ?? "—"),
      icon: "task_alt",
      color: "text-orange-400",
      bg: "bg-orange-500/10",
      border: "border-[#252525]",
      sub: `${s.my_completed_tasks ?? 0} completed`,
      onClick: () => onViewChange?.("projects"),
    },
    {
      label: "Pending Follow-Ups",
      value: String(s.my_pending_followups ?? "—"),
      icon: "calendar_today",
      color: s.my_overdue_followups > 0 ? "text-red-400" : "text-sky-400",
      bg: s.my_overdue_followups > 0 ? "bg-red-500/10" : "bg-sky-500/10",
      border: s.my_overdue_followups > 0 ? "border-red-500/30" : "border-[#252525]",
      sub: s.my_overdue_followups > 0 ? `${s.my_overdue_followups} overdue` : "All on track",
      onClick: () => onViewChange?.("leads"),
    },
    {
      label: "Upcoming Meetings",
      value: String(s.my_upcoming_meetings ?? "—"),
      icon: "groups",
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      border: "border-[#252525]",
      onClick: () => onViewChange?.("meetings"),
    },
    {
      label: "Pending Leaves",
      value: String(s.my_pending_leaves ?? "—"),
      icon: "event_busy",
      color: "text-rose-400",
      bg: "bg-rose-500/10",
      border: "border-[#252525]",
      sub: `${s.my_leaves_this_year ?? 0} leaves this year`,
      onClick: () => onViewChange?.("leaves"),
    },
  ];

  let deptCards = [];
  if (dept === "Sales") {
    deptCards = [
      {
        label: "My Open Leads",
        value: String(s.my_open_leads ?? "—"),
        icon: "leaderboard",
        color: "text-yellow-400",
        bg: "bg-yellow-500/10",
        border: "border-[#252525]",
        sub: `${s.my_total_leads ?? 0} total assigned`,
        onClick: () => onViewChange?.("leads"),
      },
      {
        label: "Won (MTD)",
        value: String(s.my_won_leads_mtd ?? "—"),
        icon: "emoji_events",
        color: "text-emerald-400",
        bg: "bg-emerald-500/10",
        border: "border-[#252525]",
        sub: "Leads won this month",
        onClick: () => onViewChange?.("sales-dash"),
      },
      {
        label: "Open Proposals",
        value: String(s.my_open_proposals ?? "—"),
        icon: "description",
        color: "text-blue-400",
        bg: "bg-blue-500/10",
        border: "border-[#252525]",
        sub: "Awaiting response",
        onClick: () => onViewChange?.("leads"),
      },
    ];
  } else if (dept === "Development") {
    deptCards = [
      {
        label: "Active Projects",
        value: String(s.my_active_projects ?? "—"),
        icon: "rocket_launch",
        color: "text-orange-400",
        bg: "bg-orange-500/10",
        border: "border-[#252525]",
        sub: "Projects assigned to me",
        onClick: () => onViewChange?.("projects"),
      },
      {
        label: "Open Bugs",
        value: String(s.my_open_bugs ?? "—"),
        icon: "bug_report",
        color: "text-red-400",
        bg: "bg-red-500/10",
        border: "border-[#252525]",
        sub: `${s.my_bugs_fixed_mtd ?? 0} fixed this month`,
        onClick: () => onViewChange?.("bug-reports"),
      },
      {
        label: "Hours Logged (MTD)",
        value: `${parseFloat(s.my_hours_logged_mtd || 0).toFixed(1)}h`,
        icon: "schedule",
        color: "text-blue-400",
        bg: "bg-blue-500/10",
        border: "border-[#252525]",
        sub: "This month",
        onClick: () => onViewChange?.("projects"),
      },
    ];
  } else if (dept === "Finance") {
    deptCards = [
      {
        label: "Open Invoices",
        value: String(s.open_invoices ?? "—"),
        icon: "receipt_long",
        color: "text-pink-400",
        bg: "bg-pink-500/10",
        border: "border-[#252525]",
        sub: "Awaiting payment",
        onClick: () => onViewChange?.("projects"),
      },
      {
        label: "Revenue (MTD)",
        value: fmtMoney(s.revenue_mtd),
        icon: "payments",
        color: "text-emerald-400",
        bg: "bg-emerald-500/10",
        border: "border-[#252525]",
        sub: "This calendar month",
        onClick: () => onViewChange?.("projects"),
      },
      {
        label: "Pending Payslips",
        value: String(s.pending_payslips ?? "—"),
        icon: "account_balance",
        color: "text-indigo-400",
        bg: "bg-indigo-500/10",
        border: "border-[#252525]",
        sub: "Not yet paid",
        onClick: () => onViewChange?.("payslips"),
      },
    ];
  } else if (dept === "HR") {
    deptCards = [
      {
        label: "Pending Leaves",
        value: String(s.pending_leaves ?? "—"),
        icon: "event_busy",
        color: "text-rose-400",
        bg: "bg-rose-500/10",
        border: "border-[#252525]",
        sub: "Company-wide",
        onClick: () => onViewChange?.("leaves"),
      },
      {
        label: "Active Employees",
        value: String(s.active_employees ?? "—"),
        icon: "group",
        color: "text-blue-400",
        bg: "bg-blue-500/10",
        border: "border-[#252525]",
      },
      {
        label: "Upcoming Meetings",
        value: String(s.upcoming_meetings ?? "—"),
        icon: "groups",
        color: "text-orange-400",
        bg: "bg-orange-500/10",
        border: "border-[#252525]",
        sub: "Scheduled",
        onClick: () => onViewChange?.("meetings"),
      },
    ];
  }

  return [...common, ...deptCards];
}

const ACCENT_OPTIONS = [
  { id: "orange", label: "Amber Orange", swatch: "bg-orange-500" },
  { id: "blue", label: "Cobalt Blue", swatch: "bg-blue-500" },
  { id: "emerald", label: "Emerald", swatch: "bg-emerald-500" },
  { id: "amber", label: "Gold", swatch: "bg-amber-400" },
];

export default function DashboardHome({ user, onViewChange, navItems = [], preferences, onPreferencesChange }) {
  const isAdmin = user.role === "ADMIN";
  const dept = user.sub_role_dept || "";
  const firstName = user.name?.split(" ")[0] || user.name || "there";

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [overdueCount, setOverdueCount] = useState(0);

  const [shiftInfo, setShiftInfo] = useState({ status: "idle", startTime: null });
  const [shiftBusy, setShiftBusy] = useState(false);
  const [meetings, setMeetings] = useState([]);
  const [elevatedNotes, setElevatedNotes] = useState([]);
  const [focusText, setFocusText] = useState(preferences?.daily_focus || "");
  const [savingFocus, setSavingFocus] = useState(false);
  const [focusSaved, setFocusSaved] = useState(false);

  useEffect(() => {
    setFocusText(preferences?.daily_focus || "");
  }, [preferences?.daily_focus]);

  useEffect(() => {
    const endpoint = isAdmin ? "/api/admin/stats" : "/api/employee/stats";
    fetch(endpoint)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setStats(data.stats);
        else setError(data.error || "Failed to load stats.");
      })
      .catch(() => setError("Network error."))
      .finally(() => setLoading(false));

    fetch("/api/activity/check-ongoing")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (d.has_ongoing_session) {
          setShiftInfo({
            status: d.has_active_break ? "on_break" : "active",
            startTime: d.session?.session_start_time || null,
          });
        } else {
          setShiftInfo({ status: "idle", startTime: null });
        }
      })
      .catch(() => {});

    fetch("/api/meetings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.meetings) {
          const upcoming = d.meetings
            .filter((m) => m.status === "pending" && new Date(m.scheduled_at) >= new Date())
            .slice(0, 4);
          setMeetings(upcoming);
        }
      })
      .catch(() => {});

    fetch("/api/notes")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.notes) {
          const mine = d.notes.filter((n) => n.elevated_to === user.id && n.status !== "complete").slice(0, 4);
          setElevatedNotes(mine);
        }
      })
      .catch(() => {});
  }, [isAdmin, user.id]);

  async function savePreferences(patch) {
    const next = { ...(preferences || {}), ...patch };
    onPreferencesChange?.(next);
    try {
      const res = await fetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.preferences) onPreferencesChange?.(d.preferences);
      }
    } catch {}
  }

  async function handleSaveFocus(e) {
    e.preventDefault();
    setSavingFocus(true);
    await savePreferences({ daily_focus: focusText });
    setSavingFocus(false);
    setFocusSaved(true);
    setTimeout(() => setFocusSaved(false), 2000);
  }

  async function handleQuickShift() {
    setShiftBusy(true);
    try {
      if (shiftInfo.status === "idle") {
        const r = await fetch("/api/activity/start-session", { method: "POST" });
        if (r.ok) {
          setShiftInfo({ status: "active", startTime: new Date().toISOString() });
          window.dispatchEvent(new Event("shift:updated"));
        }
      } else {
        onViewChange?.("time-tracker");
      }
    } finally {
      setShiftBusy(false);
    }
  }

  function togglePin(viewId) {
    const current = preferences?.pinned_views || [];
    const next = current.includes(viewId)
      ? current.filter((v) => v !== viewId)
      : [...current, viewId].slice(0, 6);
    savePreferences({ pinned_views: next });
  }

  const cards = stats
    ? isAdmin
      ? buildAdminCards(stats, onViewChange)
      : buildEmployeeCards(stats, dept, onViewChange)
    : [];

  const gridCols = isAdmin
    ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
    : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4";

  const skeletonCount = isAdmin ? 9 : 7;
  const pinnedIds = preferences?.pinned_views?.length
    ? preferences.pinned_views
    : navItems.filter((n) => n.id !== "dashboard").slice(0, 4).map((n) => n.id);
  const pinnedItems = pinnedIds
    .map((id) => navItems.find((n) => n.id === id))
    .filter(Boolean);

  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
            {todayFormatted} · {isAdmin ? "Executive Workspace" : dept || "Team Workspace"}
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-white tracking-tight">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-zinc-500">
            {user.designation ? `${user.designation}${user.department ? ` · ${user.department}` : ""}` : "Your live operational snapshot and daily queue."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isAdmin && (
            <button
              onClick={handleQuickShift}
              disabled={shiftBusy}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                shiftInfo.status === "active"
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/15"
                  : shiftInfo.status === "on_break"
                  ? "bg-amber-500/10 border-amber-500/25 text-amber-400 hover:bg-amber-500/15"
                  : "bg-[#1a1a1a] border-[#2d2d2d] text-white hover:border-orange-500/50"
              }`}
            >
              <span className="material-symbols-outlined text-base">
                {shiftInfo.status === "idle" ? "play_arrow" : shiftInfo.status === "on_break" ? "coffee" : "schedule"}
              </span>
              {shiftBusy
                ? "Starting..."
                : shiftInfo.status === "idle"
                ? "Clock In Now"
                : shiftInfo.status === "on_break"
                ? "On Break · Manage"
                : "Shift Active · Manage"}
            </button>
          )}

          {overdueCount > 0 && (
            <button
              onClick={() => onViewChange?.("leads")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 hover:bg-red-500/20 transition-all text-xs font-semibold"
            >
              <span className="material-symbols-outlined text-base">alarm</span>
              {overdueCount} overdue follow-up{overdueCount !== 1 ? "s" : ""}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleSaveFocus}
          className="lg:col-span-7 bg-[#161616] border border-[#252525] rounded-2xl p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400 flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-orange-400">target</span>
              Personal Focus for Today
            </span>
            {focusSaved && <span className="text-[11px] text-emerald-400 font-medium">Saved</span>}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={focusText}
              onChange={(e) => setFocusText(e.target.value)}
              placeholder="Write your main goal or reminder for today..."
              maxLength={280}
              className="flex-1 bg-[#111] border border-[#2a2a2a] rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-orange-500/50"
            />
            <button
              type="submit"
              disabled={savingFocus}
              className="px-4 py-2 rounded-xl bg-[#242424] hover:bg-[#303030] border border-[#333] text-xs font-semibold text-white transition-colors disabled:opacity-50"
            >
              {savingFocus ? "Saving..." : "Save"}
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 bg-[#161616] border border-[#252525] rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400 flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-blue-400">tune</span>
              Workspace Personalization
            </span>
            <button
              onClick={() => savePreferences({ compact_mode: !preferences?.compact_mode })}
              className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors ${
                preferences?.compact_mode
                  ? "bg-orange-500/15 border-orange-500/30 text-orange-400"
                  : "bg-[#1a1a1a] border-[#2a2a2a] text-zinc-400 hover:text-white"
              }`}
            >
              {preferences?.compact_mode ? "Compact: On" : "Compact: Off"}
            </button>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-500">Sidebar Accent</span>
            <div className="flex items-center gap-2">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  onClick={() => savePreferences({ accent_color: opt.id })}
                  className={`size-6 rounded-full ${opt.swatch} transition-transform ${
                    preferences?.accent_color === opt.id ? "ring-2 ring-white ring-offset-2 ring-offset-[#161616] scale-110" : "opacity-60 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-zinc-500 mr-1">Quick Jump:</span>
        {pinnedItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onViewChange?.(item.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181818] border border-[#282828] hover:border-orange-500/40 text-xs font-medium text-zinc-300 hover:text-white transition-all"
          >
            <span className="material-symbols-outlined text-sm text-zinc-400">{item.icon}</span>
            {item.label}
          </button>
        ))}
        <div className="relative group ml-auto">
          <button
            type="button"
            className="flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300 px-2.5 py-1.5 rounded-lg border border-transparent hover:border-[#2a2a2a]"
          >
            <span className="material-symbols-outlined text-sm">push_pin</span>
            Customize Shortcuts
          </button>
          <div className="hidden group-hover:flex flex-col gap-1 absolute right-0 top-full mt-1 w-48 bg-[#181818] border border-[#2d2d2d] rounded-xl p-2 z-30 shadow-xl">
            {navItems
              .filter((n) => n.id !== "dashboard")
              .map((n) => {
                const active = pinnedIds.includes(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => togglePin(n.id)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-left ${
                      active ? "bg-orange-500/15 text-orange-300" : "text-zinc-400 hover:bg-[#222] hover:text-white"
                    }`}
                  >
                    <span className="truncate">{n.label}</span>
                    {active && <span className="material-symbols-outlined text-xs">check</span>}
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
          <span className="material-symbols-outlined text-base">error</span>
          {error}
        </div>
      )}

      <div className={`grid ${gridCols} gap-4`}>
        {loading
          ? Array.from({ length: skeletonCount }).map((_, i) => <SkeletonCard key={i} />)
          : cards.map((card) => <StatCard key={card.label} {...card} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <FollowUpsWidget
            onOverdueCount={setOverdueCount}
            onLeadClick={() => onViewChange?.("leads")}
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-[#161616] border border-[#252525] rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#252525]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-400 text-xl">groups</span>
                <span className="text-sm font-bold text-white">Upcoming Meetings</span>
              </div>
              <button
                onClick={() => onViewChange?.("meetings")}
                className="text-xs text-zinc-500 hover:text-white transition-colors"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-[#1e1e1e]">
              {meetings.length === 0 ? (
                <div className="py-6 text-center text-xs text-zinc-600">No upcoming meetings scheduled.</div>
              ) : (
                meetings.map((m) => (
                  <div key={m.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">{m.title}</div>
                      <div className="text-[11px] text-zinc-500">
                        {new Date(m.scheduled_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        {" · "}
                        {m.platform}
                      </div>
                    </div>
                    {m.meeting_link && (
                      <a
                        href={m.meeting_link}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-500/25 text-blue-400 text-[11px] font-semibold hover:bg-blue-500/25"
                      >
                        Join
                      </a>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-[#161616] border border-[#252525] rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#252525]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-orange-400 text-xl">sticky_note_2</span>
                <span className="text-sm font-bold text-white">Elevated to You</span>
              </div>
              <button
                onClick={() => onViewChange?.("notes")}
                className="text-xs text-zinc-500 hover:text-white transition-colors"
              >
                Open notes
              </button>
            </div>
            <div className="divide-y divide-[#1e1e1e]">
              {elevatedNotes.length === 0 ? (
                <div className="py-6 text-center text-xs text-zinc-600">No open notes elevated to you.</div>
              ) : (
                elevatedNotes.map((n) => (
                  <div key={n.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white truncate">{n.topic}</span>
                      <span className="text-[10px] text-orange-400 capitalize">{n.status.replace("_", " ")}</span>
                    </div>
                    <p className="text-xs text-zinc-500 truncate mt-0.5">{n.description}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
