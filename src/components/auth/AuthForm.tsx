"use client";

/**
 * src/components/auth/AuthForm.tsx
 *
 * Shared authentication form for /login, /signup and /forgot-password.
 * Uses the existing Supabase browser client only (no secret keys here).
 *
 * Behaviour highlights:
 *   - Reads ?next= (same-site only) so post-login redirects land on the
 *     module + mode the user originally chose (/academic/real, /career/demo…).
 *   - Reads ?error= so the email-confirmation callback route can explain
 *     exactly why a confirmation link failed.
 *   - Distinguishes network failures from real Supabase API errors and, for
 *     unconfirmed accounts, offers a "resend confirmation" action.
 *   - On signup, only completes immediately when email confirmation is
 *     disabled; otherwise it explains that a confirmation email was sent.
 */

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { AuthError } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/client";
import { authConfigIssue, describeAuthError } from "@/lib/authMessages";
import {
  clearIntendedPath,
  describeDestination,
  resolveReturnPath,
  SAFE_DEFAULT_PATH,
} from "@/lib/navigation";
import Logo from "@/components/ui/Logo";

export type AuthView = "signin" | "signup" | "forgot";

const TITLES: Record<AuthView, string> = {
  signin: "Welcome back",
  signup: "Create your account",
  forgot: "Reset your password",
};

const SUBS: Record<AuthView, string> = {
  signin: "Sign in to reach your real Academic and Career records.",
  signup: "One account for both Academic and Career intelligence.",
  forgot: "We'll email you a secure link to choose a new password.",
};

interface Msg {
  ok: boolean;
  text: string;
  canResend?: boolean;
}

function asAuthError(e: unknown): AuthError {
  return (e instanceof Error ? e : new Error(String(e))) as AuthError;
}

const BRAND_POINTS = [
  "Track SGPA & CGPA with what-if scenarios",
  "Score your resume with actionable fixes",
  "One secure account, two focused modules",
];

export default function AuthForm({ view }: { view: AuthView }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Read ?next= (open-redirect safe) or fall back to persisted intended module
  // so post-login redirects land on the module + mode originally chosen.
  const next = useMemo(() => {
    return resolveReturnPath(searchParams.get("next"));
  }, [searchParams]);

  const destInfo = useMemo(() => describeDestination(next), [next]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPw, setShowPw] = useState(false);
  // Surface any ?error= handed back by the /auth/callback route.
  const [msg, setMsg] = useState<Msg | null>(() => {
    const err = searchParams.get("error");
    return err ? { ok: false, text: err } : null;
  });
  const [busy, setBusy] = useState(false);

  // Already signed in? Skip the form (sign-in / sign-up only).
  useEffect(() => {
    if (view === "forgot") return;
    let active = true;
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data }) => {
        if (active && data.user) router.replace(next);
      });
    } catch {
      /* missing config — the handler will surface a clear message */
    }
    return () => {
      active = false;
    };
  }, [router, next, view]);

  const configured = authConfigIssue() === null;

  function emailRedirectTarget(): string {
    const origin = window.location.origin;
    const q = next !== SAFE_DEFAULT_PATH ? `?next=${encodeURIComponent(next)}` : "";
    return `${origin}/auth/callback${q}`;
  }

  function go(to: AuthView) {
    const q = next !== SAFE_DEFAULT_PATH ? `?next=${encodeURIComponent(next)}` : "";
    const path = to === "signin" ? "/login" : to === "signup" ? "/signup" : "/forgot-password";
    router.push(`${path}${q}`);
    setMsg(null);
  }

  async function handleSignIn() {
    setMsg(null);
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        const text = describeAuthError(error, "signin");
        const code = (error as AuthError & { code?: string }).code;
        const unconfirmed =
          code === "email_not_confirmed" || /not confirmed/i.test(error.message);
        setMsg({ ok: false, text, canResend: unconfirmed });
        return;
      }
      router.replace(next);
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: describeAuthError(asAuthError(e), "signin") });
    } finally {
      setBusy(false);
    }
  }

  async function handleSignUp() {
    setMsg(null);
    if (password.length < 8) {
      setMsg({ ok: false, text: "Please choose a password with at least 8 characters." });
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { display_name: name.trim() || email.trim() },
          emailRedirectTo: emailRedirectTarget(),
        },
      });
      if (error) {
        setMsg({ ok: false, text: describeAuthError(error, "signup") });
        return;
      }
      // A session is only returned when email confirmation is disabled.
      if (data.session) {
        router.replace(next);
        router.refresh();
        return;
      }
      setMsg({
        ok: true,
        text: `Account created. We've emailed a confirmation link to ${email.trim()} — open it to activate your account, then sign in.`,
      });
    } catch (e) {
      setMsg({ ok: false, text: describeAuthError(asAuthError(e), "signup") });
    } finally {
      setBusy(false);
    }
  }

  async function handleForgot() {
    setMsg(null);
    setBusy(true);
    try {
      const supabase = createClient();
      const resetNext =
        next !== SAFE_DEFAULT_PATH
          ? `/reset-password?next=${encodeURIComponent(next)}`
          : "/reset-password";
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(resetNext)}`,
      });
      if (error) {
        setMsg({ ok: false, text: describeAuthError(error, "forgot") });
        return;
      }
      setMsg({
        ok: true,
        text: `If an account exists for ${email.trim()}, a password reset link is on its way. Check your inbox and spam folder.`,
      });
    } catch (e) {
      setMsg({ ok: false, text: describeAuthError(asAuthError(e), "forgot") });
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setMsg(null);
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: emailRedirectTarget() },
      });
      if (error) {
        setMsg({ ok: false, text: describeAuthError(error, "signup") });
        return;
      }
      setMsg({ ok: true, text: "Confirmation email sent. Check your inbox and spam folder." });
    } catch (e) {
      setMsg({ ok: false, text: describeAuthError(asAuthError(e), "signup") });
    } finally {
      setBusy(false);
    }
  }

  const primary = view === "signin" ? handleSignIn : view === "signup" ? handleSignUp : handleForgot;
  const canSubmit =
    !busy && !!email && (view === "forgot" || password.length > 0);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (canSubmit) primary();
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        {/* ── Brand panel ── */}
        <aside className="auth-brand">
          <div className="auth-orb" style={{ width: 150, height: 150, top: -30, right: -20, background: "rgba(167,139,250,.6)" }} />
          <div className="auth-orb" style={{ width: 110, height: 110, bottom: 20, left: -30, background: "rgba(110,231,183,.45)", animationDelay: "-3s" }} />

          <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center",
              background: "rgba(255,255,255,.16)", border: "1px solid rgba(255,255,255,.3)",
              boxShadow: "0 1px 0 rgba(255,255,255,.35) inset", transform: "rotate(-6deg)",
            }}>
              <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
            <span style={{ fontFamily: "var(--font-display),sans-serif", fontWeight: 800, fontSize: 21, letterSpacing: "-.03em", color: "#fff" }}>
              GradePath
            </span>
          </div>

          <div className="auth-brand-body" style={{ position: "relative", zIndex: 1, marginTop: "auto" }}>
            <h2 style={{ fontFamily: "var(--font-display),sans-serif", fontSize: 30, fontWeight: 800, lineHeight: 1.15, color: "#fff", letterSpacing: "-.03em" }}>
              Your academics and career, finally in sync.
            </h2>
            <p style={{ color: "rgba(255,255,255,.82)", fontSize: 14.5, lineHeight: 1.65, margin: "14px 0 26px", maxWidth: "34ch" }}>
              Plan your grades, then build a resume that gets you noticed — all from one place.
            </p>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 14 }}>
              {BRAND_POINTS.map((p) => (
                <li key={p} style={{ display: "flex", gap: 12, alignItems: "center", color: "rgba(255,255,255,.94)", fontSize: 14 }}>
                  <span style={{
                    width: 22, height: 22, borderRadius: "50%", flexShrink: 0,
                    background: "rgba(255,255,255,.18)", border: "1px solid rgba(255,255,255,.32)",
                    display: "grid", placeItems: "center",
                  }}>
                    <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* ── Form panel ── */}
        <section className="auth-panel">
          <div style={{ marginBottom: 24 }}>
            {destInfo.module && (
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "4px 12px", borderRadius: 99, marginBottom: 10,
                fontSize: 11, fontWeight: 700,
                background: destInfo.module === "career" ? "rgba(13,148,136,.12)" : "rgba(79,70,229,.12)",
                color: destInfo.module === "career" ? "var(--career-1)" : "var(--acad-1)",
                border: `1px solid ${destInfo.module === "career" ? "rgba(13,148,136,.25)" : "rgba(79,70,229,.25)"}`,
              }}>
                <span>{destInfo.module === "career" ? "💼" : "🎓"}</span>
                {destInfo.label}
              </div>
            )}
            <h1 style={{ fontFamily: "var(--font-display),sans-serif", fontWeight: 800, fontSize: 26, color: "var(--ink)", letterSpacing: "-.03em" }}>
              {TITLES[view]}
            </h1>
            <p style={{ fontSize: 14, color: "var(--mute)", marginTop: 8, lineHeight: 1.6 }}>{SUBS[view]}</p>
          </div>

          {!configured && (
            <div style={{
              padding: "12px 14px", borderRadius: 14, fontSize: 13, fontWeight: 600, marginBottom: 16,
              background: "#fde8e8", color: "#b03a2e", border: "1px solid rgba(229,62,62,.25)",
            }}>
              Authentication is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
            </div>
          )}

          <form onSubmit={onSubmit} style={{ display: "grid", gap: 16 }}>
            {view === "signup" && (
              <div>
                <label htmlFor="auth-name" style={labelStyle}>Full name</label>
                <input
                  id="auth-name"
                  className="field"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  disabled={busy}
                  autoComplete="name"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" style={labelStyle}>Email address</label>
              <input
                id="auth-email"
                className="field"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={busy}
                autoComplete="email"
                required
              />
            </div>

            {view !== "forgot" && (
              <div>
                <label htmlFor="auth-password" style={labelStyle}>Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    id="auth-password"
                    className="field"
                    type={showPw ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={view === "signup" ? "At least 8 characters" : "••••••••"}
                    disabled={busy}
                    autoComplete={view === "signup" ? "new-password" : "current-password"}
                    style={{ paddingRight: 60 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    style={{
                      position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
                      background: "none", border: 0, cursor: "pointer", color: "var(--mute)",
                      fontSize: 12, fontWeight: 700, padding: "4px 8px", borderRadius: 8,
                    }}
                  >
                    {showPw ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            )}

            {msg && (
              <div
                role="status"
                style={{
                  padding: "12px 14px", borderRadius: 14, fontSize: 13, fontWeight: 600, lineHeight: 1.55,
                  background: msg.ok ? "rgba(127,175,150,.16)" : "rgba(229,62,62,.1)",
                  color: msg.ok ? "#3d7a5b" : "#b03a2e",
                  border: `1px solid ${msg.ok ? "rgba(127,175,150,.35)" : "rgba(229,62,62,.25)"}`,
                }}
              >
                {msg.text}
                {msg.canResend && (
                  <button
                    type="button"
                    onClick={handleResend}
                    className="link-btn"
                    disabled={busy}
                    style={{ display: "block", marginTop: 8, color: "#b03a2e", textDecoration: "underline" }}
                  >
                    Resend confirmation email
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              className="btn"
              disabled={!canSubmit}
              style={{ width: "100%", justifyContent: "center", padding: "14px 0", fontSize: 15, opacity: canSubmit ? 1 : 0.6, cursor: canSubmit ? "pointer" : "not-allowed" }}
            >
              {busy
                ? "Please wait…"
                : view === "signin"
                ? "Sign in"
                : view === "signup"
                ? "Create account"
                : "Send reset link"}
            </button>
          </form>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 20, fontSize: 13, gap: 12, flexWrap: "wrap" }}>
            {view === "signin" && (
              <>
                <button onClick={() => go("forgot")} className="link-btn">Forgot password?</button>
                <button onClick={() => go("signup")} className="link-btn">Create account →</button>
              </>
            )}
            {view !== "signin" && (
              <button onClick={() => go("signin")} className="link-btn">← Back to sign in</button>
            )}
          </div>

          <div style={{ marginTop: 26, paddingTop: 20, borderTop: "1px solid rgba(230,224,245,.7)", textAlign: "center" }}>
            <button
              onClick={() => {
                clearIntendedPath();
                router.push(destInfo.demoHref);
              }}
              style={{ background: "none", border: 0, color: "var(--mute)", cursor: "pointer", fontSize: 13, fontWeight: 600 }}
            >
              {destInfo.module ? `Continue in ${destInfo.module === "career" ? "Career" : "Academic"} Demo Mode instead →` : "Continue in Demo Mode instead →"}
            </button>
          </div>

          <div style={{ marginTop: 18, display: "flex", justifyContent: "center" }}>
            <button onClick={() => router.push("/")} style={{ background: "none", border: 0, cursor: "pointer", padding: 0 }}>
              <Logo />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  color: "var(--mute)",
  display: "block",
  marginBottom: 7,
  textTransform: "uppercase",
  letterSpacing: ".05em",
};
