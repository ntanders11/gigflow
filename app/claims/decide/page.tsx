import { createServiceClient } from "@/lib/supabase/server";
import { getClaimByToken } from "@/lib/venues/claims";
import DecideButtons from "./DecideButtons";

export const dynamic = "force-dynamic";

export default async function DecideClaimPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const claim = token ? await getClaimByToken(await createServiceClient(), token) : null;

  return (
    <main className="min-h-screen flex items-center justify-center p-6" style={{ background: "#0E0E10", color: "#F4E8D2" }}>
      <div className="w-full max-w-md rounded-xl p-6" style={{ background: "#16181c", border: "1px solid rgba(255,255,255,0.07)" }}>
        <h1 className="text-xl font-semibold mb-4">Venue claim</h1>
        {!claim ? (
          <p style={{ color: "#9a9591" }}>This link isn&apos;t valid.</p>
        ) : (
          <>
            <p className="mb-1">
              <strong>{claim.venueName ?? "A venue"}</strong> wants to claim <strong>{claim.claimedName}</strong>
              {claim.claimedCity ? ` in ${claim.claimedCity}` : ""}.
            </p>
            <p className="mb-4 text-sm" style={{ color: "#9a9591" }}>Login email: {claim.loginEmail ?? "unknown"}</p>
            {claim.status === "pending" ? (
              <DecideButtons token={token as string} />
            ) : (
              <p style={{ color: "#9a9591" }}>Already {claim.status}.</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
