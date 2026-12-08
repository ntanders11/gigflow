import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { canViewVenueProfile } from "@/lib/venues/hidden";
import { normalizeMatchKey } from "@/lib/venues/matching";
import { geocodeCity } from "@/lib/geocoding";
import { searchWithFoursquare, looseNameKey } from "@/lib/venues/foursquare";
import { buildPipelineIndex, findPipelineMatch, blanksToFill, phoneKey, isSameBusinessByAddress, addressesConflict, hasContactInfo } from "@/lib/venues/duplicates";

// Map Google's primaryType → our simplified type labels. Filtering on
// primaryType (what a place actually IS) rather than the full `types`
// array (everything that applies to it) matters a lot here — verified
// against real results that things like Topgolf, a bowling alley, and
// an arcade all carry "bar" as a secondary tag because they serve
// alcohol, even though their primaryType is restaurant/bowling_alley/
// video_arcade. Only an exact primaryType match below counts.
const GOOGLE_TYPE_MAP: Record<string, string> = {
  bar: "bar",
  pub: "bar",
  cocktail_bar: "bar",
  wine_bar: "winery",
  night_club: "club",
  winery: "winery",
  brewery: "brewery",
};

// Map Geoapify categories → our simplified type labels
const GEOAPIFY_TYPE_MAP: Record<string, string> = {
  "catering.bar": "bar",
  "catering.pub": "bar",
  "adult.nightclub": "club",
  "production.brewery": "brewery",
  "production.winery": "winery",
};

// Map legacy Overpass/OSM types
const OSM_TYPE_MAP: Record<string, string> = {
  bar: "bar", pub: "bar", nightclub: "club", music_venue: "venue",
  concert_hall: "venue", brewery: "brewery", winery: "winery",
  restaurant: "restaurant", arts_centre: "venue",
};

type DiscoverResult = {
  osm_id: string;
  name: string;
  type: string;
  city: string | null;
  address: string | null;
  website: string | null;
  phone: string | null;
  rating: number | null;
  review_count: number;
  live_music_tagged: boolean;
  already_in_pipeline: boolean;
  venue_profile_id: string | null;
  avg_rating: number | null;
  rating_count: number;
};

// Fetches every real venue account's name+city, keyed for matching against
// Discover Venues results. Has no dependency on the search itself (lat/lon,
// Google/Geoapify results), so callers should kick this off up front and run
// it concurrently with geocoding + the external place searches rather than
// waiting until results are in hand.
async function fetchStageReachProfileMap(viewerId: string): Promise<Map<string, string>> {
  const service = await createServiceClient();
  const { data: profiles, error } = await service
    .from("venue_profiles")
    .select("id, venue_name, city, user_id, hidden, visible_to_user_id")
    .not("venue_name", "is", null)
    .not("verified_at", "is", null);

  if (error) console.error("fetchStageReachProfileMap: venue_profiles lookup failed", error);

  if (!profiles || profiles.length === 0) return new Map();

  return new Map(
    profiles.filter((p) => canViewVenueProfile(p, viewerId)).map((p) => [normalizeMatchKey(p.venue_name as string, p.city), p.id as string])
  );
}

// Cross-checks a batch of Discover Venues results against an already-resolved
// map of real venue accounts, tags each with venue_profile_id when matched,
// and moves every match to the front. Discover Venues has no existing sort of
// its own today — results just render in whatever order Google/Geoapify/OSM
// returned them — so this is the first ranking rule the feature gets, not a
// change to one that already existed.
function applyStageReachMatches(
  results: DiscoverResult[],
  profileByKey: Map<string, string>,
  ratingsByProfileId: Map<string, { avg: number; count: number }>
): DiscoverResult[] {
  if (results.length === 0 || profileByKey.size === 0) return results;

  const tagged = results.map((r) => {
    const venueProfileId = profileByKey.get(normalizeMatchKey(r.name, r.city)) ?? null;
    const rating = venueProfileId ? ratingsByProfileId.get(venueProfileId) : undefined;
    return {
      ...r,
      venue_profile_id: venueProfileId,
      avg_rating: rating?.avg ?? null,
      rating_count: rating?.count ?? 0,
    };
  });

  return tagged.sort((a, b) => {
    if (!!a.venue_profile_id === !!b.venue_profile_id) return 0;
    return a.venue_profile_id ? -1 : 1;
  });
}

async function fetchVenueRatingsMap(): Promise<Map<string, { avg: number; count: number }>> {
  const service = await createServiceClient();
  const { data: rows, error } = await service
    .from("venue_artist_ratings")
    .select("venue_profile_id, artist_stars")
    .not("venue_rated_at", "is", null)
    .not("artist_rated_at", "is", null);

  if (error) {
    console.error("fetchVenueRatingsMap: failed", error);
    return new Map();
  }

  const starsByProfile = new Map<string, number[]>();
  for (const row of rows ?? []) {
    const list = starsByProfile.get(row.venue_profile_id as string) ?? [];
    list.push(row.artist_stars as number);
    starsByProfile.set(row.venue_profile_id as string, list);
  }

  const result = new Map<string, { avg: number; count: number }>();
  for (const [profileId, stars] of starsByProfile) {
    result.set(profileId, { avg: stars.reduce((a, b) => a + b, 0) / stars.length, count: stars.length });
  }
  return result;
}

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Kicked off now (no dependency on lat/lon or search results) so it runs
  // concurrently with geocoding and the Google/Geoapify searches below,
  // instead of stacking its latency on top of them.
  const profileMapPromise = fetchStageReachProfileMap(user.id);
  const ratingsMapPromise = fetchVenueRatingsMap();

  const { searchParams } = req.nextUrl;
  const cityParam = searchParams.get("city");
  const miles     = parseInt(searchParams.get("radius") ?? "25");
  const radiusMeters = Math.min(miles * 1609, 50000);

  const googleKey   = process.env.GOOGLE_PLACES_API_KEY?.trim();
  const geoapifyKey = process.env.GEOAPIFY_API_KEY?.trim();
  const foursquareKey = process.env.FOURSQUARE_API_KEY?.trim();

  // Support legacy lat/lon params so old clients don't break,
  // but prefer the new city-based approach (geocoding server-side).
  const nameParam = searchParams.get("name")?.trim() ?? "";
  let lat: number | null = null;
  let lon: number | null = null;
  const latParam = parseFloat(searchParams.get("lat") ?? "");
  const lonParam = parseFloat(searchParams.get("lon") ?? "");

  if (!isNaN(latParam) && !isNaN(lonParam)) {
    lat = latParam;
    lon = lonParam;
  } else if (cityParam) {
    const coords = await geocodeCity(cityParam, googleKey, geoapifyKey);
    if (!coords) {
      return NextResponse.json({ error: "Location not found — try a different city or zip." }, { status: 400 });
    }
    lat = coords.lat;
    lon = coords.lon;
  } else if (!nameParam) {
    return NextResponse.json({ error: "city, lat/lon, or name is required" }, { status: 400 });
  }

  // Load existing venue names for de-dupe
  const { data: existingVenues } = await supabase
    .from("venues")
    .select("id, name, contact_phone, website, address, city, type, manual_edit_fields")
    .eq("user_id", user.id);
  const existingNames = new Set((existingVenues ?? []).map((v: { name: string }) => v.name.toLowerCase().trim()));
  // Looser than the exact-name set above: also catches spelling differences
  // and same-phone matches against the artist's own pipeline.
  const pipelineIndex = buildPipelineIndex(existingVenues ?? []);

  // A venue name was typed — look it up directly by name instead of filtering
  // a location search's results, since a nearby search only returns ~20
  // places and would miss the venue in a busy area. Location (if given) only
  // biases the ranking; without one, the search isn't limited to an area.
  if (nameParam) {
    if (!googleKey) {
      return NextResponse.json({ error: "Name search unavailable right now." }, { status: 502 });
    }
    try {
      const coords = lat !== null && lon !== null ? { lat, lon } : null;
      const results = await searchByNameWithGoogle(nameParam, coords, radiusMeters, googleKey, existingNames);
      return NextResponse.json({ results: applyStageReachMatches(results, await profileMapPromise, await ratingsMapPromise) });
    } catch (err) {
      console.error("Google name search failed:", err);
      return NextResponse.json({ error: "Search unavailable — please try again." }, { status: 502 });
    }
  }

  if (lat === null || lon === null) {
    return NextResponse.json({ error: "city or lat/lon is required" }, { status: 400 });
  }

  // ── 1&2. Google Places + Geoapify, run together and merged ──────────────────
  // Google's primaryType filter is precise but strict — a search area often
  // only has a couple of places whose primaryType is exactly bar/pub/winery/
  // brewery, even though more real small venues exist nearby (Google just
  // ranks/categorizes them differently). Geoapify's broader category match
  // fills in that gap. Run both concurrently rather than treating Geoapify as
  // "only if Google totally fails" — dedupe by name, preferring Google's
  // richer data (ratings, live-music tag) when both find the same venue.
  // Foursquare is a third, optional source (small-town bars, wineries and
  // tasting rooms Google files differently). Its project is on the free plan
  // with no card, so running out of credit just makes this call fail — which
  // is swallowed below, leaving Google/Geoapify results untouched.
  const [googleSettled, geoapifySettled, foursquareSettled] = await Promise.allSettled([
    googleKey ? searchWithGoogle(lat, lon, radiusMeters, googleKey, existingNames) : Promise.resolve([]),
    geoapifyKey ? searchWithGeoapify(lat, lon, radiusMeters, geoapifyKey, existingNames) : Promise.resolve([]),
    foursquareKey ? searchWithFoursquare(lat, lon, radiusMeters, foursquareKey, existingNames) : Promise.resolve([]),
  ]);

  if (googleSettled.status === "rejected") console.error("Google Places search failed:", googleSettled.reason);
  if (geoapifySettled.status === "rejected") console.error("Geoapify search failed:", geoapifySettled.reason);
  if (foursquareSettled.status === "rejected") console.error("Foursquare search failed:", foursquareSettled.reason);

  const googleResults   = googleSettled.status === "fulfilled" ? googleSettled.value : [];
  const geoapifyResults = geoapifySettled.status === "fulfilled" ? geoapifySettled.value : [];
  const foursquareResults = foursquareSettled.status === "fulfilled" ? foursquareSettled.value : [];

  const seen = new Set<string>();
  const merged: DiscoverResult[] = [];
  for (const r of [...googleResults, ...geoapifyResults]) {
    const key = r.name.toLowerCase().trim();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(r);
  }
  // Foursquare goes last so Google's richer data wins, and uses a looser name
  // match since its spellings often differ slightly from Google's. A same
  // name or phone only counts as a duplicate when the two places don't have
  // clearly different street addresses (a second location is kept), and the
  // same address plus a shared distinctive name word also counts.
  for (const r of foursquareResults) {
    const loose = looseNameKey(r.name);
    const phone = phoneKey(r.phone);
    const duplicate = merged.some(
      (m) =>
        isSameBusinessByAddress(m, r) ||
        (!addressesConflict(m.address, r.address) &&
          (m.name.toLowerCase().trim() === r.name.toLowerCase().trim() ||
            (loose && looseNameKey(m.name) === loose) ||
            (phone && phoneKey(m.phone) === phone)))
    );
    if (!duplicate) merged.push(r);
  }
  // A result that is really a venue the artist already has is hidden by the
  // screen; but if it knows a detail the saved venue lacks (website, phone,
  // address…), fill in just the blanks — never overwrite anything.
  const fills: PromiseLike<unknown>[] = [];
  for (const r of merged) {
    const saved = findPipelineMatch(pipelineIndex, r.name, r.phone, r.address);
    if (!saved) continue;
    r.already_in_pipeline = true;
    const patch = blanksToFill(saved, r);
    if (saved.id && Object.keys(patch).length > 0) {
      fills.push(supabase.from("venues").update(patch).eq("id", saved.id).eq("user_id", user.id));
    }
  }
  if (fills.length > 0) {
    const settled = await Promise.allSettled(fills);
    for (const f of settled) if (f.status === "rejected") console.error("discover: filling saved venue details failed", f.reason);
  }

  // Only places with a website or phone (or a StageReach account) are shown —
  // an artist can't pitch a venue they have no way to reach.
  if (merged.length > 0) {
    const matched = applyStageReachMatches(merged, await profileMapPromise, await ratingsMapPromise);
    return NextResponse.json({ results: matched.filter(hasContactInfo) });
  }

  // ── 3. Overpass fallback — only if both of the above came up empty ─────────
  try {
    const results = await searchWithOverpass(lat, lon, radiusMeters, existingNames);
    const matched = applyStageReachMatches(results, await profileMapPromise, await ratingsMapPromise);
    return NextResponse.json({ results: matched.filter(hasContactInfo) });
  } catch {
    return NextResponse.json({ error: "Search unavailable — please try again." }, { status: 502 });
  }
}

// ── Google Places Nearby Search ──────────────────────────────────────────────
// Deliberately a single combined call (not one pass per venue type) — halves
// the number of billable API calls per search, doubling how many free
// searches the account gets before any cost kicks in.
async function searchWithGoogle(
  lat: number,
  lon: number,
  radiusMeters: number,
  apiKey: string,
  existingNames: Set<string>,
): Promise<DiscoverResult[]> {
  const fieldMask = [
    "places.id",
    "places.displayName",
    "places.formattedAddress",
    "places.types",
    "places.primaryType",
    "places.websiteUri",
    "places.nationalPhoneNumber",
    "places.rating",
    "places.userRatingCount",
  ].join(",");

  const headers = {
    "Content-Type": "application/json",
    "X-Goog-Api-Key": apiKey,
    "X-Goog-FieldMask": fieldMask,
  };

  const locationRestriction = {
    circle: {
      center: { latitude: lat, longitude: lon },
      radius: radiusMeters,
    },
  };

  // Small, informal venues only — the kind a musician can walk into and
  // pitch for a regular gig slot. No concert_hall/event_venue/
  // performing_arts_theater — those surfaced universities and city park
  // amphitheaters when tried, which book through a different channel.
  const includedTypes = ["bar", "night_club", "winery", "brewery"];

  const res = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
    method: "POST",
    headers,
    body: JSON.stringify({ locationRestriction, includedTypes, maxResultCount: 20 }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Google Places error ${res.status}: ${err.slice(0, 300)}`);
  }

  const data = await res.json();
  const seen = new Set<string>();
  const results: DiscoverResult[] = [];

  for (const place of data.places ?? []) {
    const name: string = place.displayName?.text ?? "";
    if (!name || seen.has(place.id)) continue;
    seen.add(place.id);

    // Filter on primaryType, not the full `types` array — a restaurant,
    // hotel, bowling alley, or arcade that happens to serve alcohol still
    // carries "bar" somewhere in `types`, but its primaryType correctly
    // says what it actually is. Skip anything whose primaryType isn't
    // itself one of our small-venue categories.
    const primaryType: string = place.primaryType ?? "";
    const mappedType = GOOGLE_TYPE_MAP[primaryType];
    if (!mappedType) continue;

    results.push(placeToResult(place, name, mappedType, existingNames));
  }

  return results;
}

// Shared by the nearby search and the by-name search so both shape a Google
// place into a DiscoverResult identically.
function placeToResult(
  place: {
    id: string;
    types?: string[];
    formattedAddress?: string;
    websiteUri?: string;
    nationalPhoneNumber?: string;
    rating?: number;
    userRatingCount?: number;
  },
  name: string,
  mappedType: string,
  existingNames: Set<string>,
): DiscoverResult {
  const placeTypes: string[] = place.types ?? [];

  // Extract city: Google address is "street, city, STATE zip, USA"
  const fullAddress: string = place.formattedAddress ?? "";
  const addrWithoutCountry = fullAddress.replace(/, USA$/, "");
  const addrParts = addrWithoutCountry.split(", ");
  const city = addrParts.length >= 2 ? addrParts[addrParts.length - 2] : null;

  return {
    osm_id: place.id,
    name,
    type: mappedType,
    city,
    address: fullAddress || null,
    website: place.websiteUri || null,
    phone: place.nationalPhoneNumber || null,
    rating: typeof place.rating === "number" ? place.rating : null,
    review_count: place.userRatingCount ?? 0,
    live_music_tagged: placeTypes.includes("live_music_venue"),
    already_in_pipeline: existingNames.has(name.toLowerCase().trim()),
    venue_profile_id: null,
    avg_rating: null,
    rating_count: 0,
  };
}

// ── Google Places Text Search (by venue name) ───────────────────────────────
// Unlike the nearby search, this deliberately doesn't require the place's
// primaryType to be a bar/club/winery/brewery: someone searching a specific
// name knows what they're looking for, and anything outside those categories
// just shows as a generic "Event Venue".
async function searchByNameWithGoogle(
  name: string,
  coords: { lat: number; lon: number } | null,
  radiusMeters: number,
  apiKey: string,
  existingNames: Set<string>,
): Promise<DiscoverResult[]> {
  const fieldMask = [
    "places.id",
    "places.displayName",
    "places.formattedAddress",
    "places.types",
    "places.primaryType",
    "places.websiteUri",
    "places.nationalPhoneNumber",
    "places.rating",
    "places.userRatingCount",
  ].join(",");

  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": fieldMask,
    },
    body: JSON.stringify({
      textQuery: name,
      maxResultCount: 10,
      ...(coords && {
        locationBias: {
          circle: { center: { latitude: coords.lat, longitude: coords.lon }, radius: radiusMeters },
        },
      }),
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Google Places text search error ${res.status}: ${err.slice(0, 300)}`);
  }

  const data = await res.json();
  const results: DiscoverResult[] = [];
  for (const place of data.places ?? []) {
    const displayName: string = place.displayName?.text ?? "";
    if (!displayName) continue;
    results.push(placeToResult(place, displayName, GOOGLE_TYPE_MAP[place.primaryType ?? ""] ?? "venue", existingNames));
  }
  return results;
}

// ── Geoapify Places search ───────────────────────────────────────────────────
async function searchWithGeoapify(
  lat: number,
  lon: number,
  radiusMeters: number,
  apiKey: string,
  existingNames: Set<string>,
): Promise<DiscoverResult[]> {
  const categories = [
    "catering.bar",
    "catering.pub",
    "adult.nightclub",
    "production.brewery",
    "production.winery",
  ].join(",");

  const url = `https://api.geoapify.com/v2/places?categories=${categories}&filter=circle:${lon},${lat},${radiusMeters}&limit=50&apiKey=${apiKey}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Geoapify places error ${res.status}: ${err.slice(0, 300)}`);
  }

  const data = await res.json();
  const seen = new Set<string>();
  const results: DiscoverResult[] = [];

  for (const feature of data.features ?? []) {
    const p = feature.properties ?? {};
    const name: string = p.name ?? "";
    if (!name || seen.has(p.place_id)) continue;
    seen.add(p.place_id);

    const cats: string[] = p.categories ?? [];
    let mappedType = "venue";
    for (const c of cats) {
      if (GEOAPIFY_TYPE_MAP[c]) { mappedType = GEOAPIFY_TYPE_MAP[c]; break; }
    }

    results.push({
      osm_id: p.place_id ?? `${p.lat},${p.lon}`,
      name,
      type: mappedType,
      city: p.city ?? p.town ?? p.village ?? null,
      address: p.formatted ?? p.address_line1 ?? null,
      website: p.website ?? null,
      phone: p.phone ?? p.contact?.phone ?? null,
      rating: null,
      review_count: 0,
      live_music_tagged: false,
      already_in_pipeline: existingNames.has(name.toLowerCase().trim()),
      venue_profile_id: null,
      avg_rating: null,
      rating_count: 0,
    });
  }

  return results.slice(0, 80);
}

// ── OpenStreetMap Overpass fallback ──────────────────────────────────────────
async function searchWithOverpass(
  lat: number,
  lon: number,
  radiusMeters: number,
  existingNames: Set<string>,
): Promise<DiscoverResult[]> {
  // Cast a wider net: live music tags + common venue amenities
  const tags = [
    `node["live_music"="yes"]`,
    `way["live_music"="yes"]`,
    `node["amenity"="music_venue"]`,
    `way["amenity"="music_venue"]`,
    `node["amenity"="nightclub"]`,
    `way["amenity"="nightclub"]`,
    `node["amenity"="concert_hall"]`,
    `way["amenity"="concert_hall"]`,
    `node["amenity"="bar"]`,
    `way["amenity"="bar"]`,
    `node["amenity"="pub"]`,
    `way["amenity"="pub"]`,
    `node["craft"="brewery"]`,
    `way["craft"="brewery"]`,
    `node["craft"="winery"]`,
    `way["craft"="winery"]`,
  ].map((c) => `${c}(around:${radiusMeters},${lat},${lon});`);

  const query = `[out:json][timeout:12];\n(\n${tags.join("\n")}\n);\nout body center;`;
  const encoded = `data=${encodeURIComponent(query)}`;

  const MIRRORS = [
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass-api.de/api/interpreter",
  ];

  let opData: { elements?: unknown[] } | null = null;
  for (const mirror of MIRRORS) {
    try {
      const r = await fetch(mirror, {
        method: "POST",
        body: encoded,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        signal: AbortSignal.timeout(10000),
      });
      if (r.ok) { opData = await r.json(); break; }
    } catch { /* try next */ }
  }

  if (!opData) throw new Error("Overpass unavailable");

  const seen = new Set<string>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (opData.elements ?? []).filter((el: any) => {
    const name = el.tags?.name;
    if (!name) return false;
    const key = name.toLowerCase().trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  }).map((el: any) => {
    const tags = el.tags ?? {};
    const amenity = tags.amenity || tags.craft || "";
    const type = OSM_TYPE_MAP[amenity] ?? "venue";
    const city2 = tags["addr:city"] || tags["addr:town"] || tags["addr:village"] || null;
    const street = tags["addr:street"]
      ? `${tags["addr:housenumber"] ? tags["addr:housenumber"] + " " : ""}${tags["addr:street"]}`
      : null;
    const address = street ? `${street}${city2 ? ", " + city2 : ""}` : null;
    return {
      osm_id: String(el.id),
      name: tags.name,
      type,
      city: city2,
      address,
      website: tags.website || tags["contact:website"] || null,
      phone: tags.phone || tags["contact:phone"] || null,
      rating: null,
      review_count: 0,
      live_music_tagged: !!tags.live_music,
      already_in_pipeline: existingNames.has(tags.name.toLowerCase().trim()),
      venue_profile_id: null,
      avg_rating: null,
      rating_count: 0,
    };
  }).slice(0, 80);
}
