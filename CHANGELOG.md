# StageReach Changelog

## 2026-12-23
- [Feature] Artists can send a venue on StageReach one introduction. If the venue replies, you can both message freely; until then nothing more can be sent. Artists with that venue in their pipeline also get a "View their page" link.

## 2026-11-13
- [Feature] "Forgot password?" on the sign-in page for artists and venues: enter your email, get a link, choose a new password. Added because there was no way to recover a password (first needed when Clementine's staff changed).

## 2026-11-03
- [Feature] Videos under Video & Music Samples can be dragged into a new order (grab the ⋮⋮ grip). The one on top is your promo, linked in automatic follow-ups. Adding a first video says so right in the add box.
- [Change] The profile page now says plainly that the first video under Video & Music Samples is your promo and is linked automatically in automatic follow-ups (a note above the list, a "Promo · sent in follow-ups" tag on the first video, and a line in the follow-ups box).
- [Fix] Automatic follow-ups now use the video you added under "video samples" (your promo) before the YouTube link in your social links, and the link no longer carries YouTube's tracking tail.
- [Change] Discover Venues now hides places that have no website and no phone number (unless they're a real StageReach account), since there'd be no way to reach them. Roughly a third of OpenStreetMap-based results were affected in a test.
- [Fix] Discover Venues also treats a result as a duplicate when it has the same street address and a similar name as a venue you already have (or one already in the results), as a backup for places with no phone number. Two places with clearly different street addresses are always kept separate, so a business's second location is never hidden.
- [Feature] When Discover Venues finds a place you already have saved and it knows a detail yours is missing (website, phone, address, city, type), it fills in just the blank. It never overwrites anything you typed, and it leaves alone any detail you've ever edited yourself, even if you cleared it on purpose.
- [Fix] Discover Venues now recognizes venues you already have even when the spelling differs slightly (or the phone number matches), so they land in "already in your pipeline" instead of showing up again as new.
- [Feature] Discover Venues now also searches Foursquare, which finds extra small-town bars, wineries and tasting rooms Google misses. Only drinking spots with a phone or website are shown; there's no live-music badge for these.
- [Change] Saved Gmail/Outlook connection details are now scrambled in the database, so a copy of the database alone can't be used to send email as an artist. Nobody is disconnected.
- [Change] The default follow-up message now says "my earlier email" instead of "my email from last week", so it reads right for older leads.
- [Feature] Automatic follow-ups now add "Hear it for yourself: <video link>" above the signature, using each artist's own YouTube/video link from their own profile. Artists with no video set get nothing extra.

## 2026-10-27
- [Change] A venue's reply now shows the first couple of lines of what they wrote, in the "replied" notification and the venue's history, so you can tell where things stand without opening your email.
- [Feature] Outlook inbox check now spots bounced emails: the venue gets a red "Email bounced" tag and automatic/batch follow-ups skip it until you change its contact email (or clear the tag). Part of the opt-in reply detection, which is still switched off until its setup is done.
- [Feature] When a venue's reply says things like "not booking until January" or "try us next spring", the reply notification suggests a reminder date and opens the "Remind me later" window pre-filled — you just tap save. Nothing moves on its own.

## 2026-10-22 (Outlook reply detection)
- [Feature] Optional reply detection for Outlook: once a day (or when you tap "Check for replies now"), StageReach looks for replies from venues in your pipeline, moves them to Responded, and sends you a notification. It only reads who a message is from and its subject line, never the message itself. Off by default; turn it on from your profile page.

## 2026-10-22 (reminder returns venue to Contacted)
- [Change] When a "Remind me later" date arrives, a venue that is still Dormant now moves back to Contacted automatically, along with the notification.

## 2026-10-22 (remind me later)
- [Feature] "Remind me later" on every venue: set a date (quick choices like January or Spring) and a note, the venue moves to Dormant, and on that day you get a notification and phone alert. Reminders also show in a new Reminders section on the Overview, and the Log Reply window has a "They said not now" option.

## 2026-10-18 (venue calendar button easier to find)
- [Change] The venue Overview has a card pointing to the "Add to my calendar" button, which sits directly under the month grid on the Calendar page.

## 2026-10-16 (error log)
- [Feature] StageReach now keeps its own error log. Crashes and unexpected errors, on the server and in people's browsers, are recorded (repeats are counted, not duplicated), and people who hit a crash see a friendly "Something went wrong — Try again" screen instead of a blank page.

## 2026-10-16 (automatic follow-ups on)
- [Change] The automatic follow-up emails are now switched on for artists who opt in from their profile page: one follow-up, up to 10 a day, to venues contacted 5 to 60 days ago with no reply. Nobody is opted in by default.

## 2026-10-16 (pipeline sideways shift)
- [Fix] On the desktop Pipeline page, the stage labels (Contacted, Responded…) now scroll sideways together with the columns, and the page itself no longer shifts off to the side.

## 2026-10-16 (automatic follow-up controls)
- [Feature] Artists now have an "Automatic follow-ups" switch (off by default) and can edit the follow-up message on their profile page. When the job is turned on, only artists who opted in get follow-ups, venues contacted more than 60 days ago are skipped, and each artist sends at most 10 a day.

## 2026-10-16 (follow-up daily cap)
- [Change] Prepared the automatic follow-up emails for a safe launch: each artist's batch is capped at 10 per day (oldest first), and skipped if their email isn't connected. The automatic follow-ups are still switched off.

## 2026-10-16 (reminders follow time zones)
- [Change] The "gig today" reminder now works out "today" in the gig's own time zone and waits until the local morning, instead of using one fixed time for everyone.

## 2026-10-16 (time zones)
- [Feature] Artists and venues can now choose their time zone on their profile page. Calendar feeds show each gig at the venue's local time instead of always Pacific time. Existing accounts stay on Pacific until changed.

## 2026-10-16 (signup captcha)
- [Feature] Artist and venue signup now include a Cloudflare "I'm not a robot" check to keep bots from creating fake accounts. It switches on once the keys are added in Vercel and Supabase.

## 2026-10-16 (email must be connected)
- [Change] Artists can no longer send pitch or follow-up emails until they connect Gmail or Outlook. Previously unconnected artists sent through StageReach's shared sender, which has a ~100-per-day limit for everyone combined. The send screens now show a "Connect your email to send" notice and a disabled Send button, and a batch stops immediately instead of failing one venue at a time.

## 2026-10-16 (ink-saver flyer)
- [Change] The printable flyer now defaults to an ink-saver version — a plain white page with the StageReach name in dark text instead of the black logo banner, using about 63% less ink. The full-color version is still one click away on the flyer page.

## 2026-10-16 (printable flyer for venues)
- [Feature] Venues can print a ready-made flyer — "Sign up on StageReach" with the QR code and stagereach.app — straight from the "Share with artists" card on their profile page (the "Print flyer" button). It's one US Letter page.

## 2026-10-16 (QR code for venues)
- [Feature] Venues now have a "Share with artists" card on their profile page with a QR code they can download and put on a flyer, a sign, or at the bar. Scanning it opens stagereach.app, where artists can sign up for free.

## 2026-10-16 (times start at 7 PM)
- [Fix] The venue's "Request to Book" form started with blank times, so you had to set the hour, minutes, and AM/PM yourself. It now starts at 7:00 PM to 9:00 PM like the gig forms, so you only change the numbers. All the time boxes now share the same starting time.

## 2026-10-16 (artist signup is open)
- [Change] Removed the beta invite code from artist signup — anyone can now create an artist account with just an email and password, same as venues. Old invite links still work; the code is just ignored.

## 2026-10-16 (artist messages easier to find)
- [Change] Messages was hard to find on the artist side. On desktop there's now a Messages tab in the top bar (with a count of unread messages). On phones there's a small envelope icon beside the notification bell, also with the unread count. The phone's bottom bar stays at five tabs.

## 2026-10-16 (promo photos removed)
- [Change] Took out the promo photos feature (added the same day) — the photo files turned out to be too large to handle for now. Nothing had been uploaded, and artists' profiles and venues' calendars are back to how they were.

## 2026-10-15 (private artist calendar links)
- [Fix] An artist's calendar subscription link was built from their account ID, which is also in their public profile address, so anyone with the profile link could read their gig list. Each artist now has a private random code in their link instead. Old links stop working, so anyone subscribed needs to re-subscribe from the Calendar page.

## 2026-10-15 (venue calendar subscription)
- [Feature] Venues can now add their accepted bookings to Apple, Google or Outlook calendar from their Calendar page, with the same one-tap pop-up artists have. Each venue gets a private link that can't be guessed from their public profile. The page heading also now says "Calendar" to match its tab.

## 2026-10-15 (feedback box)
- [Feature] Artist and venue profile pages now have a "Do you have feedback?" box. What people type is saved so it can be reviewed at the start of each working session instead of getting lost in texts and DMs.

## 2026-10-15 (add to phone tip)
- [Feature] The last step of artist setup and of venue setup now shows step-by-step instructions for adding StageReach to your phone's home screen (different steps for iPhone and Android). It only appears on phones, and not once the app is already installed. On iPhone it also explains that this is the only way to get alerts.

## 2026-10-15 (nudge artists to connect email)
- [Change] Found that artists who signed up before email connecting existed (and one who skipped it) were still sending through StageReach's shared address, which hit Resend's daily cap of about 100. Sent those four artists a bell notification asking them to connect Gmail or Outlook from their profile. Added a `connect_email_reminder` notification type for this (migration 031).

## 2026-10-07 (one Connect email button)
- [Change] On the Artist Profile page, the two separate Gmail and Outlook rows under Connected Accounts are now one "Connect email" button that opens a small pop-up to pick Gmail or Outlook. You connect one account at a time; once connected, it shows as a single row with Disconnect.

## 2026-10-06 (bell alignment)
- [Fix] On phones, the notification bell sat a little lower than the page heading and its button (like "Overview" and "Pipeline"). It's now level with them. Pages with a taller or shorter header row can still be a few pixels off.

## 2026-10-06 (gig reminders actually run now)
- [Fix] The morning gig-day reminder (a bell and phone alert for you and, if they're on StageReach, the venue) was set up but had never actually run — the daily scheduler was being turned away by two different checks. It's fixed: reminders go out around 8 AM Pacific on the day of each gig, once per gig.
- [Note] The automated follow-up emails have the same problem and are still switched off on purpose, because turning them on would immediately email every venue that's waiting on a follow-up. They need a daily cap first.

## 2026-10-06 (one calendar button)
- [Change] The Booking Calendar page had two separate blocks for adding your gigs to your phone's calendar (an iCloud-only button at the top and a copy-the-link box lower down) that did the same thing. They're now one "Add to my calendar" button below the calendar. Tapping it opens a small pop-up with Apple Calendar, Google Calendar, Outlook, and "Copy link" for anything else, plus a note that Google and Outlook can take a few hours to show new gigs.

## 2026-10-06 (envelope icon)
- [Change] The venue phone bar's Messages tab now has a plain envelope outline (drawn as a shape, so it looks the same on every phone) instead of the ring. It's gray like the other tabs and turns gold when you're on Messages.

## 2026-10-06 (bell and top-of-screen fade)
- [Fix] On iPhone (when running from the Home Screen), page headings and the notification bell looked faded at the top because iOS draws a soft shadow under the clock and they sat inside it. Content now starts a little lower on phones so it clears the shadow.
- [Change] The phone notification bell is brighter and easier to see: a cream bell on a lighter circle with a visible edge and shadow, and a slightly bigger unread badge. Artists and venues share the same bell.

## 2026-10-06 (phone zoom fix)
- [Fix] On iPhone, tapping a text box (like the email box on the login screen) made Safari zoom the page in, and it could stay zoomed after logging in — so screens looked shifted and cut off at the edges. Text boxes are now big enough on phones that Safari doesn't zoom. Desktop looks the same as before.

## 2026-10-06 (artist tabs match phone and venue)
- [Change] The artist desktop top bar now looks like the venue one — logo and tabs on the left, My Profile and the bell on the right — and uses the same five tabs as the phone: Overview, Pipeline, Calendar, Invoices and Profile. Discover is still the toggle on Pipeline, Import is on the Dashboard, and Messages is on the Dashboard card and the bell. Sign out is at the bottom of the profile page.

## 2026-10-06 (tab names)
- [Change] Tab names are now more consistent: the venue side now says "Discover" (was "Discover Artists") and "Calendar" (was "Bookings", the same page), on both desktop and phone. The first tab (and the page heading) says "Overview" on both the artist and venue sides, desktop and phone — the venue's tab used to say "Dashboard".
- [Change] The venue phone bar's Messages tab icon is now a plain ring (the same one the artist's Pipeline tab uses) instead of a letter symbol, which showed up as a colorful emoji on iPhone.

## 2026-10-06 (no back arrow on artist profiles for venues)
- [Change] Removed the back arrow that sat under the tabs when a venue looks at an artist's profile — the tabs are the way back.

## 2026-10-06 (artist top tabs)
- [Change] On desktop, artists now get a row of tabs across the top (Overview, Pipeline, Discover Venues, Outreach, Booking Calendar, Invoices, Messages) like venues do, instead of the left sidebar. Messages is now reachable from it, with an unread count. Your photo and name sit at the far right and open a small menu with My Artist Profile and Sign out. Phones are unchanged.

## 2026-10-06 (venue tabs on artist profiles)
- [Change] When a venue looks at an artist's profile, it now sees its usual tabs at the top (Dashboard, Discover Artists, Bookings, Invoices, Messages, My Profile) — on phones, the bottom tab bar — instead of a bare logo bar. The back arrow is kept and now returns to the page you came from.

## 2026-10-06 (PDF previews in messages)
- [Feature] PDFs sent in messages now show a small picture of the first page right in the conversation, like pictures already did, so a stage plot or parking map can be seen without opening it. Tapping it still opens the full PDF. If a preview can't be drawn, it shows the plain file name and size instead.

## 2026-10-06 (messaging)
- [Feature] Venues and artists can now message each other inside StageReach. A venue starts a conversation from an artist's profile (artists can reply but not start one, so venues aren't spammed), and either side can attach one image or PDF (stage plots, parking maps, rider sheets — up to 10 MB). There's an unread badge, a Messages page for each side, and block and report options.
- [Change] On phones, the venue bottom bar now has Messages in place of Invoices; invoices are reached from the Dashboard card.
- [Feature] A new "Email me about new messages" switch on both profile pages turns off the email only — in-app and phone alerts stay on.
- [Fix] Day-of gig reminders weren't showing in the notification bell (the database rejected that notification type); fixed alongside the messaging changes.

## 2026-10-06 (homepage upgrade)
- [Change] The public homepage now has a proper look: a stronger headline, three "save time / stay organized / get booked and paid" sections, a grid of everything StageReach does, separate sections for artists and venues, and a "now in beta" call to action. The Google account explanation and Privacy/Terms links are still there. Customer quotes and venue counts were deliberately left out until there are real ones.

## 2026-09-30 (fix venue name search)
- [Fix] Searching for a venue by name in Discover Venues did nothing unless you also typed a location, and could miss venues in busy areas. It now looks the venue up directly by name, with or without a location, and tells you if both boxes are empty.

## 2026-09-30 (venue equipment checklist)
- [Feature] Venues can now tick off the gear they provide (PA, sound engineer, mics, monitors, lighting, drum kit, amps, keys, riser), say what artists should bring, and add other stage notes — during signup and later on their profile. It all shows on the venue's public profile so artists know what to expect before booking.

## 2026-09-30 (public homepage for Google verification)
- [Fix] Google's reviewer bounced the Gmail verification because stagereach.app just sent logged-out visitors to a login form. There's now a real public homepage explaining what StageReach does for artists and venues, how it uses your Google account (send-only, never reads your inbox), with sign-in/sign-up buttons and Privacy/Terms links. Logged-in users still land on their dashboard.
- [Change] Privacy Policy now includes Google's required "Limited Use" statement and states plainly that the Gmail permission can't read your inbox.

## 2026-09-25 (duplicate a gig date)
- [Feature] Added a "Duplicate" button next to Edit on every gig. For a recurring booking at the same venue, duplicate the old date instead of re-entering the time and notes from scratch — just pick the new date and save.

## 2026-09-25 (mobile nav: 5 tabs + notifications moved to a corner icon)
- [Change] Artist mobile bottom bar was down to 6 tabs plus the notification bell all squeezed into one row. Trimmed to a clean 5 (Overview, Pipeline, Calendar, Invoices, Profile) and moved the bell to a small icon in the top-right corner of every screen instead — same treatment applied to the venue side for consistency.
- [Change] Discover Venues no longer has its own tab — it's now a toggle right at the top of Pipeline ("My Pipeline" / "Discover New Venues"), since searching for venues and adding them to your pipeline are really one workflow.

## 2026-09-25 (fix invoices not marking as paid — real root cause)
- [Fix] The first fix (matching Stripe's payment confirmation to the right invoice) wasn't the whole story — a second test invoice still didn't update automatically. Turned out Stripe's payment notifications were being redirected to the login page before they ever reached the app, since that address was never told to skip the login check the way a real webhook needs to be. Fixed — auto-mark-as-paid should now work for real going forward.

## 2026-09-25 (edit home region + venue name search)
- [Fix] Your home city/zip/search radius could only ever be set once, during signup — there was no way to go back and fix it if you skipped or mistyped something. Added a "Home Region" section to the Artist Profile page so it's editable any time.
- [Feature] Discover Venues now has an optional "Venue Name" field to narrow results down to a specific venue within the area you've already searched.

## 2026-09-25 (security fix: invite codes table exposed)
- [Fix] Supabase's security scanner flagged that the beta invite-codes table had never had its access lock turned on — meaning anyone who found the app's public project address could read every invite code directly, no signup page involved. Closed the hole with a migration; nothing else about how invite codes work changed.

## 2026-09-02 (fix silent confirmation failures)
- [Fix] Found via a real beta tester — if a confirmation email link didn't work (often because an email app's own safety scanner opens it automatically before you do), the login page used to give zero indication anything went wrong. It now shows a clear message and a "Resend confirmation email" button, so nobody's stuck waiting on you to manually fix their account.

## 2026-09-01 (recurring bookings)
- [Feature] "Book Again" (on a venue's accepted bookings) now has a "Repeat this booking" option — weekly or monthly, 2 to 12 times — so a standing gig with the same artist doesn't need a fresh request every time. Each date still goes to the artist as its own request to accept, and any date that's already unavailable gets skipped and flagged instead of silently failing.

## 2026-09-01 (invoice CSV export)
- [Feature] Added a "Download CSV" button to the Invoices page, both artist and venue side, right next to the date filter. Pick a year, hit download, and you've got a clean record ready for taxes or bookkeeping.

## 2026-09-01 (day-of gig reminders)
- [Feature] Every gig now sends an automatic reminder the morning of the show — a notification and phone alert to you with the venue, the time, and how many prep checklist items are still open, and one to the venue too if they have a StageReach account. Needs a quick database update on your end (SQL in the migration file) before it starts working.

## 2026-09-01 (privacy policy + terms of service)
- [Feature] Added a Privacy Policy and Terms of Service, linked from the sign-up and login pages. Covers what data is collected, that it's never sold, and which outside services (Stripe, Supabase, etc.) it passes through. Uses a placeholder contact email — swap it for a real one before relying on it, and it's worth a lawyer's once-over before wide release.

## 2026-09-01 (status bar overlap fix)
- [Fix] Page headers and buttons were rendering underneath the iPhone's clock/battery status bar (seen on the venue Overview page, but it affected every page). Content now starts clear of it everywhere.

## 2026-09-01 (ratings out of the main nav)
- [Change] "Ratings" is no longer its own tab in the main navigation (artist or venue side) — the nav was getting cluttered with one tab per feature. Nothing about the Ratings page itself changed; it's reached from a new "Pending Ratings" card on your Dashboard/Overview instead.

## 2026-09-01 (discover artists layout cleanup)
- [Change] Moved the "★ Favorites" button on Discover Artists from sitting alone at the top of the page to right beside the "Search Artists" button — cleaner, and grouped with the action it's related to.

## 2026-09-01 (ratings summary relocated)
- [Change] Moved the ratings summary on your profile page (artist and venue side) from right next to your photo down to a quieter spot near the Sign out button at the bottom — still there, just not competing for attention up top.

## 2026-09-01 (venue sign out button)
- [Fix] "Sign out" on your venue Profile page is now the same full-size button at the bottom of the page as the artist side has, instead of a small text link up top — easier to find, harder to tap by accident.

## 2026-09-01 (venue nav profile placement)
- [Change] "My Profile" moved to the far right of the venue navigation, right next to the notification bell — separated from Dashboard/Discover Artists/Bookings/Invoices/Ratings on the left.

## 2026-09-01 (profile ratings + venue photo)
- [Feature] Your own average rating and review count now show right on your profile page (both artist and venue side), with a link to see all your reviews — no more needing to go to a separate page just to check.
- [Feature] Venues can now upload a profile photo, same as artists always could. It shows on your public venue profile too.

## 2026-09-01 (venue dashboard)
- [Feature] Venues now have their own Overview/Dashboard page — pending booking requests, upcoming gigs, what's outstanding, favorited artists, and pending ratings, all at a glance, matching what the artist side already has.
- [Change] Logging in as a venue now lands on this new Dashboard instead of your Profile page. "Dashboard" is the first item in the venue nav; "My Profile" is still right there, just no longer the automatic starting point every time.

## 2026-09-01 (favorites folded into discover artists)
- [Change] Removed the separate "Favorites" tab on the venue side. Your saved artists now live inside Discover Artists instead — a "★ Favorites" dropdown near the top of the page that expands to show everyone you've saved, right where you're already searching.

## 2026-09-01 (discover artists parity with discover venues)
- [Fix] Discover Artists (venue side) no longer automatically searches your city the moment you open the page — same fix as Discover Venues got earlier today. The location field starts empty with a hint, and search only runs when you ask.
- [Feature] Also added the same "📍 Use my current location" button Discover Venues just got, so venues can search near them without typing anything.

## 2026-09-01 (venue mobile nav)
- [Fix] The venue-side navigation on mobile was one long bar that ran off the edge of the screen, so you'd have to swipe sideways to see all the options. It now works the same way the artist side does — a proper bottom tab bar with icons for Profile, Discover, Favorites, Bookings, Invoices, and Ratings.

## 2026-09-01 (use my location)
- [Feature] Discover Venues now has a "📍 Use my current location" button. Tap it, allow location access when your phone/browser asks, and it searches near you right away — no typing a city or zip needed.

## 2026-09-01 (discover venues no auto-search)
- [Fix] Discover Venues no longer automatically searches your home city the moment you open the page. The location field starts empty with a "Look up a zip code or city name" hint — search only runs when you ask it to.

## 2026-09-01 (sign out button)
- [Fix] "Sign out" on your Artist Profile page is now its own full-size button at the bottom of the page, instead of a small text link tucked in the header — easier to find, harder to tap by accident.

## 2026-09-01 (notification cleanup)
- [Feature] Added a "Clear all" button to the notification bell dropdown (artist and venue side both) to wipe your notification history whenever you want.
- [Change] Notifications you've already read now quietly drop off the list after 7 days on their own, so old ones don't pile up. Anything still unread always stays visible, no matter how old.

## 2026-09-01 (calendar subscription CTA)
- [Change] Removed the "Add to Calendar" button on each individual gig — it's now front and center as a "subscribe once" link at the top of your Booking Calendar instead. Subscribing already keeps itself current automatically (it checks your real gigs every time your phone refreshes it), so there's no need to add gigs one at a time anymore.

## 2026-09-01 (mobile nav fix)
- [Fix] The bottom navigation bar on mobile is now bigger and sits clear of the iPhone's swipe-up-to-home area, so tapping a tab shouldn't accidentally trigger something else nearby anymore.

## 2026-09-01 (invoice date filter)
- [Feature] Your own Invoices page now has the same date-range filter venues just got — All Time, Last 30/90 Days, or a specific year — narrowing both the totals and the list. Handy for pulling a clean "what I collected in 2026" number at tax time.

## 2026-09-01 (venue invoices)
- [Feature] Venues now have their own Invoices page — every invoice sent to them, from any artist they've worked with on StageReach, with a running total of what's outstanding and what's been paid. A date filter lets them narrow it to the last 30 or 90 days, or a specific year.

## 2026-09-01 (book this artist again)
- [Feature] A "Book Again" button now appears on any accepted booking in your Bookings history — opens a quick form pre-filled with the same artist and times, so re-booking someone you've worked with before takes just a new date, not a whole new request from scratch.

## 2026-09-01 (venue favorite artists)
- [Feature] Venues can now save artists to a private "Favorites" list — a heart icon on Discover Artists cards and on an artist's public profile. Find your saved artists anytime from the new "Favorites" tab. Completely private — artists never see who's favorited them.

## 2026-09-01 (artist blackout dates)
- [Feature] Artists can now block off date ranges on their Booking Calendar — for private events, time off, or anything else — so venues can't request a booking on those dates. Add an optional private note only you can see.
- [Fix] Closed a real gap: a venue's booking request for a date you're already booked on wasn't actually blocked by the app itself before — only a greyed-out button stopped them. Now it's enforced properly, for both existing gigs and new blocked dates.

## 2026-08-25 (booking reschedule & pipeline fixes)
- [Fix] The public profile page had no way to get back into the app once you landed on it while signed in — the logo up top is now a real link that takes you back to your Bookings page (venue), your Dashboard (artist), or the public landing page (a stranger just viewing your profile).
- [Change] The plain "StageReach" text in the venue nav bar, the profile page, and the signup/onboarding screens now shows the real logo image, matching what the login page and your own sidebar already used.
- [Fix] Pipeline cards were showing "No email" on almost every Contacted-stage venue, even ones with a real email on file. Turns out most of those had already gotten a follow-up email, and the app was correctly stopping a duplicate send — it just mislabeled the reason. Now it says "Already followed up" when that's what's actually going on.
- [Fix] Gig times weren't saving when added through "+ Add Gig Date" — a Safari quirk left the time field blank unless every part of it (hour, minute, AM/PM) was explicitly set. The field now starts pre-filled with a real time instead of blank, so there's nothing to leave half-set.
- [Feature] Added an "Edit" button to each gig so a date, time, or note can be fixed after the fact.
- [Feature] Only a venue can now change the date or time of a booking they sent you — from their own Bookings calendar — and it updates your calendar automatically. You can still cancel a venue's booking, and you can freely edit any gig you added yourself, but you can't move a date the venue committed to.
- [Fix] The "already followed up" block on batch follow-ups was permanent — once a venue got one follow-up, it was blocked forever, even months later. It now clears after 30 days, so venues that never replied are fair game to follow up with again. Applies to both the manual pipeline picker and the automated weekly follow-up.
- [Feature] A venue's Gig Dates list now only shows what's upcoming by default. Completed and cancelled gigs move into a collapsible "Booking History" section below, so old dates don't clutter the view of what's actually coming up.

## 2026-08-25 (venue calendar & cancellation)
- [Feature] Venue's Bookings page is now a calendar. `/venue/bookings` shows a month grid with color-coded dots for pending, accepted, declined, and cancelled bookings — tap a day to see full details, same as before.
- [Feature] Cancel a booking from either side. A venue can cancel or withdraw a booking request right from the new calendar. An artist can now cancel a gig from the venue's page (next to "Done"), which was missing before. Whichever side cancels, the other person gets an email and an in-app/phone notification, so nobody's left wondering why a gig disappeared.

## 2026-08-25 (profile page polish)
- [Change] Your public artist profile now shows real Instagram/YouTube/website icons instead of text labels, and any YouTube or Spotify video/music links play right on the page instead of just linking out. Also removed the phone number from the public page — venues now reach out through Request to Book instead.

## 2026-08-25 (push notifications)
- [Feature] Real phone alerts, on top of the notification bell — a new booking request, or a response to one you sent, now buzzes your phone directly (if you've turned it on from your Profile page), even when StageReach isn't open. The other notification types stay bell-only for now.

## 2026-08-24 (notification center)
- [Feature] A new notification bell in the nav (both artist and venue sides) covers new booking requests, accepted/declined responses, ratings becoming available or revealing, and automated follow-up emails sending — all of which previously only showed up as an email. Replaces the smaller number badges that used to live on the Calendar and Ratings nav links.

## 2026-08-23 (profile cleanup)
- [Change] The public artist profile page has been reorganized to match the cleaner, single-column layout already used on venue profiles — no more sidebar, just one clean flow from photo/name down through bio, links, videos, and pricing. The "Request to Book" button now sits right at the top instead of tucked into a sidebar.

## 2026-08-22 (account-type bug)
- [Fix] Fixed the public artist profile page rendering broken on mobile (pricing cards were cut off), and a bug where an already-logged-in artist could accidentally turn their own account into a venue account too by visiting the venue signup page — which then permanently sent every future login to the wrong place.

## 2026-08-22 (featured reviews)
- [Feature] Artists and venues can now pick up to 3 of their favorite reviews to feature at the top of their public profile — everything else is one click away behind a "Load more reviews" button.

## 2026-08-22
- [Feature] StageReach now shows its own icon when saved to a phone's home screen (iPhone or Android), instead of a generic browser screenshot.

## 2026-08-20
- [Feature] Booking requests — venues can now request to book an artist for a specific date right from the artist's profile, instead of just emailing them. The artist accepts or declines from their Booking Calendar; once accepted, it's a real gig on their calendar like any other.

## 2026-08-18
- [Feature] Mutual ratings — venues and artists can now rate each other 1-5 stars (plus an optional written review) once they've actually worked together (a completed, linked gig). Ratings stay hidden from the other side until both have submitted, then show publicly on profiles and search results.

## 2026-08-14 (artist discovery for venues)
- [Feature] Venues can now search for artists near them at stagereach.app/venue/discover — results prioritize artists whose genres match what the venue books, and every result links straight to that artist's full profile to reach out.

## 2026-08-14
- [Feature] Venues can now create their own StageReach account at stagereach.app/venues — search to claim a listing an artist already has in their pipeline, or create a fresh one if nobody's found them yet. No invite code needed.
- [Feature] Any venue with a real account now shows a "⭐ On StageReach" badge on your pipeline cards and venue detail page, and always appears first in Discover Venues search results.

## 2026-08-13
- [Feature] The email diagnostics check (visit /api/email-status directly in your browser) now also shows whether you've connected a personal Gmail or Outlook account, whether it's healthy, and which one your pitch/follow-up emails are actually sending from right now — alongside the existing shared-sender checks.
- [Fix] Uploading a new profile photo now updates the small picture in the sidebar right away, instead of only showing up there after a full page reload.
- [Feature] Disconnecting Outlook from Connected Accounts now warns first that it also stops syncing your gigs to your Outlook calendar, since both share one connection — click "Yes, disconnect" to confirm, or "Cancel" to back out. Gmail's disconnect is unaffected.

## 2026-08-12
- [Feature] New artists now connect their Gmail or Outlook account as part of signing up (a new 5th onboarding step), instead of only discovering the option later on their profile page. If a connection attempt fails, artists can still continue and connect later — nothing about signup is ever fully blocked.

## 2026-08-11
- [Feature] Artists can now connect their own Gmail or Outlook account (Artist Profile → Connected Accounts) so pitch and follow-up emails send from their real address instead of the shared StageReach sender — removes the shared sender's daily sending limit as a growth bottleneck for anyone who connects. If nothing is connected, or a connected account has a problem, sending automatically falls back to the shared sender so outreach never stops.
- [Fix] The Outlook calendar-connect flow had never actually worked in production — the redirect address was hardcoded to a local development URL. Fixed as part of rebuilding this flow to also handle email sending.
- [Note] Requires a one-time setup step (creating Google OAuth credentials, granting a Microsoft permission) before artists can actually connect an account — not yet done as of this entry.

## 2026-07-28 (merging search results)
- [Fix] Some searches were returning very few venues (e.g. only 2 near Vancouver, WA) even though many more real bars/breweries existed nearby. Cause: Google's precise filtering only matches a couple of places per area, and Geoapify was only being used when Google returned zero results, not to fill in the gaps. Now both are searched at the same time and combined — verified this takes a sparse 2-result search up to around 50.

## 2026-07-28 (restoring Google Places as primary, 1 not 2)
- [Change] Restored Google Places as the primary venue search provider (with Geoapify and OpenStreetMap Overpass as automatic backups), after all — decided the better data quality was worth keeping now that billing, the daily spending cap, and the primaryType noise fix are all in place and verified working.

## 2026-07-28 (restoring Google Places, then reverting it)
- [Change] Reverted venue discovery back to Geoapify as the sole provider. Google Places was fully working (billing active, spending capped at 200 requests/day on both APIs) and a real precision bug was fixed (results like Topgolf and a bowling alley were sneaking in because Google tags places with many overlapping categories — fixed by filtering on Google's more specific "primaryType" field instead). But after seeing it working, decided the ongoing complexity and even-capped financial exposure wasn't worth it for the quality gain — Geoapify's data already avoids the same noise problem (OpenStreetMap tags each place with one specific category, not a long overlapping list) at zero cost and zero billing risk. The Google integration is fully preserved in git history if ever wanted back.
- [Fix] Added the "Powered by Geoapify" + OpenStreetMap attribution required by Geoapify's free-tier terms, now that it's the sole search provider rather than an occasional fallback.

## 2026-07-28 (continued)
- [Change] Switched venue discovery back to Google Places as the primary search, now that billing is active on the Google Cloud project. Combined what used to be 2 search calls per user search into 1, halving the billable calls and doubling the free monthly search volume before any cost kicks in. Geoapify and OpenStreetMap remain as automatic backups if Google is ever unavailable.
- [Feature] A hard daily request cap (200/day) was set on both the Places and Geocoding APIs in Google Cloud, so runaway or abusive traffic can never generate a surprise bill — worst case is capped around $32/month, and normal usage is expected to stay free.
- [Feature] Venues Google explicitly tags as live music venues now show a "🎵 Live music confirmed" badge on the Discover Venues page — the first genuinely confirmed (not just guessed) live-music signal in the app.

## 2026-07-28
- [Fix] Discover Venues search was completely broken ("Search unavailable — please try again.") for every location. Root cause: the Google Cloud project behind venue search and geocoding had its free trial expire, blocking both APIs — fixing it would have required adding a payment method. Switched venue discovery to Geoapify (a free service, no billing needed) for both geocoding and venue search; the free OpenStreetMap fallback stays in place as a last resort. Verified with real searches — dozens of bars, breweries, and wineries now return correctly.
- [Feature] Select and bulk-add venues on the Discover Venues page — each result now has a checkbox, plus a Select All toggle. The "+ Add" button adapts: "Add All Venues" when nothing's checked, "Add Selected Venues" once you've picked some, with a live progress count while adding.
- [Change] Discover Venues page no longer claims results are confirmed "live music venues" — checked the underlying map data directly and found it almost never has that level of detail. Copy now accurately describes results as bars/pubs/breweries/wineries/nightlife venues worth pitching, not a pre-verified list.
- [Fix] Discover Venues search was pulling in irrelevant results (art museums, a bowling alley, a climbing gym, a movie theater) because of an overly broad search category. Removed that category — search now stays scoped to small, informal venues (bars, pubs, clubs, breweries, wineries), the kind you can walk into and pitch directly, rather than places like university auditoriums or city park amphitheaters that book through a different channel entirely.

## 2026-07-15
- [Fix] Pitch/follow-up/invoice emails landing in spam — finally resolved. Root cause: the old Resend account's shared setup broke, and the domain was never properly verified. Moved to a new dedicated Resend account (booking@taylorandersonmusic.com), re-verified stagereach.app there (DKIM, SPF, DMARC, and receiving MX all confirmed "Verified"), generated a new API key, and updated it in both local dev and Vercel production. Next real pitch/follow-up email sent should land in the inbox, not spam.

## 2026-07-07
- [Feature] Full StageReach brand look applied everywhere — new color palette (Midnight Black, Warm Ivory, Vintage Gold, Electric Violet) and the new microphone logo, both in the sidebar and on the login page
- [Feature] "New Invoice" button on the Invoices page — previously invoices could only be started from a venue's own page; now you can search for a venue and start one directly from Invoices
- [Feature] Delete an invoice — a Delete link (with a confirm step) is now available on both the Invoices page and a venue's own invoice list. If it was already sent and unpaid, it's also voided on Stripe's side so the venue can't pay a link you've removed
- [Fix] Several mobile layout problems: Discover results were squeezed into unreadable columns, the Pipeline page's "+ Add" button was cut off the edge of the screen, Venue Detail's contact fields were cramped into two columns, and invoice rows overflowed off-screen — all now resized properly for phones
- [Tool] Added /api/email-status and /api/stripe-status, diagnostic pages (visit while logged in) that report in plain language whether email sending and Stripe payouts are correctly configured
- [Data] Confirmed via /api/stripe-status that the live Stripe account (Chase bank account connected, payouts enabled) is fully ready to accept and receive real invoice payments
- [Open issue] Pitch/follow-up emails are still landing in spam — /api/email-status confirms stagereach.app is not yet verified with Resend (SPF/DKIM records need to be added in GoDaddy). Not resolved yet.

## 2026-05-28 (beta tester bug fixes — session 2)
- [Fix] Beta testers no longer see "Taylor Anderson" as their name — all hardcoded fallback names removed from email templates, profile page, public profile, and sidebar
- [Fix] Venue discovery now uses Google Places Nearby Search (2-pass: music venues, then bars/breweries) — previously only used OpenStreetMap which returns near-zero results in US cities
- [Fix] Discover page now auto-fills the search city from the user's own home region instead of defaulting to empty
- [Fix] Photo uploads no longer fail silently — added canvas size cap (800px) to keep files under Vercel's 4.5MB limit, and fixed JPEG content-type mismatch
- [Fix] Onboarding "Skip for now" button now works — was caught in an infinite redirect loop because the profile save was silently failing; fixed the update-then-insert logic and added proper error defaults
- [Fix] Onboarding "Saving…" button no longer freezes permanently — added try/catch so errors surface to the user, and AbortSignal timeouts on all API calls
- [Fix] Photo upload during onboarding is now non-blocking — if the photo fails for any reason, onboarding continues and the user can add a photo from their profile page later
- [Fix] Upload route now logs a clear error if the Supabase service role key is missing from environment variables

## 2026-05-28
- [Feature] Batch Pitch Email — "Send Batch Pitch" button on the Discovered column lets you select multiple venues, preview the email, and send to all of them at once; successfully sent venues automatically advance to Contacted
- [Feature] Batch Follow-up Email — "Send Follow-up" button on the Contacted column works the same way; venues already followed up are greyed out and skipped
- [Feature] Select mode with checkboxes, Select All / Deselect All, and a floating send bar on the Pipeline page
- [Feature] Custom domain live: app now runs at stagereach.app (Vercel + GoDaddy DNS)
- [Feature] Beta invite link: stagereach.app/signup?code=STAGEREACH2026 — code pre-fills and auto-validates
- [Fix] Pitch email body no longer arrives empty if the artist profile loads slowly — template text is shown immediately on modal open
- [Fix] Follow-up emails now log with type "follow_up" so the system correctly identifies venues that have already been followed up
- [Change] All in-app branding updated from GigFlow to StageReach
- [Change] Emails now send from booking@stagereach.app with Reply-To set to the artist's real booking email

## 2026-05-14
- [Feature] Multi-user sign-up: other musicians can now create GigFlow accounts using an invite code at /signup
- [Feature] 4-step onboarding wizard at /onboarding collects artist name, location, social links, and profile photo
- [Feature] Middleware now routes new users to onboarding until their profile is complete
- [Feature] 20 reusable beta invite codes (GIGFLOW-BETA-01 through GIGFLOW-BETA-20) — run migration 010_invite_codes.sql in the Supabase SQL Editor to activate them

## 2026-05-12
- [Data] Verified and patched contact names + emails from NW Venues spreadsheet onto all 37 recently imported venues
- [Feature] Email guesser script — for venues missing an email but with a known website, auto-generates pattern emails (info@domain.com, booking@domain.com, etc.) and verifies the domain resolves before saving; filled 21 venues
- [Feature] Phone number filler script — uses Google Places to look up phone numbers for venues missing an email; added 13 phone numbers
- [Feature] Address filler script — bulk-filled 129 missing venue addresses via Google Places; last 2 (Amity Vineyards, Chehalem Valley Brewing) found via DuckDuckGo scraping
- [Fix] Removed bad Facebook email (info@facebook.com) mistakenly stored for Lay Low Lounge
- [Data] Sent second follow-up email to all 33 contacted venues — shorter "last check-in" tone with updated subject line
- [Data] Sent initial pitch emails to 81 discovered venues

## 2026-04-22
- [Feature] Reply tracking — "Got a reply?" on pipeline cards now opens a popup to log how the venue replied (email, phone call, or in person) and what they said, before moving them to Responded
  - Reply is saved as a real interaction so you have a record of every conversation
  - Venue timeline shows replies with a green "↩ Reply" badge — easy to tell apart from emails you sent
  - Reply option also available in the manual log form inside every venue detail page
- [Feature] Contact email finder — auto-scrapes venue websites for booking/contact emails when adding venues from Discover
- [Feature] Bulk enrichment — ran backfill to find emails and addresses for all existing discovered venues
- [Data] Sent initial pitch emails to 9 newly-found venues: Furioso Vineyards, Cooper Mountain Ale Works, McMenamins Old Church & Pub, The Headliners Club, Two Dogs Taphouse, Domaine Willamette, Vanguard Brewing, Flaneur Wines, Press & Barrel Wine Collective
- [Feature] Dashboard follow-up alerts — banner and list of venues that haven't replied in 5+ days, with one-click follow-up sending
- [Feature] Pipeline conversion funnel — visual bar chart on dashboard showing how many venues are at each stage and conversion rates
- [Feature] Gig prep checklist — each gig has a 7-item checklist (load-in, sound check, payment, set list, equipment, parking, contact); badge turns green when all done
- [Fix] Venue address lookup now correctly finds street addresses instead of road names

## 2026-04-02
- [Feature] Automated follow-up emails — any venue in "contacted" stage for 5+ days with no reply gets a follow-up automatically every morning at 8 AM Pacific
  - Each venue only ever receives one follow-up (never spammed)
  - Follow-ups are logged as interactions so you can see them in the venue timeline
  - Powered by a Vercel cron job; no manual action needed

## 2026-04-01 (continued)
- [Data] Scraped contact emails for 26 venues from their websites — emails are now saved to venue records and ready for pitch outreach
- [Data] Restored all no-website venues after accidental deletion; Trellis noted as recorded-music-only in its notes field

## 2026-04-01
- [Feature] Stripe invoicing — create and send invoices to venues directly from GigFlow
  - New "Create Invoice" button on every venue detail page
  - Supports full payment or deposit (percentage-based)
  - Sends a real Stripe invoice to the venue's contact email with a hosted payment link
  - Invoice status (Draft / Sent / Paid) shown on venue page and dashboard
  - Dashboard now shows "Unpaid Invoices" count and total outstanding amount
  - Stripe webhook auto-marks invoices as paid when venues pay online
  - Manual "Mark Paid" option for cash/check payments

## 2026-07-14
- [Change] Started the taylorandersonmusic.com website rebuild in its own project (taylor-music-site) — built, tested, and pushed to GitHub; awaiting Vercel setup and domain switch.
- [Fix in progress] Found why emails have deliverability problems: no domain is verified in the Resend account. Will be fixed alongside the website's domain switch.

## 2026-11-27
- [Change] The test venue account is now hidden: no one except Taylor (and the test venue's own login) can see it on Discover or its public page. Needs a one-time database step (migration 045) before it goes live.

## 2026-12-08
- [Feature] Venues can now claim their listing from their profile page, with spelling-tolerant search. Claims are approved automatically when the venue's email matches its website, otherwise Taylor approves with one tap from an email. Artists' saved entries only link to a venue once it's verified.
- [Change] Calendar page: the booked-gigs list now shows upcoming gigs first (soonest on top), with past gigs tucked into a "Past gigs" dropdown below.

## 2026-12-22
- [Fix] Gmail could show as connected even when the "send email" box was left unchecked on Google's screen, so every send failed. Connecting now requires that permission, the screens say which box to check, and a refused send now asks the artist to reconnect.
- [Feature] The artist Overview now shows a notice when their email needs reconnecting; it disappears once fixed.
