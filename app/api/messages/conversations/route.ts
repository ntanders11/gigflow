// app/api/messages/conversations/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { ConversationRow, getParticipant } from "@/lib/messages/access";
import { buildConversationViews } from "@/lib/messages/threads";
import { sendMessage } from "@/lib/messages/send";
import { canViewVenueProfile } from "@/lib/venues/hidden";

const COLUMNS = "id, venue_profile_id, artist_user_id, blocked_by, last_message_at, created_at";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const participant = await getParticipant(supabase, user.id);
  if (!participant) return NextResponse.json({ error: "No account found" }, { status: 404 });

  const service = await createServiceClient();
  const { data: rows, error } = await service
    .from("conversations")
    .select(COLUMNS)
    .eq(participant.role === "venue" ? "venue_profile_id" : "artist_user_id",
        participant.role === "venue" ? participant.venueProfileId : participant.userId)
    .order("last_message_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const views = await buildConversationViews(service, participant, (rows ?? []) as ConversationRow[]);
  // Artists don't see a conversation until the venue has actually sent something.
  const conversations = participant.role === "artist" ? views.filter((v) => v.last_message_preview !== "") : views;
  return NextResponse.json({ conversations });
}

// Venues start a conversation with any artist. An artist can start one only
// by sending a verified venue their single introduction.
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const participant = await getParticipant(supabase, user.id);
  if (!participant) return NextResponse.json({ error: "No account found" }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const service = await createServiceClient();
  let venueProfileId: string;
  let artistUserId: string;

  if (participant.role === "venue") {
    if (typeof body.artist_user_id !== "string" || !body.artist_user_id) {
      return NextResponse.json({ error: "artist_user_id is required" }, { status: 400 });
    }
    venueProfileId = participant.venueProfileId;
    artistUserId = body.artist_user_id;
    const { data: artist } = await service
      .from("artist_profiles")
      .select("display_name")
      .eq("user_id", artistUserId)
      .maybeSingle();
    if (!artist?.display_name) return NextResponse.json({ error: "That artist could not be found." }, { status: 404 });
  } else {
    if (typeof body.venue_profile_id !== "string" || !body.venue_profile_id) {
      return NextResponse.json({ error: "venue_profile_id is required" }, { status: 400 });
    }
    // Checked before anything is created, so a blank send leaves no trace.
    if (typeof body.body !== "string" || !body.body.trim()) {
      return NextResponse.json({ error: "Write your introduction first." }, { status: 400 });
    }
    venueProfileId = body.venue_profile_id;
    artistUserId = participant.userId;
    const { data: venue } = await service
      .from("venue_profiles")
      .select("user_id, venue_name, verified_at, hidden, visible_to_user_id")
      .eq("id", venueProfileId)
      .maybeSingle();
    if (!venue?.venue_name || !venue.verified_at || !canViewVenueProfile(venue, user.id)) {
      return NextResponse.json({ error: "That venue can't receive introductions." }, { status: 404 });
    }
  }

  let { data: conversation } = await service
    .from("conversations")
    .select(COLUMNS)
    .eq("venue_profile_id", venueProfileId)
    .eq("artist_user_id", artistUserId)
    .maybeSingle();

  if (!conversation) {
    const { data: created, error } = await service
      .from("conversations")
      .insert({ venue_profile_id: venueProfileId, artist_user_id: artistUserId })
      .select(COLUMNS)
      .single();
    if (error?.code === "23505") {
      // Two requests raced; use the one that won.
      const { data: existing } = await service
        .from("conversations").select(COLUMNS)
        .eq("venue_profile_id", venueProfileId).eq("artist_user_id", artistUserId).single();
      conversation = existing;
    } else if (error || !created) {
      return NextResponse.json({ error: error?.message ?? "Couldn't start that conversation." }, { status: 500 });
    } else {
      conversation = created;
    }
  }

  const row = conversation as ConversationRow;
  const hasFirstMessage = typeof body.body === "string" && body.body.trim().length > 0;
  if (hasFirstMessage) {
    const result = await sendMessage(service, { conversation: row, participant, body: body.body });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ id: row.id });
}
