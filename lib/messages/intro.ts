import { SupabaseClient } from "@supabase/supabase-js";
import { IntroState, introState } from "@/lib/messages/rules";

// Counts each side separately so a long thread can't hide the venue's reply.
export async function loadIntroState(service: SupabaseClient, conversationId: string): Promise<IntroState> {
  const has = async (senderType: "artist" | "venue") => {
    const { count, error } = await service
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", conversationId)
      .eq("sender_type", senderType);
    if (error) throw new Error(error.message);
    return (count ?? 0) > 0;
  };
  const [venue, artist] = await Promise.all([has("venue"), has("artist")]);
  return introState(venue, artist);
}
