"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { passwordProblem, MIN_PASSWORD_LENGTH } from "@/lib/auth/password-rules";

// Where a reset link lands. Two kinds of link arrive here:
//  - from "Forgot password?": /api/auth/confirm already turned the emailed
//    code into a session, so the visitor is simply signed in;
//  - a one-time link sent directly (?token_hash=...&type=recovery), which is
//    exchanged for a session here and works from any device.
// Either way the person only ever types their own new password.
export default function ResetPasswordPage() {
  const router = useRouter();
  const [state, setState] = useState<"checking" | "ready" | "expired" | "done">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function init() {
      const supabase = createClient();
      const params = new URLSearchParams(window.location.search);
      const tokenHash = params.get("token_hash");
      if (tokenHash) {
        const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
        window.history.replaceState({}, "", "/reset-password");
        if (verifyError) {
          setState("expired");
          return;
        }
      }
      const { data } = await supabase.auth.getUser();
      setState(data.user ? "ready" : "expired");
    }
    init();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const problem = passwordProblem(password, confirm);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setState("done");
    // /dashboard sends venue accounts on to their own dashboard.
    setTimeout(() => router.push("/dashboard"), 1500);
  }

  const inputStyle = { backgroundColor: "#1e2128", border: "1px solid rgba(255,255,255,0.07)", color: "#F4E8D2" };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: "#0E0E10" }}>
      <div className="rounded-xl p-8 w-full max-w-sm" style={{ backgroundColor: "#16181c", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="mb-6">
          <div className="flex justify-center mb-5">
            <Image src="/stagereach-logo.png" alt="StageReach" width={300} height={100} className="rounded-lg" style={{ objectFit: "contain" }} />
          </div>
          <p className="text-sm text-center" style={{ color: "#9a9591" }}>Choose a new password</p>
        </div>

        {state === "checking" && <p className="text-sm text-center" style={{ color: "#9a9591" }}>One moment…</p>}

        {state === "expired" && (
          <div className="text-sm space-y-3">
            <p style={{ color: "#D4A64F" }}>
              This reset link has expired or was already used. Reset links only work once, for about an hour.
            </p>
            <Link href="/forgot-password" style={{ color: "#D4A64F", textDecoration: "underline" }}>
              Get a new reset link
            </Link>
          </div>
        )}

        {state === "done" && (
          <p className="text-sm rounded-lg px-3 py-3" style={{ backgroundColor: "rgba(76,175,125,0.1)", border: "1px solid rgba(76,175,125,0.25)", color: "#4caf7d" }}>
            Password updated. Taking you in…
          </p>
        )}

        {state === "ready" && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: "#9a9591" }}>New password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
                style={inputStyle}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: "#9a9591" }}>Type it again</label>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                autoComplete="new-password"
                className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
                style={inputStyle}
              />
            </div>
            <p className="text-xs" style={{ color: "#5e5c58" }}>At least {MIN_PASSWORD_LENGTH} characters.</p>
            {error && (
              <p className="text-sm rounded-lg px-3 py-2" style={{ color: "#e25c5c", backgroundColor: "rgba(226,92,92,0.1)", border: "1px solid rgba(226,92,92,0.2)" }}>
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
              style={{ backgroundColor: "#D4A64F", color: "#0E0E10" }}
            >
              {saving ? "Saving…" : "Save new password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
