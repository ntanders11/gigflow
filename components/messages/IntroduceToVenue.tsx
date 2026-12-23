"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IntroState, MAX_BODY_LENGTH } from "@/lib/messages/rules";

const BUTTON = "block w-full text-center rounded-lg py-2.5 text-sm font-semibold transition-all hover:brightness-110 disabled:opacity-60";
const BUTTON_STYLE = { backgroundColor: "#1e2128", border: "1px solid rgba(255,255,255,0.1)", color: "#F4E8D2" };

export default function IntroduceToVenue({
  venueProfileId,
  venueName,
  state,
  conversationId,
}: {
  venueProfileId: string;
  venueName: string;
  state: IntroState;
  conversationId: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (state !== "not_started") {
    return (
      <Link href={`/messages?c=${conversationId}`} className={BUTTON} style={BUTTON_STYLE}>
        {state === "waiting" ? "Waiting for a reply" : "Message"}
      </Link>
    );
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className={BUTTON} style={BUTTON_STYLE}>
        Send an introduction
      </button>
    );
  }

  async function send() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/messages/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ venue_profile_id: venueProfileId, body: text }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Couldn't send your introduction. Try again.");
        setBusy(false);
        return;
      }
      router.push(`/messages?c=${json.id}`);
    } catch {
      setError("Couldn't send your introduction. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="text-xs mb-2" style={{ color: "#9a9591" }}>
        You get one introduction. You can send more once they reply.
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_BODY_LENGTH}
        rows={5}
        aria-label={`Your introduction to ${venueName}`}
        placeholder={`Introduce yourself to ${venueName}`}
        className="w-full rounded-lg px-3 py-2 text-sm mb-2"
        style={{ backgroundColor: "#1e2128", border: "1px solid rgba(255,255,255,0.07)", color: "#F4E8D2" }}
      />
      <button onClick={send} disabled={busy || !text.trim()} className={BUTTON} style={{ backgroundColor: "#D4A64F", color: "#0E0E10" }}>
        {busy ? "Sending…" : "Send"}
      </button>
      {error && <p className="text-xs mt-1" style={{ color: "#e25c5c" }}>{error}</p>}
    </div>
  );
}
