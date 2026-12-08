import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isLoginPage = pathname === "/login";
  // Public routes that don't require authentication
  const isPublicRoute =
    // Public homepage — required for Google's OAuth verification review,
    // which rejects an app whose homepage sits behind a login page. The
    // page itself sends already-logged-in visitors on to /dashboard.
    pathname === "/" ||
    pathname.startsWith("/profile/") ||
    // Scoped narrowly to /venues/profile/ — NOT a blanket "/venues/" prefix, which
    // would also expose the private /venues/import and /venues/[id] pages.
    pathname.startsWith("/venues/profile/") ||
    pathname.startsWith("/api/public/") ||
    pathname === "/api/calendar/ics" ||
    // Venue calendar feed — calendar apps fetch it with no login; secured by a private token in the link.
    pathname === "/api/calendar/venue-ics" ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/sw.js" ||
    pathname === "/api/auth/confirm" ||
    // Stripe calls this directly, server-to-server, with no StageReach
    // login session at all — without this, the auth check below redirected
    // every webhook call to /login before it ever reached the handler,
    // silently breaking auto-mark-as-paid for every invoice ever paid.
    // Signature verification inside the route itself (constructEvent)
    // is what actually secures this endpoint, not the login check.
    pathname === "/api/stripe/webhook" ||
    // Vercel's daily scheduler calls this with no StageReach login, so —
    // like the Stripe webhook above — the login check used to redirect every
    // run to /login before it reached the route, and day-of gig reminders
    // never went out. The route's own CRON_SECRET check is what secures it.
    // The automatic follow-up job is opened the same way (2026-10-16, Taylor
    // approved): it is opt-in per artist, capped at 10/day each, and refuses
    // anything without CRON_SECRET.
    pathname === "/api/gigs/reminders" ||
    // Browser error reports can come from logged-out pages too; the route is
    // rate limited and only ever writes to the error log.
    pathname === "/api/log-error" ||
    pathname === "/api/venues/follow-up" ||
    pathname === "/signup" ||
    // Password reset: a reset link signs the person in, and a venue account's
    // session must not be bounced to its dashboard before it can set a password.
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname === "/venues" ||
    pathname === "/venues/signup" ||
    pathname === "/privacy" ||
    // Printable "sign up on StageReach" flyer for venues — holds only the stagereach.app QR code.
    pathname === "/flyer" ||
    // Taylor approves or declines a venue claim from an email link; the long random token is the secret.
    pathname === "/claims/decide" ||
    pathname === "/api/venue-claims/decide" ||
    pathname === "/terms";

  if (!user && !isLoginPage && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && isLoginPage && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // Guard: authenticated users who haven't completed onboarding
  // are redirected to /onboarding. Skip this check on /onboarding
  // itself (would cause infinite redirect) and on all API routes.
  const isOnboardingRoute = pathname === "/onboarding";
  const isVenueSignupRoute = pathname === "/venues/signup";
  const isApiRoute = pathname.startsWith("/api/");

  if (user && !isPublicRoute && !isLoginPage && !isOnboardingRoute && !isApiRoute) {
    // Venue accounts are unambiguous — a venue_profiles row only ever
    // exists for a venue account, created the moment signup starts (see
    // /api/venue-profile's POST handler). Check this FIRST: without it,
    // the artist_profiles check below would incorrectly bounce every
    // venue account into the artist onboarding wizard, since a venue
    // never has an artist_profiles row at all. A user can only ever have
    // a row in one of these two tables, so the lookups are independent
    // and safe to run concurrently.
    const [
      { data: venueProfile, error: venueProfileError },
      { data: artistProfile, error: profileError },
    ] = await Promise.all([
      supabase
        .from("venue_profiles")
        .select("venue_name")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("artist_profiles")
        .select("display_name")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    if (venueProfileError) {
      // Can't safely determine account type when the lookup itself
      // failed — fail open rather than risk redirecting a real venue
      // account into the artist onboarding wizard.
      console.error("proxy: venue_profiles lookup failed", venueProfileError);
      return supabaseResponse;
    }

    if (venueProfile) {
      if (!venueProfile.venue_name && !isVenueSignupRoute) {
        const url = request.nextUrl.clone();
        url.pathname = "/venues/signup";
        return NextResponse.redirect(url);
      }
      // A fully-provisioned venue account's default landing page is
      // /venue/dashboard — this catches every OTHER protected path a
      // venue might land on, most importantly /dashboard (the artist
      // one), which every login goes through first (app/login/page.tsx
      // always pushes there). Without this, a venue signing back in
      // after their first session would render the artist dashboard
      // instead — the wizard's own explicit redirect on first signup
      // (still /venue/profile, to finish filling in genres/photo right
      // after creating the account) only covers that one path.
      // Changed from /venue/profile to /venue/dashboard 2026-09-01 — the
      // old target meant profile-editing fields were the first thing
      // every venue saw on every single login, not just the first one.
      // Widened from an exact match to a prefix match on "/venue/" so new
      // venue-facing pages (like /venue/discover) don't need a middleware
      // change each time one's added. Safe against false-matching
      // "/venues/signup" or "/venues" — those are a different path
      // segment ("/venues/", plural) entirely.
      if (venueProfile.venue_name && !pathname.startsWith("/venue/")) {
        const url = request.nextUrl.clone();
        url.pathname = "/venue/dashboard";
        return NextResponse.redirect(url);
      }
      return supabaseResponse;
    }

    if (!profileError && !artistProfile?.display_name) {
      const url = request.nextUrl.clone();
      url.pathname = "/onboarding";
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
