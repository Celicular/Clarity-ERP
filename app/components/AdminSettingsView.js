"use client";

import { useState, useEffect } from "react";

const SMTP_KEYS = [
  "MAIL_SMTP_HOST",
  "MAIL_SMTP_PORT",
  "MAIL_SMTP_SECURE",
  "MAIL_FROM_NAME",
  "MAIL_FROM_EMAIL",
  "MAIL_SMTP_USER",
  "MAIL_SMTP_PASS",
];

const IMAP_KEYS = [
  "MAIL_IMAP_HOST",
  "MAIL_IMAP_PORT",
  "MAIL_IMAP_SECURE",
];

const GOOGLE_KEYS = [
  "GOOGLE_LOGIN_ENABLED",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REFRESH_TOKEN",
  "GOOGLE_REDIRECT_URI",
];

function SourceLabel({ source }) {
  const styles =
    source === "database"
      ? "bg-orange-500/15 text-orange-300 border-orange-500/30"
      : source === "env"
        ? "bg-blue-500/15 text-blue-300 border-blue-500/30"
        : "bg-zinc-800 text-zinc-500 border-zinc-700";

  const label =
    source === "database" ? "Admin Override" : source === "env" ? ".env Fallback" : "Not Set";

  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${styles}`}>
      {label}
    </span>
  );
}

export default function AdminSettingsView({ user }) {
  const [summary, setSummary] = useState({});
  const [form, setForm] = useState({
    MAIL_SMTP_HOST: "",
    MAIL_SMTP_PORT: "465",
    MAIL_SMTP_SECURE: "true",
    MAIL_FROM_NAME: "Clarity CRM",
    MAIL_FROM_EMAIL: "",
    MAIL_SMTP_USER: "",
    MAIL_SMTP_PASS: "",
    MAIL_IMAP_HOST: "",
    MAIL_IMAP_PORT: "993",
    MAIL_IMAP_SECURE: "true",
    GOOGLE_LOGIN_ENABLED: "false",
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
    GOOGLE_REFRESH_TOKEN: "",
    GOOGLE_REDIRECT_URI: "",
  });

  const [showSecrets, setShowSecrets] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingTarget, setTestingTarget] = useState("");
  const [banner, setBanner] = useState(null);
  const [callbackOrigin, setCallbackOrigin] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setCallbackOrigin(window.location.origin);
    }
    loadSettings();
  }, []);

  function hydrateForm(settingsMap) {
    setSummary(settingsMap || {});
    setForm((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        const entry = settingsMap?.[key];
        if (!entry) continue;
        next[key] = entry.isSecret ? "" : entry.value ?? "";
      }
      return next;
    });
  }

  async function loadSettings() {
    setLoading(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load settings");
      hydrateForm(data.settings);
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  function updateField(key, val) {
    setForm((prev) => ({ ...prev, [key]: val }));
  }

  async function handleSaveGroup(keys, groupLabel) {
    setSaving(true);
    setBanner(null);
    try {
      const updates = {};
      for (const k of keys) {
        updates[k] = form[k];
      }

      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");

      hydrateForm(data.settings);
      setBanner({ type: "success", text: `${groupLabel} saved cleanly and applied at runtime.` });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleResetKeys(keys, label) {
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetKeys: keys }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset overrides");

      hydrateForm(data.settings);
      setBanner({ type: "success", text: `${label} reverted to environment defaults.` });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleTest(target) {
    setTestingTarget(target);
    setBanner(null);
    try {
      const overrides = {};
      const keysToSend = target === "smtp" ? SMTP_KEYS : target === "imap" ? IMAP_KEYS : GOOGLE_KEYS;
      for (const k of keysToSend) {
        if (form[k] !== "") overrides[k] = form[k];
      }

      const res = await fetch("/api/admin/settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, overrides }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Connection verification failed");
      setBanner({ type: "success", text: data.message });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setTestingTarget("");
    }
  }

  if (user?.role !== "ADMIN") {
    return (
      <div className="p-8 rounded-2xl bg-[#181818] border border-[#262626] text-zinc-400 text-sm">
        Administrator role is required to view or modify system integration settings.
      </div>
    );
  }

  const inputCls =
    "w-full h-10 px-3.5 rounded-lg bg-[#111111] border border-[#2a2a2a] text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500 transition-colors";

  function renderSecretInput(key, label, placeholder) {
    const meta = summary[key];
    const revealed = Boolean(showSecrets[key]);
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-zinc-300">{label}</label>
          <div className="flex items-center gap-2">
            <SourceLabel source={meta?.source || "unset"} />
            {meta?.source === "database" && (
              <button
                type="button"
                onClick={() => handleResetKeys([key], label)}
                className="text-[11px] text-zinc-500 hover:text-white cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div className="relative">
          <input
            type={revealed ? "text" : "password"}
            value={form[key]}
            onChange={(e) => updateField(key, e.target.value)}
            placeholder={
              meta?.hasValue
                ? `Configured (${meta.maskedValue}) — leave blank to keep`
                : placeholder
            }
            className={`${inputCls} pr-10`}
          />
          <button
            type="button"
            onClick={() => setShowSecrets((p) => ({ ...p, [key]: !p[key] }))}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
            aria-label={`Toggle ${label}`}
          >
            <span className="material-symbols-outlined text-[18px]">
              {revealed ? "visibility_off" : "visibility"}
            </span>
          </button>
        </div>
      </div>
    );
  }

  function renderTextInput(key, label, placeholder, type = "text") {
    const meta = summary[key];
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-zinc-300">{label}</label>
          <SourceLabel source={meta?.source || "unset"} />
        </div>
        <input
          type={type}
          value={form[key]}
          onChange={(e) => updateField(key, e.target.value)}
          placeholder={placeholder}
          className={inputCls}
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">System Settings</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Configure outbound SMTP, incoming IMAP servers, and Google OAuth credentials at runtime. Secrets are AES-256-GCM encrypted in PostgreSQL.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSettings}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1d1d1d] border border-[#2c2c2c] hover:border-zinc-500 text-xs font-medium text-white transition-colors self-start cursor-pointer"
        >
          <span className={`material-symbols-outlined text-base ${loading ? "animate-spin" : ""}`}>
            refresh
          </span>
          Reload
        </button>
      </div>

      {banner && (
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs font-medium ${
            banner.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          }`}
        >
          <span className="material-symbols-outlined text-base shrink-0">
            {banner.type === "success" ? "check_circle" : "error"}
          </span>
          <span>{banner.text}</span>
        </div>
      )}

      <div className="rounded-2xl bg-[#181818] border border-[#262626] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#252525]">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400">
              <span className="material-symbols-outlined text-lg">outgoing_mail</span>
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">SMTP &amp; Mail Server Settings</h2>
              <p className="text-xs text-zinc-400">
                Used immediately by Webmail outbound sending and SMTP connection diagnostics.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleTest("smtp")}
              disabled={testingTarget === "smtp" || loading}
              className="px-3.5 py-2 rounded-lg bg-[#202020] border border-[#2f2f2f] hover:border-zinc-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {testingTarget === "smtp" ? "Testing..." : "Test SMTP"}
            </button>
            <button
              type="button"
              onClick={() => handleResetKeys([...SMTP_KEYS, ...IMAP_KEYS], "Mail settings")}
              disabled={saving || loading}
              className="px-3.5 py-2 rounded-lg bg-transparent border border-[#2c2c2c] hover:border-zinc-600 text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Revert to .env
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {renderTextInput("MAIL_SMTP_HOST", "SMTP Host", "smtp.example.com")}
          {renderTextInput("MAIL_SMTP_PORT", "SMTP Port", "465", "number")}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-300">SMTP TLS / SSL</label>
              <SourceLabel source={summary.MAIL_SMTP_SECURE?.source || "unset"} />
            </div>
            <select
              value={form.MAIL_SMTP_SECURE}
              onChange={(e) => updateField("MAIL_SMTP_SECURE", e.target.value)}
              className={inputCls}
            >
              <option value="true">Enabled (Implicit TLS / Port 465)</option>
              <option value="false">STARTTLS / Plain (Port 587)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderTextInput("MAIL_FROM_NAME", "Default Sender Name", "Clarity CRM")}
          {renderTextInput("MAIL_FROM_EMAIL", "System From Address (optional)", "noreply@company.com")}
          {renderTextInput("MAIL_SMTP_USER", "System SMTP Username (optional)", "noreply@company.com")}
          {renderSecretInput("MAIL_SMTP_PASS", "System SMTP Password (optional)", "App password or SMTP secret")}
        </div>

        <div className="pt-4 border-t border-[#242424]">
          <div className="text-xs font-semibold text-zinc-300 mb-3">Incoming IMAP Configuration</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {renderTextInput("MAIL_IMAP_HOST", "IMAP Host", "imap.example.com")}
            {renderTextInput("MAIL_IMAP_PORT", "IMAP Port", "993", "number")}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300">IMAP TLS</label>
                <SourceLabel source={summary.MAIL_IMAP_SECURE?.source || "unset"} />
              </div>
              <select
                value={form.MAIL_IMAP_SECURE}
                onChange={(e) => updateField("MAIL_IMAP_SECURE", e.target.value)}
                className={inputCls}
              >
                <option value="true">Enabled (Port 993)</option>
                <option value="false">Disabled / STARTTLS (Port 143)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => handleSaveGroup([...SMTP_KEYS, ...IMAP_KEYS], "SMTP & Mail settings")}
            disabled={saving || loading}
            className="px-5 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Mail Settings"}
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-[#181818] border border-[#262626] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#252525]">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <span className="material-symbols-outlined text-lg">passkey</span>
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Google Login &amp; Workspace OAuth Credentials</h2>
              <p className="text-xs text-zinc-400">
                Powers Sign in with Google on /login and Google Meet link generation in Meetings.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleTest("google")}
              disabled={testingTarget === "google" || loading}
              className="px-3.5 py-2 rounded-lg bg-[#202020] border border-[#2f2f2f] hover:border-zinc-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {testingTarget === "google" ? "Verifying..." : "Test Google OAuth"}
            </button>
            <button
              type="button"
              onClick={() => handleResetKeys(GOOGLE_KEYS, "Google OAuth settings")}
              disabled={saving || loading}
              className="px-3.5 py-2 rounded-lg bg-transparent border border-[#2c2c2c] hover:border-zinc-600 text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Revert to .env
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between p-4 rounded-xl bg-[#121212] border border-[#252525]">
          <div>
            <div className="text-sm font-medium text-white">Enable Google Sign-In on Login Page</div>
            <div className="text-xs text-zinc-400 mt-0.5">
              Allows existing Active users in Clarity CRM to sign in with a verified matching Google email.
            </div>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.GOOGLE_LOGIN_ENABLED === "true"}
              onChange={(e) => updateField("GOOGLE_LOGIN_ENABLED", e.target.checked ? "true" : "false")}
              className="size-4 accent-orange-500"
            />
            <span className="text-xs font-semibold text-zinc-300">
              {form.GOOGLE_LOGIN_ENABLED === "true" ? "Enabled" : "Disabled"}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderTextInput("GOOGLE_CLIENT_ID", "Google Client ID", "xxxx.apps.googleusercontent.com")}
          {renderSecretInput("GOOGLE_CLIENT_SECRET", "Google Client Secret", "GOCSPX-...")}
          {renderSecretInput("GOOGLE_REFRESH_TOKEN", "Google Calendar / Meet Refresh Token", "1//04...")}
          {renderTextInput(
            "GOOGLE_REDIRECT_URI",
            "OAuth Redirect URI (optional)",
            callbackOrigin ? `${callbackOrigin}/api/auth/google/callback` : "https://yourdomain.com/api/auth/google/callback"
          )}
        </div>

        {callbackOrigin && (
          <div className="rounded-xl bg-[#121212] border border-[#242424] px-4 py-3 text-xs text-zinc-400">
            Authorized Google Sign-In callback URL for this host:{" "}
            <span className="text-zinc-200 font-semibold select-all">
              {callbackOrigin}/api/auth/google/callback
            </span>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => handleSaveGroup(GOOGLE_KEYS, "Google OAuth credentials")}
            disabled={saving || loading}
            className="px-5 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Google Credentials"}
          </button>
        </div>
      </div>
    </div>
  );
}
