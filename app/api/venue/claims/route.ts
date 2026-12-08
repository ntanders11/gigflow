import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { findClaimCandidates, submitClaim } from "@/lib/venues/claims";

// The signed-in venue's own claim state, plus (with ?name=) suggested listings.
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const service = await createServiceClient();
  const { data: profile } = await service
    .from("venue_profiles")
    .select("id, venue_name, verified_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ error: "No venue profile found" }, { status: 404 });

  const { data: claim } = await service
    .from("venue_claims")
    .select("status, claimed_name, claimed_city")
    .eq("venue_profile_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { count: linkedCount } = await service
    .from("venues")
    .select("id", { count: "exact", head: true })
    .eq("venue_profile_id", profile.id);

  const name = req.nextUrl.searchParams.get("name")?.trim();
  const candidates = name ? await findClaimCandidates(service, name, profile.id) : [];

  return NextResponse.json({
    verified: !!profile.verified_at,
    linkedCount: linkedCount ?? 0,
    latestClaim: claim ?? null,
    candidates,
  });
}

// Claim a listing from the profile page.
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const city = typeof body.city === "string" && body.city.trim() ? body.city.trim() : null;
  if (!name) return NextResponse.json({ error: "name is required" }, { status: 400 });

  const service = await createServiceClient();
  const { data: profile } = await service
    .from("venue_profiles")
    .select("id, venue_name")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ error: "No venue profile found" }, { status: 404 });

  const outcome = await submitClaim(service, {
    profileId: profile.id as string,
    loginEmail: user.email ?? null,
    target: { name, city, address: null },
    venueDisplayName: (profile.venue_name as string | null) ?? name,
  });
  return NextResponse.json({ outcome });
}
