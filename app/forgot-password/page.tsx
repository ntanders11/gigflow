"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

// Works for artist and venue accounts alike — both sign in through /login.
// The answer is always the same ("if there's an account, we sent a link") so
// the page can't be used to find out which emails have StageReach accounts.
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [linkFailed, setLinkFailed] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "link_failed") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of a post-redirect URL param, client-only after mount
      setLinkFailed(true);
      window.history.replaceState({}, "", "/forgot-password");
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSending(true);
    const supabase = createClient();
    await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/api/auth/confirm?next=/reset-password`,
    });
    setSending(false);
    setSent(true);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: "#0E0E10" }}>
      <div className="rounded-xl p-8 w-full max-w-sm" style={{ backgroundColor: "#16181c", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="mb-6">
          <div className="flex justify-center mb-5">
            <Image src="/stagereach-logo.png" alt="StageReach" width={300} height={100} className="rounded-lg" style={{ objectFit: "contain" }} />
          </div>
          <p className="text-sm text-center" style={{ color: "#9a9591" }}>Reset your password</p>
        </div>

        {linkFailed && (
          <p
            className="text-sm rounded-lg px-3 py-3 mb-4"
            style={{ backgroundColor: "rgba(212,166,79,0.1)", border: "1px solid rgba(212,166,79,0.25)", color: "#D4A64F" }}
          >
            That reset link didn&apos;t work. It may have expired, already been used, or been opened on a different
            device or browser than the one you asked from. Enter your email below to get a fresh one, and open it
            in the same browser.
          </p>
        )}

        {sent ? (
          <p className="text-sm rounded-lg px-3 py-3" style={{ backgroundColor: "rgba(76,175,125,0.1)", border: "1px solid rgba(76,175,125,0.25)", color: "#4caf7d" }}>
            If that email has a StageReach account, we&apos;ve sent a link to reset the password. Check your inbox
            (and spam), and open the link in this same browser.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm" style={{ color: "#9a9591" }}>
              Enter the email you sign in with and we&apos;ll send you a link to choose a new password.
            </p>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
              style={{ backgroundColor: "#1e2128", border: "1px solid rgba(255,255,255,0.07)", color: "#F4E8D2" }}
            />
            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
              style={{ backgroundColor: "#D4A64F", color: "#0E0E10" }}
            >
              {sending ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}

        <p className="text-center mt-6 text-sm" style={{ color: "#5e5c58" }}>
          <Link href="/login" style={{ color: "#D4A64F", textDecoration: "underline" }}>Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
