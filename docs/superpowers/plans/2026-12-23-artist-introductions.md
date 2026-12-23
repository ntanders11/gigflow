# Artist Introductions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An artist can send a verified venue one introduction; a venue reply opens two-way messaging.

**Architecture:** Reuse `conversations`/`messages`. A conversation is open once it holds any venue message. Before that, the artist gets one text message, claimed atomically through a new `conversations.intro_sent_at` column and enforced inside `sendMessage`, so every route obeys it.

**Tech Stack:** Next.js App Router, Supabase (service-role routes), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-23-artist-introductions-design.md`

## Global Constraints

- One introduction per artist per venue, ever. Text only, up to `MAX_BODY_LENGTH` (2000).
- A venue reply is the only confirmation. No Accept or Decline.
- Only venues with `verified_at` set receive introductions; `canViewVenueProfile` must pass.
- Venue-started conversations behave as before.
- Copy: "Send an introduction", "Waiting for a reply", "Introduction from <name>".
- Migration 047 must be run by Taylor in Supabase before this is merged to main.

## Review Focus

1. Two quick sends (double tap, two tabs): exactly one introduction is saved (Task 2).
2. A blank introduction, or one that fails to save, does not use up the artist's one chance (Task 2).
3. An artist tries to attach a file before the reply: refused, including the upload-link route (Tasks 1, 2).
4. The venue opened an empty conversation earlier: the artist's one introduction still works, and only one (Task 1).
5. The venue blocked the artist: the artist sees "You can't send messages", not an input box (Tasks 1, 3).

---

### Task 1: Rules and database column

**Files:**
- Create: `supabase/migrations/047_artist_introductions.sql`
- Modify: `lib/messages/rules.ts`, `lib/messages/rules.test.ts`

**Interfaces (Produces):**
- `type IntroState = "not_started" | "waiting" | "open"`
- `introState(hasVenueMessage: boolean, hasArtistMessage: boolean): IntroState`
- `artistSendError(state: IntroState, hasAttachment: boolean): string | null`
- column `public.conversations.intro_sent_at timestamptz` (nullable)

- [ ] **Step 1: Write failing tests** in `rules.test.ts`

```ts
it("works out where an introduction stands", () => {
  expect(introState(false, false)).toBe("not_started"); // includes an empty venue-opened thread
  expect(introState(false, true)).toBe("waiting");
  expect(introState(true, false)).toBe("open");
  expect(introState(true, true)).toBe("open");
});
it("limits the artist until the venue replies", () => {
  expect(artistSendError("not_started", false)).toBeNull();
  expect(artistSendError("not_started", true)).toBe("You can attach files once the venue replies.");
  expect(artistSendError("waiting", false)).toBe("Waiting for a reply. You can send more once the venue answers.");
  expect(artistSendError("open", true)).toBeNull();
});
```

- [ ] **Step 2:** `npm test` fails: `introState` not exported.
- [ ] **Step 3:** Implement both in `rules.ts`. Write the migration: `alter table public.conversations add column intro_sent_at timestamptz;` (altering a table, so no grants; no inline comments, they confuse the Supabase editor).
- [ ] **Step 4:** `npm test` passes.
- [ ] **Step 5:** Commit `feat: rules for artist introductions`.

### Task 2: Server

**Files:**
- Modify: `lib/messages/send.ts`, `app/api/messages/conversations/route.ts`, `app/api/messages/conversations/[id]/attachments/route.ts`, `lib/messages/threads.ts`, `lib/messages/notify.ts`, `lib/email/message-notifications.ts`, `types/index.ts`
- Create: `lib/messages/intro.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces: `loadIntroState(service, conversationId): Promise<IntroState>` in `intro.ts`; `ThreadView.intro: IntroState`; `POST /api/messages/conversations` accepts `{ venue_profile_id, body }` from an artist and returns `{ id }`.

- [ ] **Step 1:** `loadIntroState` uses one count query per sender type (never the 500-message window).
- [ ] **Step 2:** In `sendMessage`, after the block check and text validation, when the sender is an artist and state is not `open`: return `artistSendError` (403) if any; then claim with `update({ intro_sent_at }).eq("id", …).is("intro_sent_at", null).select("id")`. No row returned means 403 with the "Waiting for a reply" text. If the message insert then fails, set `intro_sent_at` back to null.
- [ ] **Step 3:** Attachments route: for an artist, refuse with `artistSendError(state, true)` (403).
- [ ] **Step 4:** Conversations `POST`: keep the venue branch. Artist branch: require non-empty `body` (400, checked before creating anything); load the venue by id with `user_id, venue_name, verified_at, hidden, visible_to_user_id`; answer 404 "That venue can't receive introductions." unless it has a name, is verified and `canViewVenueProfile(venue, user.id)`; find or create the conversation (same 23505 handling); call `sendMessage`. No attachment is passed.
- [ ] **Step 5:** `buildThread` sets `intro`. `notifyNewMessage` takes `isIntro: boolean`; when true the bell title is `Introduction from <name>` and the email subject is `<name> sent you an introduction on StageReach`, body ending "Reply to start chatting." The email opt-out still applies.
- [ ] **Step 6:** `npm test`, `npx tsc --noEmit`, `npm run build` all pass.
- [ ] **Step 7:** Commit `feat: server support for artist introductions`.

### Task 3: Screens and notes

**Files:**
- Create: `components/messages/IntroduceToVenue.tsx`
- Modify: `app/venues/profile/[id]/page.tsx`, `components/messages/MessagesView.tsx`, `components/venue/VenueDetail.tsx`, `CLAUDE.md`, `CHANGELOG.md`, `SESSION_LOG.md`

**Interfaces (Consumes):** Task 2's POST, `ThreadView.intro`, `loadIntroState`.
**Produces:** `IntroduceToVenue({ venueProfileId: string, venueName: string, state: IntroState, conversationId: string | null })`

- [ ] **Step 1:** Component: `not_started` shows "Send an introduction", which opens a text box (maxLength `MAX_BODY_LENGTH`) with "You get one introduction. You can send more once they reply." and a Send button disabled while sending or blank; success goes to `/messages?c=<id>`. `waiting` shows "Waiting for a reply" linking to the thread. `open` shows "Message" linking to the thread. Style like `MessageArtistButton`.
- [ ] **Step 2:** Venue page renders it only when the viewer is an artist (`getParticipant`), the venue is verified, and the conversation is not blocked. A blocked one shows "You can't send messages in this conversation."
- [ ] **Step 3:** `MessagesView`: artist with `waiting` sees "Waiting for a reply" instead of the input (the blocked message wins); artist with `not_started` has no paperclip; venue with `waiting` sees "Introduction. Reply to start chatting." above the input. Artist empty-list text: "Send an introduction from a venue's StageReach page, or wait for a venue to message you."
- [ ] **Step 4:** `VenueDetail`: beside the "On StageReach" badge, a "View their page" link to `/venues/profile/<venue_profile_id>`.
- [ ] **Step 5:** Update the messaging paragraph in `CLAUDE.md` (it says only venues can start), add a `CHANGELOG.md` entry, and a `SESSION_LOG.md` entry covering this decision, the Dec 9 database outage and the Dec 22 Gmail permission fix.
- [ ] **Step 6:** `npm test`, `npx tsc --noEmit`, `npm run build` pass; commit `feat: artists can introduce themselves to venues`.

### After merge approval (Taylor)

- [ ] Run migration 047, then push. Live check with the hidden test venue: send an introduction, confirm a second is refused, reply, confirm both can message. The test venue must be verified and visible to the artist used.
