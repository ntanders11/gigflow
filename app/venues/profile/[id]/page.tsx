// app/venues/profile/[id]/page.tsx
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { canViewVenueProfile } from "@/lib/venues/hidden";
import { notFound } from "next/navigation";
import { VenueProfile } from "@/types";
import RatingsSection from "@/components/ratings/RatingsSection";
import { equipmentLabel } from "@/lib/venues/equipment";
import IntroduceToVenue from "@/components/messages/IntroduceToVenue";
import { getParticipant } from "@/lib/messages/access";
import { loadIntroState } from "@/lib/messages/intro";

export default async function PublicVenueProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServiceClient();

  const { data: profile } = await supabase
    .from("venue_profiles")
    .select("*")
    .eq("id", id)
    .not("venue_name", "is", null)
    .single();

  if (!profile) notFound();

  const session = await createClient();
  const { data: { user } } = await session.auth.getUser();
  if (!canViewVenueProfile(profile, user?.id)) notFound();

  const p = profile as VenueProfile;

  // Only artists can introduce themselves, and only to verified venues.
  let intro: { conversationId: string | null; blocked: boolean; state: Awaited<ReturnType<typeof loadIntroState>> } | null = null;
  const participant = user ? await getParticipant(session, user.id) : null;
  if (participant?.role === "artist" && profile.verified_at) {
    const { data: conversation } = await supabase
      .from("conversations")
      .select("id, blocked_by")
      .eq("venue_profile_id", id)
      .eq("artist_user_id", participant.userId)
      .maybeSingle();
    intro = {
      conversationId: conversation?.id ?? null,
      blocked: !!conversation?.blocked_by,
      state: conversation ? await loadIntroState(supabase, conversation.id) : "not_started",
    };
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0E0E10" }}>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <div className="flex items-start gap-4 mb-6">
          {p.photo_url ? (
            <img src={p.photo_url} alt={p.venue_name ?? ""} className="w-16 h-16 rounded-xl object-cover shrink-0" />
          ) : (
            <div
              className="w-16 h-16 rounded-xl flex items-center justify-center text-xl font-bold shrink-0"
              style={{ background: "linear-gradient(135deg, #D4A64F 0%, #6C5CE7 100%)", color: "#fff" }}
            >
              {(p.venue_name ?? "?").charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "#F4E8D2" }}>{p.venue_name}</h1>
            <p className="text-sm" style={{ color: "#9a9591" }}>
              {[p.venue_type, p.city].filter(Boolean).join(" · ") || "—"}
            </p>
          </div>
        </div>

        {intro && (
          <div className="mb-6">
            {intro.blocked ? (
              <p className="text-sm" style={{ color: "#9a9591" }}>You can&apos;t send messages in this conversation.</p>
            ) : (
              <IntroduceToVenue
                venueProfileId={id}
                venueName={p.venue_name ?? "this venue"}
                state={intro.state}
                conversationId={intro.conversationId}
              />
            )}
          </div>
        )}

        {p.description && (
          <p className="text-sm mb-6" style={{ color: "#F4E8D2" }}>{p.description}</p>
        )}

        {p.genres.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-6">
            {p.genres.map((g) => (
              <span
                key={g}
                className="text-xs px-2 py-0.5 rounded-full"
                style={{ backgroundColor: "rgba(212,166,79,0.12)", color: "#D4A64F" }}
              >
                {g}
              </span>
            ))}
          </div>
        )}

        {(p.equipment_provided?.length > 0 || p.artist_should_bring || p.stage_equipment) && (
          <div className="mb-6">
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "#5e5c58" }}>
              Stage & Equipment
            </h2>
            {p.equipment_provided?.length > 0 && (
              <div className="mb-3">
                <p className="text-xs mb-1.5" style={{ color: "#9a9591" }}>Provided by the venue</p>
                <div className="flex flex-wrap gap-1.5">
                  {p.equipment_provided.map((k) => (
                    <span
                      key={k}
                      className="text-xs px-2.5 py-1 rounded-full"
                      style={{ backgroundColor: "rgba(76,175,125,0.12)", color: "#4caf7d" }}
                    >
                      ✓ {equipmentLabel(k)}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {p.artist_should_bring && (
              <div className="mb-3">
                <p className="text-xs mb-1" style={{ color: "#9a9591" }}>Artists should bring</p>
                <p className="text-sm" style={{ color: "#F4E8D2" }}>{p.artist_should_bring}</p>
              </div>
            )}
            {p.stage_equipment && <p className="text-sm" style={{ color: "#9a9591" }}>{p.stage_equipment}</p>}
          </div>
        )}

        <RatingsSection endpoint={`/api/public/venues/${id}/ratings`} reviewerLinkPrefix="/profile/" />
      </div>
    </div>
  );
}
