"use client";

import { useEffect, useState } from "react";

interface Candidate { name: string; city: string | null; address: string | null }
interface ClaimState {
  verified: boolean;
  linkedCount: number;
  latestClaim: { status: "pending" | "approved" | "declined"; claimed_name: string; claimed_city: string | null } | null;
}

const inputStyle = { background: "#1e2128", border: "1px solid rgba(255,255,255,0.07)", color: "#F4E8D2" };

// "Is your venue already on StageReach?" — lets a venue link itself to listings
// artists already saved, any time, with Taylor's approval when the email
// doesn't match the venue's website.
export default function ClaimVenueCard({ defaultName }: { defaultName: string }) {
  const [state, setState] = useState<ClaimState | null>(null);
  const [name, setName] = useState(defaultName);
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/venue/claims");
      if (res.ok) setState(await res.json());
    } catch { /* card just stays hidden */ }
  }
  useEffect(() => { load(); }, []);

  async function search() {
    setBusy(true); setError(null); setMessage(null);
    try {
      const res = await fetch(`/api/venue/claims?name=${encodeURIComponent(name.trim())}`);
      if (!res.ok) throw new Error();
      setCandidates((await res.json()).candidates ?? []);
    } catch {
      setError("Couldn't search right now. Try again.");
    } finally { setBusy(false); }
  }

  async function claim(c: Candidate) {
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/venue/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: c.name, city: c.city }),
      });
      if (!res.ok) throw new Error();
      const { outcome } = await res.json();
      setMessage(outcome === "verified"
        ? "Done — your venue is verified and linked to the artists who had it saved."
        : "Sent for approval. You'll get an email as soon as it's reviewed.");
      setCandidates(null);
      await load();
    } catch {
      setError("Couldn't send that claim. Try again.");
    } finally { setBusy(false); }
  }

  if (!state) return null;
  const pending = state.latestClaim?.status === "pending";
  // Nothing to show once verified and linked to at least one artist listing.
  if (state.verified && state.linkedCount > 0 && !message) return null;

  return (
    <div className="rounded-xl p-4" style={{ background: "#16181c", border: "1px solid rgba(255,255,255,0.07)" }}>
      <h2 className="font-semibold mb-1" style={{ color: "#F4E8D2" }}>Is your venue already on StageReach?</h2>
      <p className="text-sm mb-3" style={{ color: "#9a9591" }}>
        Artists may have already saved your venue. Claim it to get the “On StageReach” badge and link to them.
      </p>

      {message && <p className="text-sm mb-3" style={{ color: "#D4A64F" }}>{message}</p>}
      {error && <p className="text-sm mb-3" style={{ color: "#e25c5c" }}>{error}</p>}

      {pending ? (
        <p className="text-sm" style={{ color: "#D4A64F" }}>
          Waiting for approval: {state.latestClaim?.claimed_name}. You&apos;ll get an email when it&apos;s reviewed.
        </p>
      ) : (
        <>
          {state.latestClaim?.status === "declined" && (
            <p className="text-sm mb-3" style={{ color: "#e25c5c" }}>Your last claim wasn&apos;t approved. You can search again below.</p>
          )}
          <div className="flex gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your venue's name" className="flex-1 rounded-lg px-3 py-2 text-sm" style={inputStyle} />
            <button disabled={busy || name.trim().length < 2} onClick={search} className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50" style={{ background: "#D4A64F", color: "#0E0E10" }}>
              Search
            </button>
          </div>
          {candidates && (
            <ul className="mt-3 space-y-2">
              {candidates.length === 0 && <li className="text-sm" style={{ color: "#9a9591" }}>No matches found. Nothing to claim yet.</li>}
              {candidates.map((c) => (
                <li key={`${c.name}|${c.city}`} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2" style={{ background: "#1e2128" }}>
                  <div className="text-sm" style={{ color: "#F4E8D2" }}>
                    {c.name}
                    <div style={{ color: "#9a9591" }}>{[c.address, c.city].filter(Boolean).join(", ")}</div>
                  </div>
                  <button disabled={busy} onClick={() => claim(c)} className="px-3 py-1.5 rounded-lg text-sm font-semibold disabled:opacity-50" style={{ border: "1px solid #D4A64F", color: "#D4A64F" }}>
                    This is mine
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
