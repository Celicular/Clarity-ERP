"use client";

import { useState, useEffect, useCallback } from "react";
import Sidebar from "../components/Sidebar";
import { WebSocketProvider, useWebSocket } from "../components/WebSocketProvider";
import OnboardingModal from "../components/OnboardingModal";
import DashboardHome from "../components/DashboardHome";
import TimeTracker from "../components/TimeTracker";
import ProfileView from "../components/ProfileView";
import UsersView from "../components/UsersView";
import LeavesView from "../components/LeavesView";
import MeetingsView from "../components/MeetingsView";
import PayslipsView from "../components/PayslipsView";
import NotesView from "../components/NotesView";
import LeadsView from "../components/LeadsView";
import ClientsView from "../components/ClientsView";
import SalesDashboardView from "../components/SalesDashboardView";
import ProjectsView from "../components/ProjectsView";
import DeveloperProfileView from "../components/DeveloperProfileView";
import BugReportView from "../components/BugReportView";
import ChatView from "../components/ChatView";
import AuditLogsView from "../components/AuditLogsView";
import AdminSettingsView from "../components/AdminSettingsView";
import PasswordReentryModal from "../components/PasswordReentryModal";
import TicketsView from "../components/TicketsView";
import WebmailView from "../components/WebmailView";

const VIEW_COMPONENTS = {
  dashboard: DashboardHome,
  "sales-dash": SalesDashboardView,
  "time-tracker": TimeTracker,
  profile: ProfileView,
  users: UsersView,
  leaves: LeavesView,
  meetings: MeetingsView,
  payslips: PayslipsView,
  notes: NotesView,
  leads: LeadsView,
  clients: ClientsView,
  projects: ProjectsView,
  "dev-profile": DeveloperProfileView,
  "bug-reports": BugReportView,
  chat: ChatView,
  "audit-logs": AuditLogsView,
  settings: AdminSettingsView,
  tickets: TicketsView,
  webmail: WebmailView,
};

const NAV_ITEMS = {
  ADMIN: [
    { id: "dashboard", label: "Dashboard", icon: "dashboard" },
    { id: "users", label: "Users", icon: "manage_accounts" },
    { id: "sales-dash", label: "Sales Dashboard", icon: "bar_chart", section: "Sales" },
    { id: "leads", label: "Leads", icon: "leaderboard" },
    { id: "clients", label: "Clients", icon: "business" },
    { id: "projects", label: "Projects", icon: "rocket_launch", section: "Development" },
    { id: "bug-reports", label: "Bug Reports", icon: "bug_report" },
    { id: "leaves", label: "Leaves", icon: "event_busy", section: "HR" },
    { id: "meetings", label: "Meetings", icon: "groups" },
    { id: "payslips", label: "Payroll", icon: "payments" },
    { id: "notes", label: "Notes", icon: "sticky_note_2" },
    { id: "audit-logs", label: "Audit Logs", icon: "shield", section: "Admin Tools" },
    { id: "tickets", label: "Tickets", icon: "confirmation_number", section: "Admin Tools" },
    { id: "settings", label: "Settings", icon: "settings", section: "Admin Tools" },
    { id: "chat", label: "Chats", icon: "forum", section: "Personal" },
    { id: "webmail", label: "Webmail", icon: "mail", section: "Personal" },
  ],
  EMPLOYEE: [
    { id: "dashboard", label: "My Workspace", icon: "dashboard" },
    { id: "time-tracker", label: "Time Tracker", icon: "schedule" },
    { id: "sales-dash", label: "Sales Dashboard", icon: "bar_chart", section: "Sales" },
    { id: "leads", label: "Leads", icon: "leaderboard" },
    { id: "clients", label: "Clients", icon: "business" },
    { id: "projects", label: "Projects", icon: "rocket_launch", section: "Development" },
    { id: "dev-profile", label: "Dev Profile", icon: "engineering" },
    { id: "leaves", label: "My Leaves", icon: "event_busy", section: "HR" },
    { id: "meetings", label: "Meetings", icon: "groups" },
    { id: "payslips", label: "Payslips", icon: "payments" },
    { id: "notes", label: "Notes", icon: "sticky_note_2" },
    { id: "bug-reports", label: "Bug Reports", icon: "bug_report" },
    { id: "tickets", label: "Support Tickets", icon: "confirmation_number" },
    { id: "chat", label: "Chats", icon: "forum", section: "Personal" },
    { id: "webmail", label: "Webmail", icon: "mail", section: "Personal" },
  ],
};

function dept(u) {
  return u.sub_role_dept || "";
}
function isDevRole(u) {
  return dept(u) === "Development";
}
function isFinanceRole(u) {
  return dept(u) === "Finance";
}
function isSalesRole(u) {
  return dept(u) === "Sales";
}

const ALL_VIEWS_POOL = [
  ...NAV_ITEMS.ADMIN,
  { id: "time-tracker", label: "Time Tracker", icon: "schedule" },
  { id: "dev-profile", label: "Dev Profile", icon: "engineering" },
];

function getNavItems(user, capabilities) {
  if (capabilities?.visibleViews) {
    const allowedSet = new Set(capabilities.visibleViews);
    const orderedIds = [];
    const seen = new Set();
    const preferredOrder = user.role === "ADMIN" ? NAV_ITEMS.ADMIN : [...NAV_ITEMS.EMPLOYEE, ...NAV_ITEMS.ADMIN];
    const result = [];
    for (const item of preferredOrder) {
      if (seen.has(item.id)) continue;
      if (allowedSet.has(item.id)) {
        seen.add(item.id);
        orderedIds.push(item.id);
        result.push(item);
      }
    }
    for (const item of ALL_VIEWS_POOL) {
      if (!seen.has(item.id) && allowedSet.has(item.id)) {
        seen.add(item.id);
        result.push(item);
      }
    }
    return result;
  }

  const base = NAV_ITEMS[user.role] ?? NAV_ITEMS.EMPLOYEE;
  if (user.role === "ADMIN") return base;

  const personalCore = [
    { id: "dashboard", label: "My Workspace", icon: "dashboard" },
    { id: "time-tracker", label: "Time Tracker", icon: "schedule" },
  ];

  const shared = [
    { id: "leaves", label: "My Leaves", icon: "event_busy", section: "Personal" },
    { id: "meetings", label: "Meetings", icon: "groups" },
    { id: "notes", label: "Notes", icon: "sticky_note_2" },
    { id: "bug-reports", label: "Bug Reports", icon: "bug_report" },
    { id: "tickets", label: "Support Tickets", icon: "confirmation_number", section: "Support" },
    { id: "chat", label: "Chats", icon: "forum" },
    { id: "webmail", label: "Webmail", icon: "mail", section: "Personal" },
  ];

  if (isDevRole(user)) {
    return [
      ...personalCore,
      { id: "projects", label: "Projects", icon: "rocket_launch", section: "Work" },
      { id: "dev-profile", label: "Dev Profile", icon: "engineering" },
      { id: "payslips", label: "Payslips", icon: "payments", section: "Personal" },
      ...shared,
    ];
  }
  if (isFinanceRole(user)) {
    return [
      ...personalCore,
      { id: "projects", label: "Projects", icon: "rocket_launch", section: "Work" },
      { id: "payslips", label: "Payroll", icon: "payments", section: "Finance" },
      { id: "clients", label: "Clients", icon: "business" },
      ...shared,
    ];
  }
  if (isSalesRole(user)) {
    return [
      ...personalCore,
      { id: "sales-dash", label: "Sales Dashboard", icon: "bar_chart", section: "Sales" },
      { id: "leads", label: "Leads", icon: "leaderboard" },
      { id: "clients", label: "Clients", icon: "business" },
      { id: "payslips", label: "Payslips", icon: "payments", section: "Personal" },
      ...shared,
    ];
  }
  return base;
}

function DashboardShellInner({ user }) {
  const [activeView, setActiveView] = useState("dashboard");
  const isEmployee = user.role === "EMPLOYEE";
  const needsOnboarding = isEmployee && user.first_login === true;
  const [showOnboarding, setShowOnboarding] = useState(needsOnboarding);
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [pendingView, setPendingView] = useState(null);
  const [capabilities, setCapabilities] = useState(null);
  const [preferences, setPreferences] = useState({
    accent_color: "orange",
    compact_mode: false,
    daily_focus: "",
    pinned_views: [],
  });

  const wsCtx = useWebSocket();
  const lastEvent = wsCtx?.lastEvent;

  const refreshCapabilities = useCallback(() => {
    fetch("/api/auth/capabilities")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success) setCapabilities(d);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/preferences")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.preferences) setPreferences(d.preferences);
      })
      .catch(() => {});
    refreshCapabilities();
  }, [refreshCapabilities]);

  useEffect(() => {
    if (lastEvent?.type === "erp_sync" && lastEvent?.module === "permissions") {
      refreshCapabilities();
    }
  }, [lastEvent, refreshCapabilities]);

  const navItems = getNavItems(user, capabilities);
  const ActiveView = VIEW_COMPONENTS[activeView] || DashboardHome;

  function can(permissionKey) {
    if (!capabilities?.permissions) return user.role === "ADMIN";
    return Boolean(capabilities.permissions[permissionKey]?.allowed);
  }

  function handleOnboardingComplete() {
    setShowOnboarding(false);
    window.location.reload();
  }

  function handleViewChange(newView) {
    if (capabilities?.visibleViews && !capabilities.visibleViews.includes(newView)) {
      return;
    }
    if (newView === "settings" && !can("settings:read")) return;
    if (newView === "audit-logs") {
      setPendingView(newView);
      setShowPwdModal(true);
    } else {
      setActiveView(newView);
    }
  }

  function handlePwdSuccess() {
    setShowPwdModal(false);
    if (pendingView) {
      setActiveView(pendingView);
      setPendingView(null);
    }
  }

  function handlePwdCancel() {
    setShowPwdModal(false);
    setPendingView(null);
  }

  return (
    <div className="flex h-screen bg-[#080808] overflow-hidden">
      {showOnboarding && <OnboardingModal onComplete={handleOnboardingComplete} />}

      <PasswordReentryModal
        isOpen={showPwdModal}
        onClose={handlePwdCancel}
        onSuccess={handlePwdSuccess}
      />

      <Sidebar
        user={user}
        navItems={navItems}
        activeView={activeView}
        onViewChange={handleViewChange}
        preferences={preferences}
      />

      <main className="flex-1 flex flex-col overflow-auto">
        <div className={`flex-1 ${preferences.compact_mode ? "p-5" : "p-8"}`}>
          <ActiveView
            user={user}
            onViewChange={handleViewChange}
            navItems={navItems}
            preferences={preferences}
            onPreferencesChange={setPreferences}
            capabilities={capabilities}
            can={can}
          />
        </div>
      </main>
    </div>
  );
}

export default function DashboardShell({ user }) {
  return (
    <WebSocketProvider>
      <DashboardShellInner user={user} />
    </WebSocketProvider>
  );
}
