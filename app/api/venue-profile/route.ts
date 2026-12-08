import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { submitClaim } from "@/lib/venues/claims";
import { sanitizeEquipmentKeys } from "@/lib/venues/equipment";

// Creates the blank venue_profiles row immediately after a venue account
// is authenticated (venue_name left null). This placeholder is what lets
// the app tell "a venue mid-signup" apart from "an artist mid-signup"
// everywhere else — see proxy.ts. Called once, right after
// supabase.auth.signUp() succeeds, from the /venues/signup wizard.
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: existing } = await supabase
    .from("venue_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) return NextResponse.json(existing);

  // An already-authenticated artist landing on /venues/signup (e.g. just
  // clicking around while logged in) must not silently become a venue too
  // — a real StageReach account was found with both an artist_profiles AND
  // a venue_profiles row this way, permanently mis-routing every future
  // login for that account into the venue side. Block it here instead.
  const { data: artistProfile } = await supabase
    .from("artist_profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (artistProfile) {
    return NextResponse.json(
      { error: "This is already an artist account — sign out first to create a separate venue account." },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from("venue_profiles")
    .insert({ user_id: user.id })
    .select()
    .single();

  if (error) {
    // Two concurrent POSTs (double-click, retried request) can both pass
    // the "existing row" check above before either insert lands, so the
    // second insert hits the unique(user_id) constraint. Treat that as the
    // same "already exists" case rather than surfacing a raw 500.
    if (error.code === "23505") {
      const { data: existingRow } = await supabase
        .from("venue_profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();
      if (existingRow) return NextResponse.json(existingRow);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("venue_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "No venue profile found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const {
    venue_name, address, city, venue_type,
    contact_email, contact_phone, description,
    genres, stage_equipment, photo_url,
    equipment_provided, artist_should_bring,
  } = body;

  const { data: current } = await supabase
    .from("venue_profiles")
    .select("venue_name")
    .eq("user_id", user.id)
    .single();

  const isFirstTimeNamed = !current?.venue_name && !!venue_name;

  const { data, error } = await supabase
    .from("venue_profiles")
    .update({
      ...(venue_name !== undefined && { venue_name }),
      ...(address !== undefined && { address }),
      ...(city !== undefined && { city }),
      ...(venue_type !== undefined && { venue_type }),
      ...(contact_email !== undefined && { contact_email }),
      ...(contact_phone !== undefined && { contact_phone }),
      ...(description !== undefined && { description }),
      ...(genres !== undefined && { genres }),
      ...(stage_equipment !== undefined && { stage_equipment }),
      ...(equipment_provided !== undefined && { equipment_provided: sanitizeEquipmentKeys(equipment_provided) }),
      ...(artist_should_bring !== undefined && { artist_should_bring }),
      ...(photo_url !== undefined && { photo_url }),
    })
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) {
    // Postgres unique_violation — someone else claimed/created this exact
    // (venue_name, city) pair first. Same message as the search-time
    // "already claimed" case, since from the venue's perspective it's the
    // identical situation, just discovered a moment later than usual.
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "This venue already has an account — reach out if that's a mistake." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (isFirstTimeNamed) {
    // Used to link every matching pipeline entry straight away. Now the venue has
    // to be verified first: instantly when its login email matches the listing's
    // website (or there's nothing to link), otherwise Taylor approves it.
    await submitClaim(await createServiceClient(), {
      profileId: data.id as string,
      loginEmail: user.email ?? null,
      target: { name: data.venue_name as string, city: data.city as string | null, address: data.address as string | null },
      venueDisplayName: data.venue_name as string,
    });
  }

  return NextResponse.json(data);
}
