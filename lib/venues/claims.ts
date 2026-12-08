// Server-side claim logic: finding listings a venue might own, deciding whether
// to approve right away, linking artists' pipeline entries once approved, and
// the emails around it. Uses the service-role client because it reads and
// writes across every artist's private `venues` rows.
import { randomBytes } from "crypto";
import { Resend } from "resend";
import { SupabaseClient } from "@supabase/supabase-js";
import { emailMatchesWebsite, isLikelySameVenue, isSuggestedCandidate } from "./claim-rules";
import { escapeIlike, normalizeMatchKey } from "./matching";

interface PipelineRow {
  id: string;
  name: string;
  city: string | null;
  address: string | null;
  website: string | null;
  venue_profile_id: string | null;
}

export interface ClaimCandidate {
  name: string;
  city: string | null;
  address: string | null;
}

async function sendSystemEmail(to: string, subject: string, text: string): Promise<void> {
  const apiKey = (process.env.RESEND_API_KEY ?? "").trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL ?? "").trim();
  if (!apiKey || !fromEmail) {
    console.error("claims: Resend not configured");
    return;
  }
  const { error } = await new Resend(apiKey).emails.send({ from: `StageReach <${fromEmail}>`, to, subject, text });
  if (error) console.error("claims: email failed", error);
}

function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "https://stagereach.app").trim().replace(/\/$/, "");
}

// Every artist's pipeline entry that looks like the venue being claimed and
// isn't already linked to a (different) account.
async function findMatchingRows(
  service: SupabaseClient,
  target: { name: string; city: string | null; address?: string | null }
): Promise<PipelineRow[]> {
  const word = target.name.trim().split(/\s+/)[0] ?? "";
  const { data, error } = await service
    .from("venues")
    .select("id, name, city, address, website, venue_profile_id")
    .ilike("name", `%${escapeIlike(word)}%`)
    .limit(500);
  if (error) {
    console.error("claims: pipeline lookup failed", error);
    return [];
  }
  return ((data ?? []) as PipelineRow[]).filter((r) => isLikelySameVenue(target, r));
}

// Listings a venue might be: pipeline entries whose name is close to what they
// typed, one per distinct name+city, minus any that already belong to a
// different verified account.
export async function findClaimCandidates(
  service: SupabaseClient,
  typedName: string,
  ownProfileId: string
): Promise<ClaimCandidate[]> {
  const word = typedName.trim().split(/\s+/)[0] ?? "";
  if (word.length < 2) return [];
  const { data, error } = await service
    .from("venues")
    .select("id, name, city, address, website, venue_profile_id")
    .ilike("name", `%${escapeIlike(word)}%`)
    .limit(500);
  if (error) {
    console.error("claims: candidate lookup failed", error);
    return [];
  }
  const rows = ((data ?? []) as PipelineRow[]).filter(
    (r) => (!r.venue_profile_id || r.venue_profile_id === ownProfileId) && isSuggestedCandidate(typedName, r)
  );

  const { data: others } = await service
    .from("venue_profiles")
    .select("venue_name, city")
    .neq("id", ownProfileId)
    .not("venue_name", "is", null)
    .not("verified_at", "is", null);
  const takenKeys = new Set((others ?? []).map((p) => normalizeMatchKey(p.venue_name as string, p.city as string | null)));

  const byKey = new Map<string, ClaimCandidate>();
  for (const r of rows) {
    const key = normalizeMatchKey(r.name, r.city);
    if (takenKeys.has(key)) continue;
    const existing = byKey.get(key);
    if (!existing || (!existing.address && r.address)) byKey.set(key, { name: r.name, city: r.city, address: r.address });
  }
  return Array.from(byKey.values()).slice(0, 8);
}

async function linkRows(service: SupabaseClient, profileId: string, target: ClaimCandidate): Promise<number> {
  const rows = (await findMatchingRows(service, target)).filter((r) => !r.venue_profile_id);
  if (rows.length === 0) return 0;
  const { error } = await service
    .from("venues")
    .update({ venue_profile_id: profileId })
    .in("id", rows.map((r) => r.id));
  if (error) {
    console.error("claims: linking failed", error);
    return 0;
  }
  return rows.length;
}

async function markVerified(service: SupabaseClient, profileId: string) {
  await service.from("venue_profiles").update({ verified_at: new Date().toISOString() }).eq("id", profileId);
}

export type ClaimOutcome = "verified" | "pending";

// Entry point for both "first time a venue names itself" and "claim a listing
// from the profile page". Approves immediately when there's nothing to protect
// or the login email matches the listing's website; otherwise creates a
// pending claim and emails Taylor.
export async function submitClaim(
  service: SupabaseClient,
  opts: { profileId: string; loginEmail: string | null; target: ClaimCandidate; venueDisplayName: string }
): Promise<ClaimOutcome> {
  const rows = await findMatchingRows(service, opts.target);
  const unlinked = rows.filter((r) => !r.venue_profile_id || r.venue_profile_id === opts.profileId);

  const domainOk = emailMatchesWebsite(opts.loginEmail, rows.map((r) => r.website));
  if (unlinked.length === 0 || domainOk) {
    await linkRows(service, opts.profileId, opts.target);
    await markVerified(service, opts.profileId);
    await service.from("venue_claims").insert({
      venue_profile_id: opts.profileId,
      claimed_name: opts.target.name,
      claimed_city: opts.target.city,
      status: "approved",
      method: domainOk ? "domain" : null,
      decision_token: randomBytes(24).toString("hex"),
      decided_at: new Date().toISOString(),
    });
    return "verified";
  }

  const token = randomBytes(24).toString("hex");
  const { error } = await service.from("venue_claims").insert({
    venue_profile_id: opts.profileId,
    claimed_name: opts.target.name,
    claimed_city: opts.target.city,
    decision_token: token,
  });
  if (error) {
    if (error.code === "23505") return "pending"; // already has a pending claim
    console.error("claims: could not create claim", error);
    return "pending";
  }

  const owner = (process.env.RESEND_FROM_EMAIL ?? "").trim();
  if (owner) {
    const artists = unlinked.length;
    await sendSystemEmail(
      owner,
      `Venue claim waiting: ${opts.target.name}`,
      `${opts.venueDisplayName} (login email: ${opts.loginEmail ?? "unknown"}) is asking to claim "${opts.target.name}"` +
        `${opts.target.city ? ` in ${opts.target.city}` : ""}.\n\n` +
        `Their email doesn't match the listing's website, so it needs your OK. Approving links ${artists} artist pipeline ` +
        `entr${artists === 1 ? "y" : "ies"} to their account.\n\nReview it here:\n${appUrl()}/claims/decide?token=${token}\n`
    );
  }
  return "pending";
}

export interface ClaimDetails {
  status: "pending" | "approved" | "declined";
  claimedName: string;
  claimedCity: string | null;
  venueName: string | null;
  loginEmail: string | null;
}

export async function getClaimByToken(service: SupabaseClient, token: string): Promise<(ClaimDetails & { id: string; profileId: string }) | null> {
  if (!token || token.length < 20) return null;
  const { data: claim } = await service
    .from("venue_claims")
    .select("id, venue_profile_id, claimed_name, claimed_city, status")
    .eq("decision_token", token)
    .maybeSingle();
  if (!claim) return null;
  const { data: profile } = await service
    .from("venue_profiles")
    .select("venue_name, user_id")
    .eq("id", claim.venue_profile_id)
    .maybeSingle();
  let loginEmail: string | null = null;
  if (profile?.user_id) {
    const { data: u } = await service.auth.admin.getUserById(profile.user_id as string);
    loginEmail = u?.user?.email ?? null;
  }
  return {
    id: claim.id as string,
    profileId: claim.venue_profile_id as string,
    status: claim.status as ClaimDetails["status"],
    claimedName: claim.claimed_name as string,
    claimedCity: claim.claimed_city as string | null,
    venueName: (profile?.venue_name as string | null) ?? null,
    loginEmail,
  };
}

// Records Taylor's decision (only once — a second click does nothing) and, on
// approval, links the pipeline entries. Emails the venue either way.
export async function decideClaim(service: SupabaseClient, token: string, action: "approve" | "decline"): Promise<"done" | "already_decided" | "not_found"> {
  const claim = await getClaimByToken(service, token);
  if (!claim) return "not_found";
  if (claim.status !== "pending") return "already_decided";

  const { error } = await service
    .from("venue_claims")
    .update({
      status: action === "approve" ? "approved" : "declined",
      method: "manual",
      decided_at: new Date().toISOString(),
    })
    .eq("id", claim.id)
    .eq("status", "pending");
  if (error) {
    console.error("claims: could not record decision", error);
    return "not_found";
  }

  if (action === "approve") {
    await linkRows(service, claim.profileId, { name: claim.claimedName, city: claim.claimedCity, address: null });
    await markVerified(service, claim.profileId);
  }

  if (claim.loginEmail) {
    await sendSystemEmail(
      claim.loginEmail,
      action === "approve" ? "Your venue is verified on StageReach" : "About your StageReach venue claim",
      action === "approve"
        ? `Good news — "${claim.claimedName}" is now verified on StageReach. Artists who had your venue saved are now linked to your account, and you'll show up with the "On StageReach" badge.\n\n${appUrl()}/venue/dashboard\n`
        : `We couldn't verify your claim on "${claim.claimedName}" this time. If that's a mistake, reply to this email or contact booking@taylorandersonmusic.com and we'll sort it out.\n`
    );
  }
  return "done";
}
