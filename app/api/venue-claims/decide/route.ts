import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { decideClaim } from "@/lib/venues/claims";

// Public on purpose (Taylor taps it from an email): the long random token in
// the link is the secret. POST only, so an email link scanner that merely
// opens the link can't approve anything.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const token = typeof body.token === "string" ? body.token : "";
  const action = body.action === "approve" || body.action === "decline" ? body.action : null;
  if (!token || !action) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const result = await decideClaim(await createServiceClient(), token, action);
  return NextResponse.json({ result }, { status: result === "not_found" ? 404 : 200 });
}
