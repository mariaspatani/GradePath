"use client";

/**
 * src/components/app/auth/LoginCard.tsx
 *
 * Minimal sign-in / sign-up card shown when mode === "real" and user === null.
 * Uses Supabase email+password auth. No external UI library.
 * Styling follows the existing GradePath design system (pearl/violet/raise/inset).
 */

import { useState, useTransition } from "react";
import { createClient } from "@/utils/supabase/client";
import { useAppMode } from "@/lib/context/AppModeContext";
import Card from "@/components/ui/Card";

type AuthView = "signin" | "signup" | "forgot";

export default function LoginCard() {
  const { setMode } = useAppMode();
  const [view, setView]       = useState<AuthView>("signin");
  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [name, setName]       = useState("");
  const [msg, setMsg]         = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, start]    = useTransition();

  const inp: React.CSSProperties = {
    width: "100%", padding: "10px 14px", borderRadius: 14,
    border: "1.5px solid var(--lav)", background: "#fff",
    fontSize: 14, color: "var(--ink)", boxShadow: "var(--inset)",
    outline: "none", boxSizing: "border-box",
  };

  function handleSignIn() {
    setMsg(null);
    start(async () => {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMsg({ ok: false, text: error.message });
      }
      // On success, onAuthStateChange in AppModeContext fires → user is set → LoginCard unmounts
    });
  }

  function handleSignUp() {
    setMsg(null);
    start(async () => {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: name || email } },
      });
      if (error) {
        setMsg({ ok: false, text: error.message });
      } else {
        setMsg({ ok: true, text: "Account created! Check your email to confirm, then sign in." });
        setView("signin");
      }
    });
  }

  function handleForgot() {
    setMsg(null);
    start(async () => {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) {
        setMsg({ ok: false, text: error.message });
      } else {
        setMsg({ ok: true, text: "Password reset email sent. Check your inbox." });
      }
    });
  }

  return (
    <div style={{
      minHeight: "60vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "40px 20px",
    }}>
      <div style={{ width: "100%", maxWidth: 420 }}>
        {/* Logo area */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 16,
            background: "linear-gradient(135deg,var(--peri),var(--rose))",
            boxShadow: "var(--raise)", margin: "0 auto 14px",
            transform: "rotate(-8deg)",
          }} />
          <h2 style={{ fontFamily: "var(--font-manrope),sans-serif", fontWeight: 800, fontSize: 22, color: "var(--ink)", margin: 0 }}>
            {view === "signin" ? "Sign in to GradePath" : view === "signup" ? "Create your account" : "Reset password"}
          </h2>
          <p style={{ fontSize: 13, color: "var(--mute)", marginTop: 6 }}>
            {view === "signin" ? "Access your real academic records." : view === "signup" ? "Start tracking your academic journey." : "We'll send a reset link to your email."}
          </p>
        </div>

        <Card>
          <div style={{ display: "grid", gap: 14 }}>
            {/* Name — signup only */}
            {view === "signup" && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "var(--mute)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
                  Name
                </label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your name"
                  style={inp}
                  disabled={isPending}
                />
              </div>
            )}

            {/* Email */}
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--mute)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={inp}
                disabled={isPending}
                autoComplete="email"
              />
            </div>

            {/* Password — not shown for forgot */}
            {view !== "forgot" && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "var(--mute)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={inp}
                  disabled={isPending}
                  autoComplete={view === "signup" ? "new-password" : "current-password"}
                  onKeyDown={e => { if (e.key === "Enter" && view === "signin") handleSignIn(); }}
                />
              </div>
            )}

            {/* Message */}
            {msg && (
              <div style={{
                padding: "10px 14px", borderRadius: 12, fontSize: 13, fontWeight: 600,
                background: msg.ok ? "#dcefe5" : "#fde8e8",
                color: msg.ok ? "#3d7a5b" : "#c0392b",
              }}>
                {msg.text}
              </div>
            )}

            {/* Primary action */}
            <button
              onClick={view === "signin" ? handleSignIn : view === "signup" ? handleSignUp : handleForgot}
              disabled={isPending || !email || (view !== "forgot" && !password)}
              className="btn"
              style={{
                padding: "12px 0",
                width: "100%",
                fontSize: 14,
                opacity: isPending ? 0.7 : 1,
                cursor: isPending ? "not-allowed" : "pointer",
              }}
            >
              {isPending
                ? "Please wait…"
                : view === "signin" ? "Sign in"
                : view === "signup" ? "Create account"
                : "Send reset email"}
            </button>
          </div>

          {/* Secondary links */}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontSize: 13 }}>
            {view === "signin" && (
              <>
                <button onClick={() => { setView("forgot"); setMsg(null); }}
                  style={{ background: "none", border: 0, color: "var(--violet)", cursor: "pointer", fontWeight: 600, fontSize: 13, padding: 0 }}>
                  Forgot password?
                </button>
                <button onClick={() => { setView("signup"); setMsg(null); }}
                  style={{ background: "none", border: 0, color: "var(--violet)", cursor: "pointer", fontWeight: 600, fontSize: 13, padding: 0 }}>
                  Create account →
                </button>
              </>
            )}
            {(view === "signup" || view === "forgot") && (
              <button onClick={() => { setView("signin"); setMsg(null); }}
                style={{ background: "none", border: 0, color: "var(--violet)", cursor: "pointer", fontWeight: 600, fontSize: 13, padding: 0 }}>
                ← Back to sign in
              </button>
            )}
          </div>
        </Card>

        {/* Switch to demo */}
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <button
            onClick={() => setMode("demo")}
            style={{ background: "none", border: 0, color: "var(--mute)", cursor: "pointer", fontSize: 13, fontWeight: 600 }}
          >
            ← Continue in Demo Mode instead
          </button>
        </div>
      </div>
    </div>
  );
}
