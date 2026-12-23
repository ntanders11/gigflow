"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Venue, Interaction, VenueStage, STAGES, STAGE_COLORS, CONFIDENCE_COLORS, InteractionType, Gig } from "@/types";
import { cn } from "@/lib/utils";
import PitchEmailModal from "@/components/venue/PitchEmailModal";
import InvoiceModal from "@/components/invoice/InvoiceModal";
import InvoiceStatusBadge from "@/components/invoice/InvoiceStatusBadge";
import DeleteInvoiceButton from "@/components/invoice/DeleteInvoiceButton";
import GigsSection from "@/components/venue/GigsSection";
import RemindLaterModal from "@/components/venue/RemindLaterModal";
import { Invoice } from "@/types";

interface Props {
  venue: Venue;
  interactions: Interaction[];
  initialGigs: Gig[];
  venueOriginatedGigIds: string[];
  // Date (YYYY-MM-DD) suggested by a reply notification; opens the reminder window pre-filled
  suggestedRemind?: string;
}

const INTERACTION_LABELS: Record<InteractionType, string> = {
  email: "Email",
  call: "Call",
  in_person: "In Person",
  note: "Note",
  reply: "Reply",
  follow_up: "Follow-up",
};

export default function VenueDetail({ venue: initialVenue, interactions: initialInteractions, initialGigs, venueOriginatedGigIds, suggestedRemind }: Props) {
  const [venue, setVenue] = useState(initialVenue);
  const [interactions, setInteractions] = useState(initialInteractions);
  const [notes, setNotes] = useState(initialVenue.notes ?? "");
  const [savingNotes, setSavingNotes] = useState(false);
  const [showLogForm, setShowLogForm] = useState(false);
  const [logType, setLogType] = useState<InteractionType>("call");
  const [logNotes, setLogNotes] = useState("");
  const [loggingInteraction, setLoggingInteraction] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Editable contact fields
  const [contactName, setContactName] = useState(initialVenue.contact_name ?? "");
  const [contactEmail, setContactEmail] = useState(initialVenue.contact_email ?? "");
  const [contactPhone, setContactPhone] = useState(initialVenue.contact_phone ?? "");
  const [website, setWebsite] = useState(initialVenue.website ?? "");
  const [savingContact, setSavingContact] = useState(false);

  // Address
  const [address, setAddress] = useState(initialVenue.address ?? "");
  const [lookingUpAddress, setLookingUpAddress] = useState(false);
  const [addressLookupMsg, setAddressLookupMsg] = useState("");

  useEffect(() => {
    fetch(`/api/invoices?venue_id=${venue.id}`)
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setInvoices(data); });
  }, [venue.id]);

  async function updateStage(newStage: VenueStage) {
    const res = await fetch(`/api/venues/${venue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: newStage }),
    });
    if (res.ok) {
      const updated = await res.json();
      setVenue(updated);
    }
  }

  async function saveNotes() {
    setSavingNotes(true);
    await fetch(`/api/venues/${venue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    setSavingNotes(false);
  }

  async function saveAddress(value: string) {
    await fetch(`/api/venues/${venue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: value || null }),
    });
  }

  async function lookUpAddress() {
    setLookingUpAddress(true);
    setAddressLookupMsg("");
    const params = new URLSearchParams({ name: venue.name });
    if (venue.city) params.append("city", venue.city);
    const res = await fetch(`/api/venues/lookup-address?${params}`);
    const data = await res.json();
    if (data.address) {
      setAddress(data.address);
      await saveAddress(data.address);
      setAddressLookupMsg("");
    } else {
      setAddressLookupMsg("Not found — enter manually.");
    }
    setLookingUpAddress(false);
  }

  async function saveContact() {
    setSavingContact(true);
    await fetch(`/api/venues/${venue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contact_name: contactName || null,
        contact_email: contactEmail || null,
        contact_phone: contactPhone || null,
        website: website || null,
      }),
    });
    setSavingContact(false);
  }

  async function logInteraction() {
    if (!logNotes.trim() && logType === "note") return;
    setLoggingInteraction(true);

    const res = await fetch("/api/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        venue_id: venue.id,
        type: logType,
        notes: logNotes,
      }),
    });

    if (res.ok) {
      const newInteraction = await res.json();
      setInteractions((prev) => [newInteraction, ...prev]);
      setLogNotes("");
      setShowLogForm(false);
    }
    setLoggingInteraction(false);
  }

  const [showRemindModal, setShowRemindModal] = useState(!!suggestedRemind);

  async function clearBounce() {
    await fetch(`/api/venues/${venue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email_bounced_at: null }),
    });
    setVenue((v) => ({ ...v, email_bounced_at: null }));
  }

  async function clearReminder() {
    await fetch(`/api/venues/${venue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ remind_on: null, remind_note: null, remind_notified_at: null }),
    });
    setVenue((v) => ({ ...v, remind_on: null, remind_note: null }));
  }

  async function archiveVenue() {
    await fetch(`/api/venues/${venue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "dormant" }),
    });
    setVenue((v) => ({ ...v, stage: "dormant" }));
  }

  async function deleteVenue() {
    setDeleting(true);
    const res = await fetch(`/api/venues/${venue.id}`, { method: "DELETE" });
    if (res.ok) {
      window.location.href = "/pipeline";
    } else {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  return (
    <>
    {showRemindModal && (
      <RemindLaterModal
        suggestedDate={suggestedRemind}
        venue={venue}
        onClose={() => setShowRemindModal(false)}
        onSaved={(u) => { setVenue((v) => ({ ...v, ...u })); setShowRemindModal(false); }}
      />
    )}
    {showDeleteConfirm && (
      <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
        <div className="rounded-xl p-6 w-80" style={{ backgroundColor: "#16181c", border: "1px solid rgba(255,255,255,0.07)" }}>
          <p className="font-semibold mb-1" style={{ color: "#F4E8D2" }}>Delete {venue.name}?</p>
          <p className="text-sm mb-5" style={{ color: "#9a9591" }}>
            This permanently removes the venue and all its interactions. This cannot be undone.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="flex-1 text-sm py-2 rounded-lg"
              style={{ backgroundColor: "#1e2128", color: "#9a9591", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              Cancel
            </button>
            <button
              onClick={deleteVenue}
              disabled={deleting}
              className="flex-1 text-sm py-2 rounded-lg font-semibold"
              style={{ backgroundColor: "#e25c5c", color: "#fff", opacity: deleting ? 0.6 : 1 }}
            >
              {deleting ? "Deleting…" : "Yes, Delete"}
            </button>
          </div>
        </div>
      </div>
    )}
    {showInvoiceModal && (
      <InvoiceModal
        venue={venue}
        onClose={() => setShowInvoiceModal(false)}
        onInvoiceCreated={(inv) => {
          setInvoices(prev => [inv, ...prev.filter(i => i.id !== inv.id)]);
        }}
      />
    )}
    {showEmailModal && (
      <PitchEmailModal
        venue={venue}
        onClose={() => setShowEmailModal(false)}
        onSuccess={(interaction) => {
          setInteractions((prev) => [interaction, ...prev]);
          setShowEmailModal(false);
        }}
      />
    )}
    <div className="p-8 max-w-3xl">
      {/* Back link */}
      <Link href="/pipeline" className="text-sm mb-6 inline-block" style={{ color: "#9a9591" }}>
        ← Pipeline
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#ffffff" }}>{venue.name}</h1>
          <p className="text-sm mt-1" style={{ color: "#9a9591" }}>
            {[venue.type, venue.city].filter(Boolean).join(" · ")}
          </p>
          {venue.email_bounced_at && (
            <p className="text-xs mt-2" style={{ color: "#e25c5c" }}>
              ⚠ Email bounced — follow-ups are paused. Change the contact email to fix it.{" "}
              <button onClick={clearBounce} className="underline" style={{ color: "#9a9591" }}>It&apos;s fine, clear this</button>
            </p>
          )}
          {venue.remind_on && (
            <p className="text-xs mt-2" style={{ color: "#D4A64F" }}>
              ⏰ Reminder {new Date(venue.remind_on + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              {venue.remind_note ? ` — ${venue.remind_note}` : ""}
              {" "}
              <button onClick={clearReminder} className="underline" style={{ color: "#9a9591" }}>Clear</button>
            </p>
          )}
          {venue.venue_profile_id && (
            <p className="text-xs mt-2">
              <Link href={`/venues/profile/${venue.venue_profile_id}`} className="underline" style={{ color: "#D4A64F" }}>
                View their StageReach page
              </Link>
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {venue.venue_profile_id && (
            <span
              className="text-xs px-2 py-1 rounded-full font-medium"
              style={{ backgroundColor: "rgba(212,166,79,0.1)", color: "#D4A64F" }}
              title="This venue has a real StageReach account"
            >
              ⭐ On StageReach
            </span>
          )}
          <span className={cn("text-xs px-2 py-1 rounded-full font-medium", STAGE_COLORS[venue.stage])}>
            {STAGES.find((s) => s.key === venue.stage)?.label}
          </span>
          <button
            onClick={() => setShowRemindModal(true)}
            className="text-xs px-2 py-1 rounded-lg transition-all hover:brightness-125"
            style={{ backgroundColor: "rgba(212,166,79,0.1)", color: "#D4A64F", border: "1px solid rgba(212,166,79,0.25)" }}
          >
            ⏰ Remind me later
          </button>
          {venue.stage !== "dormant" && (
            <button
              onClick={archiveVenue}
              className="text-xs px-2 py-1 rounded-lg transition-all hover:brightness-125"
              style={{ backgroundColor: "rgba(255,255,255,0.06)", color: "#9a9591", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              Archive
            </button>
          )}
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="text-xs px-2 py-1 rounded-lg transition-all hover:brightness-125"
            style={{ backgroundColor: "rgba(226,92,92,0.1)", color: "#e25c5c", border: "1px solid rgba(226,92,92,0.2)" }}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
        {/* Contact info */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#5e5c58" }}>Contact</h2>
            {savingContact && <span className="text-xs" style={{ color: "#5e5c58" }}>Saving...</span>}
          </div>
          {[
            { label: "Name", value: contactName, set: setContactName, type: "text", placeholder: "Contact name" },
            { label: "Email", value: contactEmail, set: setContactEmail, type: "email", placeholder: "booking@venue.com" },
            { label: "Phone", value: contactPhone, set: setContactPhone, type: "tel", placeholder: "(503) 555-0000" },
            { label: "Website", value: website, set: setWebsite, type: "url", placeholder: "https://venue.com" },
          ].map(({ label, value, set, type, placeholder }) => (
            <div key={label}>
              <label className="text-xs mb-1 block" style={{ color: "#9a9591" }}>{label}</label>
              <input
                type={type}
                value={value}
                onChange={(e) => set(e.target.value)}
                onBlur={saveContact}
                placeholder={placeholder}
                className="w-full text-sm rounded-lg px-2 py-1.5 focus:outline-none"
                style={{ background: "#1e2128", border: "1px solid rgba(255,255,255,0.1)", color: "#F4E8D2" }}
              />
            </div>
          ))}
        </div>

        {/* Stage + confidence */}
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#5e5c58" }}>Pipeline</h2>
          <div>
            <label className="text-xs mb-1 block" style={{ color: "#9a9591" }}>Stage</label>
            <select
              value={venue.stage}
              onChange={(e) => updateStage(e.target.value as VenueStage)}
              className="text-sm rounded-lg px-2 py-1.5 focus:outline-none w-full"
              style={{ background: "#1e2128", border: "1px solid rgba(255,255,255,0.1)", color: "#F4E8D2" }}
            >
              {STAGES.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs" style={{ color: "#9a9591" }}>Venue Address</label>
              <button
                onClick={lookUpAddress}
                disabled={lookingUpAddress}
                className="text-xs transition-all hover:brightness-125"
                style={{ color: "#D4A64F", opacity: lookingUpAddress ? 0.5 : 1 }}
              >
                {lookingUpAddress ? "Looking up…" : "Look up ↗"}
              </button>
            </div>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onBlur={(e) => saveAddress(e.target.value)}
              placeholder="123 Main St, McMinnville, OR"
              className="text-sm rounded-lg px-2 py-1.5 focus:outline-none w-full"
              style={{ background: "#1e2128", border: "1px solid rgba(255,255,255,0.1)", color: "#F4E8D2" }}
            />
            {addressLookupMsg && (
              <p className="text-xs mt-1" style={{ color: "#e09b50" }}>{addressLookupMsg}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: "#9a9591" }}>Confidence:</span>
            <span className={cn("text-xs px-1.5 py-0.5 rounded border font-medium", CONFIDENCE_COLORS[venue.confidence])}>
              {venue.confidence}
            </span>
          </div>
          {venue.live_music_details && (
            <p className="text-xs" style={{ color: "#9a9591" }}>{venue.live_music_details}</p>
          )}
        </div>
      </div>

      {/* Gig Dates */}
      <GigsSection venueId={venue.id} initialGigs={initialGigs} venueOriginatedGigIds={venueOriginatedGigIds} />

      {/* Notes */}
      <div className="mb-8">
        <h2 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "#5e5c58" }}>Notes</h2>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={saveNotes}
          rows={4}
          placeholder="Add notes about this venue..."
          className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none resize-none"
          style={{ background: "#1e2128", border: "1px solid rgba(255,255,255,0.1)", color: "#F4E8D2" }}
        />
        {savingNotes && <p className="text-xs mt-1" style={{ color: "#5e5c58" }}>Saving...</p>}
      </div>

      {/* Interactions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#5e5c58" }}>Interactions</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setShowInvoiceModal(true)}
              className="text-xs px-3 py-1.5 rounded-lg transition-colors font-medium"
              style={{ background: "#D4A64F", color: "#0E0E10" }}
            >
              Create Invoice
            </button>
            <button
              onClick={() => setShowEmailModal(true)}
              className="text-xs px-3 py-1.5 rounded-lg transition-colors font-medium"
              style={{ background: "#4a9d7a", color: "#fff" }}
            >
              Send Pitch Email
            </button>
            <button
              onClick={() => setShowLogForm(!showLogForm)}
              className="text-xs px-3 py-1.5 rounded-lg transition-colors"
              style={{ background: "#1e2128", border: "1px solid rgba(255,255,255,0.1)", color: "#F4E8D2" }}
            >
              + Log interaction
            </button>
          </div>
        </div>

        {showLogForm && (
          <div className="rounded-lg p-4 mb-4 space-y-3" style={{ background: "#1e2128", border: "1px solid rgba(255,255,255,0.1)" }}>
            <div className="flex gap-2 flex-wrap">
              {(["reply", "call", "email", "in_person", "note"] as InteractionType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setLogType(t)}
                  className="text-xs px-3 py-1.5 rounded-lg font-medium transition-colors"
                  style={logType === t
                    ? { background: "#4a9d7a", color: "#fff" }
                    : { background: "#262b33", border: "1px solid rgba(255,255,255,0.08)", color: "#9a9591" }}
                >
                  {INTERACTION_LABELS[t]}
                </button>
              ))}
            </div>
            <textarea
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              rows={3}
              placeholder="What happened?"
              className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none resize-none"
              style={{ background: "#262b33", border: "1px solid rgba(255,255,255,0.08)", color: "#F4E8D2" }}
            />
            <div className="flex gap-2">
              <button
                onClick={logInteraction}
                disabled={loggingInteraction}
                className="text-xs px-3 py-1.5 rounded-lg disabled:opacity-50 transition-colors"
                style={{ background: "#4a9d7a", color: "#fff" }}
              >
                {loggingInteraction ? "Saving..." : "Save"}
              </button>
              <button
                onClick={() => setShowLogForm(false)}
                className="text-xs px-3 py-1.5 rounded-lg transition-colors"
                style={{ color: "#9a9591" }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {interactions.length === 0 ? (
          <p className="text-sm" style={{ color: "#5e5c58" }}>No interactions logged yet.</p>
        ) : (
          <div className="space-y-3">
            {interactions.map((interaction) => {
              const isReply = interaction.type === "reply";
              return (
                <div key={interaction.id} className="flex gap-3">
                  <div className="shrink-0 pt-0.5">
                    <span
                      className="text-xs px-1.5 py-0.5 rounded font-medium whitespace-nowrap"
                      style={isReply
                        ? { background: "rgba(76,175,125,0.15)", color: "#4caf7d", border: "1px solid rgba(76,175,125,0.3)" }
                        : { background: "#1e2128", color: "#9a9591" }
                      }
                    >
                      {isReply ? "↩ Reply" : INTERACTION_LABELS[interaction.type]}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    {interaction.notes && (
                      <p className="text-sm" style={{ color: isReply ? "#F4E8D2" : "#F4E8D2" }}>{interaction.notes}</p>
                    )}
                    {interaction.email_subject && (
                      <p className="text-xs font-medium mt-0.5" style={{ color: "#9a9591" }}>{interaction.email_subject}</p>
                    )}
                    <p className="text-xs mt-0.5" style={{ color: "#5e5c58" }}>
                      {new Date(interaction.occurred_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {invoices.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "#5e5c58" }}>Invoices</h2>
          <div className="space-y-2">
            {invoices.map(inv => (
              <div key={inv.id} className="flex items-center justify-between rounded-lg px-4 py-3" style={{ background: "#1e2128" }}>
                <div>
                  <span style={{ color: "#F4E8D2", fontSize: "13px", fontWeight: 500 }}>${(inv.amount_cents / 100).toFixed(2)}</span>
                  <span style={{ color: "#5e5c58", fontSize: "11px", marginLeft: "8px" }}>{inv.package_label} · {inv.payment_type === "deposit" ? "Deposit" : "Full"}</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap justify-end">
                  {inv.stripe_invoice_url && (
                    <a href={inv.stripe_invoice_url} target="_blank" rel="noopener noreferrer" style={{ color: "#5b9bd5", fontSize: "11px" }}>View ↗</a>
                  )}
                  <InvoiceStatusBadge status={inv.status} />
                  <DeleteInvoiceButton
                    invoiceId={inv.id}
                    status={inv.status}
                    onDeleted={() => setInvoices((prev) => prev.filter((i) => i.id !== inv.id))}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
    </>
  );
}
