# Artist introductions to venues: design (approved 2026-12-23)

## Why
Artists should be able to reach a venue inside StageReach without being able to flood it.

## Behavior
- On a venue's StageReach page an artist can send one introduction: text only, up to 2,000 characters.
- The venue gets the usual bell, phone and email alerts, and sees it marked as an introduction.
- A reply from the venue opens normal two-way messaging. The reply is the confirmation.
- Until then the artist sees "Waiting for a reply" and cannot send anything else, ever.
- No decline notice. The venue can ignore it or use the existing Block button.
- Only verified venue accounts can receive introductions. Hidden venues stay hidden.
- Conversations that venues started are unchanged.

## Non-goals
Venues not on StageReach (email pitches cover them), a separate Accept button, retries.

## Approaches
1. A reply opens the conversation (chosen): no extra step, matches the request.
2. A separate Accept button: more explicit, but an extra tap and a second state to manage.

## Builder's calls
- "One introduction" is claimed atomically in the database so two quick sends cannot both get through.
- The artist's pipeline page for a linked venue gets a link to the venue's StageReach page, so the button can be found.
