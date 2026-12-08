"use client";

import { useState } from "react";

export default function DecideButtons({ token }: { token: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function decide(action: "approve" | "decline") {
    setBusy(true);
    try {
      const res = await fetch("/api/venue-claims/decide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setMessage("Something went wrong. Try again.");
      else if (data.result === "already_decided") setMessage("This one was already decided.");
      else setMessage(action === "approve" ? "Approved. They've been emailed." : "Declined. They've been emailed.");
    } catch {
      setMessage("Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (message) return <p style={{ color: "#D4A64F" }}>{message}</p>;
  return (
    <div className="flex gap-3">
      <button disabled={busy} onClick={() => decide("approve")} className="px-4 py-2 rounded-lg font-semibold" style={{ background: "#D4A64F", color: "#0E0E10" }}>
        Approve
      </button>
      <button disabled={busy} onClick={() => decide("decline")} className="px-4 py-2 rounded-lg" style={{ border: "1px solid rgba(255,255,255,0.15)" }}>
        Decline
      </button>
    </div>
  );
}
