"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWebSocket } from "./WebSocketProvider";

const ACCENT_MAP = {
  orange: { activeText: "text-orange-400", dot: "bg-orange-400", ring: "border-orange-500/30" },
  blue: { activeText: "text-blue-400", dot: "bg-blue-400", ring: "border-blue-500/30" },
  emerald: { activeText: "text-emerald-400", dot: "bg-emerald-400", ring: "border-emerald-500/30" },
  amber: { activeText: "text-amber-400", dot: "bg-amber-400", ring: "border-amber-500/30" },
};

export default function Sidebar({ user, navItems, activeView, onViewChange, preferences }) {
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [overdueCount, setOverdueCount] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  const [badges, setBadges] = useState({});
  const [shiftStatus, setShiftStatus] = useState("idle");
  const router = useRouter();

  const wsCtx = useWebSocket();
  const lastEvent = wsCtx?.lastEvent;
  const companyName = process.env.NEXT_PUBLIC_COMPANY_NAME || "Clarity CRM";
  const accent = ACCENT_MAP[preferences?.accent_color] || ACCENT_MAP.orange;

  useEffect(() => {
    async function checkOverdue() {
      try {
        const res = await fetch("/api/followups?status=pending&overdue=true&limit=50");
        const data = await res.json();
        setOverdueCount((data.followups || []).length);
      } catch {}
    }
    checkOverdue();
    const iv = setInterval(checkOverdue, 90_000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    async function checkShift() {
      try {
        const res = await fetch("/api/activity/check-ongoing");
        if (!res.ok) return;
        const data = await res.json();
        if (data.has_ongoing_session) {
          setShiftStatus(data.has_active_break ? "on_break" : "active");
        } else {
          setShiftStatus("idle");
        }
      } catch {}
    }
    checkShift();
    const iv = setInterval(checkShift, 60_000);
    window.addEventListener("shift:updated", checkShift);
    return () => {
      clearInterval(iv);
      window.removeEventListener("shift:updated", checkShift);
    };
  }, []);

  useEffect(() => {
    async function checkUnread() {
      try {
        const res = await fetch("/api/chat/unread");
        const data = await res.json();
        setChatUnread(data.total || 0);
      } catch {}
    }
    checkUnread();
    const iv = setInterval(checkUnread, 30_000);
    window.addEventListener("chat:read", checkUnread);
    return () => {
      clearInterval(iv);
      window.removeEventListener("chat:read", checkUnread);
    };
  }, []);

  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.type === "global_message") {
      fetch("/api/chat/unread")
        .then((res) => res.json())
        .then((data) => setChatUnread(data.total || 0))
        .catch(() => {});
      window.dispatchEvent(new Event("chat:unread_bump"));
    } else if (lastEvent.type === "erp_sync") {
      let mod = lastEvent.module;
      if (mod === "bug_reports") mod = "bug-reports";
      if (activeView !== mod) {
        setBadges((prev) => ({ ...prev, [mod]: (prev[mod] || 0) + 1 }));
      }
    }
  }, [lastEvent, activeView]);

  function handleNavClick(itemId) {
    if (badges[itemId]) {
      setBadges((prev) => ({ ...prev, [itemId]: 0 }));
    }
    onViewChange(itemId);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  const roleBadgeClass =
    user.role === "ADMIN"
      ? "bg-amber-500/15 text-amber-300 border-amber-500/25"
      : "bg-blue-500/15 text-blue-300 border-blue-500/25";

  const shiftLabel = shiftStatus === "active" ? "Working" : shiftStatus === "on_break" ? "On Break" : "Off Shift";
  const shiftDot = shiftStatus === "active" ? "bg-emerald-400" : shiftStatus === "on_break" ? "bg-amber-400" : "bg-zinc-600";

  return (
    <aside
      className={`relative flex flex-col h-screen bg-[#121214] border-r border-[#222226] transition-all duration-300 ease-in-out shrink-0 ${
        collapsed ? "w-[64px]" : "w-[248px]"
      }`}
    >
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-6 z-10 size-6 rounded-full bg-[#1e1e22] border border-[#2f2f35] flex items-center justify-center text-zinc-500 hover:text-white hover:bg-[#2a2a30] transition-all"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <span className="material-symbols-outlined text-[14px]">
          {collapsed ? "chevron_right" : "chevron_left"}
        </span>
      </button>

      <div className="flex items-center gap-3 px-4 py-5 border-b border-[#222226] overflow-hidden">
        <div className={`shrink-0 size-8 rounded-lg bg-[#18181b] border ${accent.ring} flex items-center justify-center ${accent.activeText}`}>
          <span className="material-symbols-outlined text-lg">grid_view</span>
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <span className="font-display text-white font-bold text-base tracking-tight whitespace-nowrap block truncate">
              {companyName}
            </span>
            <span className="text-[10px] text-zinc-500 block truncate">Operations OS</span>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="mx-3 mt-4 p-3 rounded-xl bg-[#1a1a1a] border border-[#262626] flex flex-col gap-2.5 overflow-hidden">
          <div className="flex items-center gap-3">
            <div className="shrink-0 size-9 rounded-lg bg-[#242424] border border-[#333] flex items-center justify-center text-white text-xs font-bold">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-white truncate">{user.name}</div>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span className={`inline-flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded border ${roleBadgeClass}`}>
                  {user.role}
                </span>
                {(user.sub_role_name || user.sub_role_dept) && (
                  <span className="text-[10px] text-zinc-500 truncate">
                    {user.sub_role_name || user.sub_role_dept}
                  </span>
                )}
              </div>
            </div>
          </div>
          {user.role === "EMPLOYEE" && (
            <button
              onClick={() => handleNavClick("time-tracker")}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#141414] border border-[#242424] hover:border-[#343434] transition-colors text-[11px]"
            >
              <span className="flex items-center gap-1.5 text-zinc-400">
                <span className={`size-2 rounded-full ${shiftDot}`} />
                {shiftLabel}
              </span>
              <span className="text-zinc-600 text-[10px]">Shift</span>
            </button>
          )}
        </div>
      )}

      {collapsed && (
        <div className="flex justify-center mt-4">
          <div className="size-8 rounded-lg bg-[#222] border border-[#333] flex items-center justify-center text-white text-xs font-bold">
            {user.name?.charAt(0).toUpperCase()}
          </div>
        </div>
      )}

      <div className={`px-2 mt-3 ${collapsed ? "flex justify-center" : ""}`}>
        <button
          onClick={() => handleNavClick("leads")}
          title={overdueCount > 0 ? `${overdueCount} overdue follow-up${overdueCount !== 1 ? "s" : ""}` : "Follow-ups"}
          className={`relative flex items-center gap-2.5 px-3 py-2 rounded-lg w-full transition-all group ${
            overdueCount > 0
              ? "bg-red-500/10 border border-red-500/20 hover:bg-red-500/20"
              : "hover:bg-white/5 border border-transparent"
          } ${collapsed ? "justify-center" : ""}`}
        >
          <span className={`material-symbols-outlined text-xl shrink-0 ${overdueCount > 0 ? "text-red-400" : "text-zinc-600 group-hover:text-white"}`}>
            notifications
          </span>
          {overdueCount > 0 && (
            <span className="absolute top-1.5 left-7 size-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
              {overdueCount > 9 ? "9+" : overdueCount}
            </span>
          )}
          {!collapsed && (
            <span className={`text-sm font-medium whitespace-nowrap ${overdueCount > 0 ? "text-red-400" : "text-zinc-500 group-hover:text-white"}`}>
              {overdueCount > 0 ? `${overdueCount} Overdue` : "Follow-Ups"}
            </span>
          )}
        </button>
      </div>

      {!collapsed && (
        <p className="mt-4 px-4 text-[10px] uppercase tracking-widest text-zinc-600 font-semibold">
          Navigation
        </p>
      )}

      <nav className="flex-1 flex flex-col gap-1 mt-2 px-2 overflow-y-auto overflow-x-hidden">
        {navItems.map((item, idx) => {
          const isActive = activeView === item.id;
          const showSection = !collapsed && item.section && (idx === 0 || navItems[idx - 1].section !== item.section);
          return (
            <div key={item.id}>
              {showSection && (
                <p className="mt-3 mb-1 px-2 text-[9px] uppercase tracking-widest text-zinc-700 font-bold">
                  {item.section}
                </p>
              )}
              <button
                onClick={() => handleNavClick(item.id)}
                title={collapsed ? item.label : undefined}
                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group w-full text-left ${
                  isActive ? "bg-white/8 text-white" : "text-zinc-500 hover:text-white hover:bg-white/5"
                } ${collapsed ? "justify-center" : ""}`}
              >
                <span className={`material-symbols-outlined text-xl shrink-0 ${isActive ? accent.activeText : "text-zinc-600 group-hover:text-white"}`}>
                  {item.icon}
                </span>
                {!collapsed && <span className="whitespace-nowrap flex-1">{item.label}</span>}
                {item.id === "chat" && chatUnread > 0 && (
                  <span className={`shrink-0 min-w-[18px] h-[18px] rounded-full bg-orange-500 text-white text-[9px] font-bold flex items-center justify-center px-1 ${collapsed ? "absolute top-1 right-1" : ""}`}>
                    {chatUnread > 99 ? "99+" : chatUnread}
                  </span>
                )}
                {item.id !== "chat" && badges[item.id] > 0 && (
                  <span className={`shrink-0 min-w-[18px] h-[18px] rounded-full bg-blue-500 text-white text-[9px] font-bold flex items-center justify-center px-1 ${collapsed ? "absolute top-1 right-1" : ""}`}>
                    {badges[item.id] > 99 ? "99+" : badges[item.id]}
                  </span>
                )}
                {isActive && !collapsed && <span className={`ml-auto size-1.5 rounded-full ${accent.dot}`} />}
              </button>
            </div>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-[#252525] px-2 py-3 flex flex-col gap-1">
        <button
          onClick={() => handleNavClick("profile")}
          title={collapsed ? "My Profile" : undefined}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group w-full text-left ${
            activeView === "profile" ? "bg-white/8 text-white" : "text-zinc-500 hover:text-white hover:bg-white/5"
          } ${collapsed ? "justify-center" : ""}`}
        >
          <span className="material-symbols-outlined text-xl shrink-0 text-zinc-600 group-hover:text-white">
            account_circle
          </span>
          {!collapsed && <span className="whitespace-nowrap">My Profile</span>}
        </button>

        <button
          onClick={handleLogout}
          disabled={loggingOut}
          title={collapsed ? "Logout" : undefined}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-500 hover:text-red-400 hover:bg-red-500/5 transition-all group w-full text-left disabled:opacity-50 disabled:cursor-not-allowed ${
            collapsed ? "justify-center" : ""
          }`}
        >
          {loggingOut ? (
            <svg className="animate-spin size-5 shrink-0 text-zinc-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
          ) : (
            <span className="material-symbols-outlined text-xl shrink-0 text-zinc-600 group-hover:text-red-400">logout</span>
          )}
          {!collapsed && <span className="whitespace-nowrap">{loggingOut ? "Logging out..." : "Logout"}</span>}
        </button>
      </div>
    </aside>
  );
}
