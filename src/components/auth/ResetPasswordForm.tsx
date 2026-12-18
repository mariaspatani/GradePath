"use client";

/**
 * src/components/auth/ResetPasswordForm.tsx
 *
 * Rendered at /reset-password after the user follows a password-recovery link.
 * The /auth/callback route has already exchanged the link for a session, so
 * here we simply let the user set a new password via updateUser().
 */

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { AuthError } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/client";
import { describeAuthError } from "@/lib/authMessages";
import { resolveReturnPath } from "@/lib/navigation";
import Card from "@/components/ui/Card";

export default function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"checking" | "ready" | "no-session">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      let hasSession = false;
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        hasSession = Boolean(data.user);
      } catch {
        hasSession = false;
      }
      if (active) setStatus(hasSession ? "ready" : "no-session");
    })();
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (password.length < 8) {
      setMsg({ ok: false, text: "Please choose a password with at least 8 characters." });
      return;
    }
    if (password !== confirm) {
      setMsg({ ok: false, text: "The two passwords don't match." });
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setMsg({ ok: false, text: describeAuthError(error, "reset") });
        return;
      }
      const target = resolveReturnPath(searchParams.get("next"));
      setMsg({ ok: true, text: "Password updated. Redirecting…" });
      setTimeout(() => {
        router.replace(target);
        router.refresh();
      }, 1200);
    } catch (err) {
      const e2 = (err instanceof Error ? err : new Error(String(err))) as AuthError;
      setMsg({ ok: false, text: describeAuthError(e2, "reset") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <div style={{ width: "100%", maxWidth: 440 }}>
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <h1 style={{ fontFamily: "var(--font-display),sans-serif", fontWeight: 800, fontSize: 26, color: "var(--ink)", letterSpacing: "-.03em" }}>
            Choose a new password
          </h1>
          <p style={{ fontSize: 14, color: "var(--mute)", marginTop: 8 }}>
            Set a new password for your GradePath account.
          </p>
        </div>

        <Card>
          {status === "checking" && (
            <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>Verifying your reset link…</p>
          )}

          {status === "no-session" && (
            <div style={{ display: "grid", gap: 14 }}>
              <div style={{
                padding: "12px 14px", borderRadius: 14, fontSize: 13, fontWeight: 600,
                background: "rgba(227,178,92,.16)", color: "#8a6118", border: "1px solid rgba(227,178,92,.35)",
              }}>
                This reset link is invalid or has expired. Please request a new one.
              </div>
              <button className="btn" style={{ justifyContent: "center" }} onClick={() => router.replace("/forgot-password")}>
                Request a new link
              </button>
            </div>
          )}

          {status === "ready" && (
            <form onSubmit={onSubmit} style={{ display: "grid", gap: 16 }}>
              <div>
                <label htmlFor="new-password" style={labelStyle}>New password</label>
                <input
                  id="new-password"
                  className="field"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  disabled={busy}
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label htmlFor="confirm-password" style={labelStyle}>Confirm password</label>
                <input
                  id="confirm-password"
                  className="field"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter your password"
                  disabled={busy}
                  autoComplete="new-password"
                />
              </div>

              {msg && (
                <div style={{
                  padding: "12px 14px", borderRadius: 14, fontSize: 13, fontWeight: 600, lineHeight: 1.55,
                  background: msg.ok ? "rgba(127,175,150,.16)" : "rgba(229,62,62,.1)",
                  color: msg.ok ? "#3d7a5b" : "#b03a2e",
                  border: `1px solid ${msg.ok ? "rgba(127,175,150,.35)" : "rgba(229,62,62,.25)"}`,
                }}>
                  {msg.text}
                </div>
              )}

              <button
                type="submit"
                className="btn"
                disabled={busy || !password || !confirm}
                style={{ justifyContent: "center", padding: "14px 0", opacity: busy || !password || !confirm ? 0.6 : 1 }}
              >
                {busy ? "Updating…" : "Update password"}
              </button>
            </form>
          )}
        </Card>

        <div style={{ textAlign: "center", marginTop: 18 }}>
          <button onClick={() => router.push("/login")} className="link-btn">← Back to sign in</button>
        </div>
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
