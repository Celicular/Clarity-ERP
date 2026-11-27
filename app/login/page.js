"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const OAUTH_ERRORS = {
  google_disabled: "Google Sign-In is disabled by your workspace administrator.",
  google_init_failed: "Could not initialize Google OAuth flow. Verify credentials in Admin Settings.",
  google_state_invalid: "Security validation expired. Please try signing in with Google again.",
  google_unverified: "Your Google account email is not verified.",
  google_no_account: "No active Clarity CRM user matches that Google email address.",
  account_inactive: "Your account has been deactivated. Contact an administrator.",
  session_active: "This account is already logged in on another device. Log out there first.",
  google_failed: "Google Sign-In could not be completed. Verify OAuth configuration.",
};

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const code = new URLSearchParams(window.location.search).get("error");
      if (code && OAUTH_ERRORS[code]) {
        setError(OAUTH_ERRORS[code]);
      }
    }
    fetch("/api/auth/providers")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.googleEnabled) setGoogleEnabled(true);
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Login failed. Please try again.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#080808] text-white">
      <section className="lg:col-span-7 relative min-h-[380px] lg:min-h-screen flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden bg-[#0c0c0e]">
        <img
          src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1800&q=80"
          alt="Clarity CRM workspace"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/65 to-[#080808]/35" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 text-white">
            <span className="size-9 rounded-lg bg-[#161618] border border-[#2a2a2f] flex items-center justify-center text-[#D9F93D]">
              <span className="material-symbols-outlined text-lg">grid_view</span>
            </span>
            <span className="font-display text-lg font-bold tracking-tight">Clarity CRM</span>
          </Link>

          <Link
            href="/"
            className="text-xs text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Back to website
          </Link>
        </div>

        <div className="relative z-10 max-w-2xl my-auto py-12 flex flex-col gap-6">
          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.02]">
            Every department.
            <span className="block text-zinc-400 font-medium">One live operating core.</span>
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-lg">
            Sign in to manage inbound pipelines, project task boards, developer allocation, invoices, payroll, real-time channels, and encrypted webmail.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#222226] text-xs">
            <div>
              <div className="font-bold text-white">Sales</div>
              <div className="text-zinc-500 mt-0.5">Kanban &amp; Quotes</div>
            </div>
            <div>
              <div className="font-bold text-white">Delivery</div>
              <div className="text-zinc-500 mt-0.5">Sprints &amp; Bugs</div>
            </div>
            <div>
              <div className="font-bold text-white">Finance</div>
              <div className="text-zinc-500 mt-0.5">Invoices &amp; Ledger</div>
            </div>
            <div>
              <div className="font-bold text-white">Comms</div>
              <div className="text-zinc-500 mt-0.5">WS Chat &amp; Mail</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#1e1e22] text-xs text-zinc-400">
          <div className="flex items-center gap-2.5">
            <span>In collaboration with</span>
            <img
              src="/showcase/astrax.png"
              alt="Astrax"
              className="h-5 w-auto object-contain"
            />
            <span className="font-display text-white font-bold tracking-tight">Astrax</span>
          </div>
          <span className="text-[11px] font-medium text-zinc-500">HTTP-Only JWT · Single-Session Protected</span>
        </div>
      </section>

      <section className="lg:col-span-5 bg-[#151517] text-zinc-100 border-t lg:border-t-0 lg:border-l border-[#232327] min-h-[60vh] lg:min-h-screen flex flex-col justify-between p-8 sm:p-12 lg:p-16">
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span className="font-semibold uppercase tracking-widest">Workspace Access</span>
          <span className="font-display font-bold text-white tracking-tight">Clarity CRM</span>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-10 flex flex-col gap-7">
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Welcome back
            </h2>
            <p className="text-sm text-zinc-400">
              Enter your workspace credentials to launch your dashboard.
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-950/60 border border-red-800/70 text-red-200 text-xs font-medium">
              <span className="material-symbols-outlined text-base shrink-0 text-red-400">error</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider" htmlFor="email">
                Work Email
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-[18px] pointer-events-none">
                  mail
                </span>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full h-12 pl-10 pr-4 bg-[#0b0b0d] border border-[#2a2a30] rounded-xl text-sm text-white placeholder-zinc-600 outline-none focus:border-[#D9F93D] transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider" htmlFor="password">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowResetHelp((v) => !v)}
                  className="text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-[18px] pointer-events-none">
                  lock
                </span>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full h-12 pl-10 pr-11 bg-[#0b0b0d] border border-[#2a2a30] rounded-xl text-sm text-white placeholder-zinc-600 outline-none focus:border-[#D9F93D] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                  aria-label="Toggle password visibility"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            {showResetHelp && (
              <div className="px-4 py-3 rounded-xl bg-[#0e0e10] border border-[#27272c] text-xs text-zinc-400 leading-relaxed">
                Password resets are issued by your Workspace Admin inside <strong className="text-white">Users → Reset Password</strong>.
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full h-12 rounded-xl bg-[#D9F93D] hover:bg-[#e5ff63] text-[#090909] text-sm font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Signing in..." : (
                <>
                  Sign in to Clarity CRM
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </>
              )}
            </button>

            {googleEnabled && (
              <>
                <div className="flex items-center gap-3 my-1">
                  <div className="h-px flex-1 bg-[#252529]" />
                  <span className="text-[11px] font-medium text-zinc-500">or</span>
                  <div className="h-px flex-1 bg-[#252529]" />
                </div>

                <a
                  href="/api/auth/google"
                  className="w-full h-12 rounded-xl bg-[#0b0b0d] border border-[#2c2c32] hover:border-zinc-500 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2.5"
                >
                  <span className="material-symbols-outlined text-lg text-[#D9F93D]">account_circle</span>
                  Continue with Google
                </a>
              </>
            )}
          </form>
        </div>

        <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-6 border-t border-[#232327]">
          <span>Protected by active DB session verification</span>
          <Link href="/solutions" className="font-semibold text-[#D9F93D] hover:underline">
            Need a workspace?
          </Link>
        </div>
      </section>
    </div>
  );
}
