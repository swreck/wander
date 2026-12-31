# Wander — Complete Product Specification for Claude Code

**Version:** 3.0 — Final Unified Master Document
**Prepared for:** Claude Code autonomous development
**Date:** March 2026

This document is the single authoritative specification for the Wander travel planning and execution application. It supersedes all prior drafts, addenda, audit documents, and partial specifications. Claude Code must not invent any architectural, UX, or behavioral decision not explicitly addressed here. Where this document provides a decision, that decision is final. Where this document acknowledges uncertainty, it says so explicitly and provides the preferred resolution path.

> **Status (updated Oct 15, 2026).** Since Sep 27, 2026, Wander is a front end to Larisa's Japan Guide (her Google
> Sheet) for the group's Japan trip in October 2026. Her Guide is the master: Wander reads copies of it and never
> changes it, and Scout can't change the trip. Part I below is the March 2026 design, kept as written. **Part II, at
> the end, describes Wander as built, and wins wherever Part I differs.** Sections of Part I that the trip product
> replaced carry a one-line "[Superseded: …]" note. Ken's later decisions (CLAUDE.md) win over both.

---

# Part I — The March 2026 Design (v3.0)

## 1. Product Identity and Purpose

*[Superseded: see Part II §1.1–1.2. Wander is a front end to Larisa's Guide for four friends on one trip.]*

Wander is a web application that bridges the gap between travel research and travel execution for small, trusted travel groups. It is not a travel discovery platform. It is not a booking platform. It is not a social travel application.

Wander begins at the moment a traveler notices something worth considering — a restaurant mentioned in a travel writer's article, a ceramics studio recommended by a friend, a temple described in a blog post. Everything before that moment happens outside Wander. Everything after that moment — capture, evaluation, spatial reasoning, day planning, and real-time execution — happens inside Wander.

The product must feel like a trusted, calm travel companion. It must never feel like it is improvising. It must never feel like a toy. It must never reorganize, rewrite, or reinterpret the user's plan without explicit instruction.

---

## 2. Non-Negotiable Product Principles

*[Partly superseded: see Part II §1.3. "The itinerary is sacred" now means Larisa's Guide, which nothing in Wander changes. The map is no longer the centre. Scout speaks as a warm guide. Small confirmations and quiet cards are used where they help.]*

These principles govern every implementation decision. When Claude Code faces a choice not explicitly addressed in this document, it must resolve that choice by asking which option best honors these principles.

**The itinerary is sacred.** Nothing in the itinerary moves, changes, or disappears without an explicit user action. No automatic reorganization. No AI-driven restructuring. No silent updates.

**The map is the center.** Every screen that involves planning or execution is built around a persistent map. Lists, panels, and drawers are secondary surfaces layered on top of the map. The map never disappears behind a full-screen list.

**Capture never blocks.** The act of saving an experience must never wait for enrichment, geocoding, ratings lookup, or AI processing to complete. Capture is instant. Everything else happens asynchronously afterward.

**The system reveals, the user decides.** Spatial clusters, travel distances, ratings signals, and AI observations are information surfaces, not recommendations. The system never automatically promotes, demotes, or sequences experiences. Every state change requires a user gesture.

**Trust over cleverness.** A deterministic, reliable answer beats an impressive but uncertain one. This applies to location data (never show a map pin without verified coordinates), ratings (never average conflicting sources), and travel time estimates (never show a time based on an assumed transportation mode).

**Execution clarity above all.** During travel, the application must load the current day's information immediately, answer the four critical questions (where am I, what is next, when should I leave, what matters right now), and hand off reliably to native device features.

**Smart, never chatty.** The application expresses its intelligence through clarity, timeliness, and the quality of information it surfaces — never through conversational language, action encouragement, or behavioral prompting. The app does not tell users what to do. It does not say "let's" anything. It does not frame information as suggestions to act. The sole exceptions are genuinely time-sensitive alerts with real consequences: departure warnings, reservation windows closing, transportation departures approaching. Those alerts are direct and specific. Everything else is silent, visual, and informational.

**No modal UI.** Modal dialogs, blocking overlays, and full-screen interruptions are undesirable. Every piece of information the app knows should be expressible within the persistent canvas. Panels slide in. Drawers open. Details expand inline. Nothing should interrupt the map view with a blocking overlay except the absolute minimum required for destructive action confirmation (permanent deletion only).

**Visual density reflects travel reality.** Travel days contain few anchors. The interface must reflect this with open space rather than dense timelines. This principle applies to every screen, not just day view. Information is shown with breathing room. Lists are not packed. The UI feels spacious and navigable at all times.

---

## 3. Target Users and Use Context

*[Superseded: see Part II §1.2.]*

Wander is built for a small, trusted travel group of approximately two to six people. All group members share access to the same trip data. All group members can view and modify the plan. The application is not designed for strangers, large groups, or public sharing.

The primary user is an experienced traveler who already has a working planning process — browser research, notes capture, and spreadsheet-based itinerary management. Wander replaces that process without imposing new structure. The system must respect that experienced travelers already know which city an experience belongs to, already have opinions about which experiences are worth including, and do not need the application to tell them what to do.

**Planning context:** primarily Mac and iPad, larger screens, more deliberate interaction, richer simultaneous panels visible.

**Execution context:** primarily iPhone, map-first, one-handed interaction, immediate information access, frequent reference while walking.

All features must be available on all devices. The layout adapts to device size but no feature is locked to a specific device.

---

## 4. Technical Stack — Explicit and Non-Negotiable

*[Partly superseded: see Part II §20.1. Access codes, the ratings services and the capture pipeline are gone from the trip product.]*

Claude Code must implement Wander using exactly the following stack. No substitutions without explicit user approval.

**Frontend:**
- React 19 with TypeScript
- Vite as build tool and dev server
- Dev server runs on port 5173
- API calls proxied to localhost:3001 during development
- Tailwind CSS for styling

**Backend:**
- Node.js with Express 5 and TypeScript
- ESM modules throughout ("type": "module" in package.json)
- Prisma ORM for all database interactions
- dotenv/config for environment variable loading
- Source structure: src/routes/, src/services/, src/middleware/

**Database:**
- Neon PostgreSQL exclusively
- Connection via DATABASE_URL environment variable
- All schema changes managed through Prisma migrations
- No Redis, no additional data stores

**Image Storage:**
- Cloudinary for all image storage and delivery
- Cloudinary handles upload from multiple sources including file upload, URL fetch, and base64 encoded screenshots
- Cloudinary public IDs stored in the database, not full URLs, to allow URL transformation at render time
- Free tier is sufficient for this use case

**Mapping:**
- Google Maps JavaScript API exclusively
- Google Maps handles map rendering, marker display, clustering, geocoding, and travel time calculation
- Google Places API handles ratings enrichment (primary source) and live nearby place discovery
- No other mapping libraries

**Ratings APIs:**
- Google Places API (primary — strongest global coverage)
- Yelp Fusion API (secondary — strong US, UK, Australia coverage)
- Foursquare Places API (tertiary — good international coverage, fills gaps where Yelp is weak)
- All three are free at the scale of this application
- TripAdvisor is explicitly excluded — their API requires business partnership approval not available to individual developers

**Deployment:**
- Railway for all deployment — single unified deployment
- Frontend is built into dist/, copied into backend/public/, served as static files by Express
- Backend serves both the API and the static frontend from one Railway service
- The Dockerfile handles the build: compile frontend, copy dist to backend/public, start node dist/index.js
- Railway's own service settings name the Dockerfile, the start command and the watched folders (/backend,
  /frontend, /Dockerfile), so a docs-only commit does not redeploy. railway.toml was removed Dec 2 2026: Railway
  stops reading such files on Jan 1 2027
- No Vercel, no Render, no split deployment

**Environment Variables Required:**
- DATABASE_URL (Neon PostgreSQL connection string)
- GOOGLE_MAPS_API_KEY
- GOOGLE_PLACES_API_KEY
- YELP_API_KEY
- FOURSQUARE_API_KEY
- CLOUDINARY_CLOUD_NAME
- CLOUDINARY_API_KEY
- CLOUDINARY_API_SECRET
- JWT_SECRET (for session management)
- ACCESS_CODES (structured format: CODE:DisplayName pairs, comma-separated — e.g., ABC123:Ken,DEF456:Larisa,GHI789:Andy)

---

## 5. Authentication and Access Control

*[Superseded: see Part II §14. Sign-in is Face ID with personal invite links; access codes are gone.]*

Wander uses a pre-generated access code system. There are no usernames, no passwords, no email verification, no OAuth providers, and no password reset flows.

**How it works:**
- The administrator (primary user) generates a set of access codes before the trip
- Each traveler receives one unique access code
- The login screen presents a single input field: "Enter your access code"
- Access codes and their associated display names are stored in the ACCESS_CODES environment variable using the format: CODE:DisplayName pairs, comma-separated. Example: `ACCESS_CODES=ABC123:Ken,DEF456:Larisa,GHI789:Andy`
- If the entered code matches any valid code, the user is authenticated and their display name is loaded from the paired value
- The display name is used throughout the application and in the change log to identify who made each action

**Code management:**
- Access codes and their associated display names are configured in environment variables
- The administrator can add new codes by updating the environment variable and redeploying
- Codes do not expire during a trip
- There is no user account creation flow inside the application

**Session handling:**
- JWT-based session tokens, consistent with existing projects
- Sessions persist across browser closes so travelers do not need to re-enter codes constantly
- Session expiry is set to 30 days

**Security posture:**
- This is a low-security application for a trusted group
- The goal is friction-free access, not enterprise security
- Basic abuse prevention only — no aggressive rate limiting
- (Nov 29 2026) The limits count each signed-in person, not the address, because ten people on one hotel Wi-Fi share one
  address. The API allows 1,000 requests a minute per person and Scout's chat 20 a minute per person (a phone with no
  token, or a bad one, counts by its address). Pictures have a count of their own, 6,000 a minute per address. Sign-in
  and joining by invite share 30 POSTs a minute per address, and opening an invite page has 60 a minute per address. A
  refusal answers in JSON with a plain sentence ("Give Scout a moment to catch up" for Scout).

---

## 6. Core Data Model

*[Superseded: see Part II §20.2. Her Guide is a layer Wander replaces with each good copy; what people add lives apart from it.]*

### 6.1 Trip

A trip is the top-level container for all planning and execution data.

Fields:
- id
- name (e.g., "Japan 2026")
- start_date
- end_date
- status: active | archived
- created_at
- updated_at

Rules (Nov 16 2026 — each person's own current trip; this replaced "only one active trip, the previous archived"):
- Several trips may be active at once. Each person has their own current trip: the one they chose most recently in the
  trip menu, unless a trip of theirs has begun since (on its own clock), which then comes forward by itself. With no
  choice made: one under way, else the next to start, else the one that ended last. Choosing, creating or being invited
  to a trip moves only that person; no trip's status changes. Stored per membership (trip_members.opened_at).
- "archived" now means set aside (April's placeholder trips): kept whole, left out of the trip menu.
- A finished trip (its last day past) keeps its data and looks as it did on its last day (§18.2). A Guide copy sent to
  it is refused, nothing written; so is a copy whose dates don't overlap the trip's for at least half the shorter span.
  Its live sources, Scout's keep-warm and the map reader leave it alone.
- An import keeps every stored trip setting it doesn't own (it replaces only its source name).
- The sign-in's role is the person's role on their current trip, asked again when they switch.

### 6.2 Route Segment

A route segment represents a major leg of travel between cities.

Fields:
- id
- trip_id
- origin_city
- destination_city
- sequence_order
- transport_mode: flight | train | ferry | drive | other
- departure_date
- notes

### 6.3 City

A city represents a base location where the group stays overnight.

Fields:
- id
- trip_id
- name
- country
- latitude
- longitude
- sequence_order
- arrival_date
- departure_date

### 6.4 Day

A day represents a single calendar date within the trip.

Fields:
- id
- trip_id
- city_id (the base city for that day)
- date
- exploration_zone (optional text description, e.g., "Gion district")
- notes
- time_zone and country (both optional; Dec 1 2026): where the day is lived when that is not its city's place. A plan
  trip's first day, spent at home in California, carries them. A day is lived on its own clock and in its own country,
  else its city's, else the trip's, else Japan's. A Guide trip's days carry neither (§22.2).

### 6.5 Experience

An experience is the core entity. It begins in the Possible state and may be promoted to Selected.

Fields:
- id
- trip_id
- city_id (required — every experience belongs to a base city)
- name
- description (narrative text, the primary capture content)
- source_url (optional link to original article or page)
- source_text (optional raw text from capture)
- location_status: unlocated | pending | confirmed
- latitude (null until confirmed)
- longitude (null until confirmed)
- place_id_google (for Places API enrichment)
- state: possible | selected
- day_id (null if possible, assigned when selected via day — mutually exclusive with route_segment_id)
- route_segment_id (null if possible, assigned when selected via route segment — mutually exclusive with day_id)
- time_window (optional text, e.g., "morning" or "2:00 PM")
- transport_mode_to_here: walk | transit | taxi | null (used for leave-time calculation on Now screen, not for spatial overlay)
- exploration_zone_association (optional)
- priority_order (integer, used for ordering within possible or selected lists)
- cloudinary_image_id (primary representative image)
- themes (array: ceramics | architecture | food | temples | nature | other)
- user_notes
- created_by (access code of creating user)
- created_at
- updated_at

### 6.6 Experience Ratings

Ratings are stored separately to support multiple platforms per experience.

Fields:
- id
- experience_id
- platform: google | yelp | foursquare
- rating_value (decimal)
- review_count
- last_refreshed_at
- raw_response (JSON, for debugging and future use)

### 6.7 Accommodation

Hotels and accommodation anchors for each day.

Fields:
- id
- trip_id
- city_id
- day_id
- name
- address
- latitude
- longitude
- check_in_time
- check_out_time
- confirmation_number (optional)
- notes

### 6.8 Reservation

Dinner reservations and other timed commitments.

Fields:
- id
- trip_id
- day_id
- name
- type: restaurant | activity | transport | other
- datetime
- duration_minutes (optional)
- latitude
- longitude
- confirmation_number (optional)
- notes
- transport_mode_to_here: walk | transit | taxi | null

### 6.9 Change Log

Every state change in the application is logged. This log is permanent and never pruned.

Fields:
- id
- trip_id
- user_code (the access code of the user who made the change)
- user_display_name
- action_type: experience_created | experience_promoted | experience_demoted | experience_edited | experience_deleted | day_note_edited | reservation_created | reservation_edited | trip_created | accommodation_added | other
- entity_type: experience | day | reservation | accommodation | trip
- entity_id
- entity_name (human-readable name of the affected item, stored at time of action)
- description (human-readable description of what changed, e.g., "Promoted Tokyo National Museum to Day 4")
- previous_state (JSON snapshot of entity before change)
- new_state (JSON snapshot of entity after change)
- created_at

---

## 7. Trip Lifecycle and Initiation

*[Superseded: see Part II §4. Trips come from her Guide; there is no trip creation or itinerary import.]*

### 7.1 Creating a New Trip

When no active trip exists, the application presents a trip creation screen. This screen must be simple and fast. Fields:

- Trip name
- Start date
- End date
- Cities (ordered list of base cities, each with arrival and departure dates)
- Route segments (automatically inferred from city sequence, user can adjust transport mode)

The trip creation screen must not ask for experiences. It creates only the structural skeleton: dates, cities, and route segments.

### 7.2 Trip Initiation from Existing Itinerary Document

Many trips begin with a pre-existing document — a tour group itinerary, a travel agent document, or a structured list from an AI chatbot. Wander must support importing this document as the foundation of the trip skeleton.

**Supported input formats:**
- Screenshots (one or multiple) — OCR extraction required
- Copied text from any source including AI chatbot output, email, or article
- URLs to web pages containing itinerary information
- Structured or semi-structured lists from AI assistants

**Extraction process:**
1. User pastes, uploads, or screenshots the source document on the trip creation screen
2. AI extraction runs immediately, parsing the content for: dates, city names, hotel names, activity names, reservation details, transportation segments
3. The system presents a structured review screen showing all extracted items organized by day
4. Each extracted item is shown with its source text highlighted so the user can verify accuracy
5. User confirms, edits, or removes individual items before committing
6. User taps "Create Trip from This Itinerary" to commit all confirmed items
7. Confirmed items become the trip skeleton: cities, days, accommodations, and reservations populate automatically
8. Experiences extracted from the document are created in the Selected state and assigned to their respective days

**Critical rule:** Nothing is committed to the database until the user explicitly confirms. Extraction is always followed by review. Review is always followed by explicit user confirmation. There is no automatic commit.

**Handling partial documents:**
If the imported document covers only part of the trip (e.g., 8 of 22 days are a tour group itinerary), the remaining days are created as empty day placeholders. The user then defines the cities and activities for those days through normal planning flow.

**Handling list-format captures:**
When any capture event — import, paste, screenshot, or URL — produces content that appears to contain multiple distinct experiences (bullet points, numbered list, paragraph-separated descriptions), the system detects the list structure and presents a non-blocking choice:
- "Create one candidate per item" (best-effort parsing into individual experience records)
- "Keep as one entry" (store as a single experience with full raw text)

This choice is presented inline, never as a blocking modal. If parsing fails or is ambiguous, store as one candidate with raw text and proceed immediately. Parsing must never block or delay capture.

---

## 8. The Experience Funnel

*[Superseded: see Part II §8 (Maybes) and §3.4 (choices in a block).]*

All experiences move through exactly two states: Possible and Selected. There is no intermediate state.

**Possible:** The experience has caught the user's attention and been captured. It is a candidate for the trip. The user has not yet decided it deserves time in the itinerary. A city typically contains five to twenty possible experiences at any time — this scale informs UI decisions about list density, scroll behavior, and pagination.

**Selected:** The experience has been promoted into the itinerary. It is assigned to either a specific day or a specific route segment. It appears as a committed item in the day's or route segment's structure.

**There is no "Contender" or "Shortlist" state.** Users move directly from Possible to Selected or back.

**Promotion** requires: assigning either a day or a route segment (required), and optionally assigning a time window and transportation mode to the experience.

**Demotion** moves an experience back to Possible and removes its day assignment, route segment assignment, time window, and transportation mode. The experience is not deleted. No confirmation dialog is required for demotion — it is easily reversible.

**Deletion** is permanent and always requires a confirmation dialog with the experience name shown explicitly: "Are you sure you want to delete [Fushimi Inari Shrine]? This cannot be undone." This is the only modal dialog permitted in the application.

---

## 9. Capture System

*[Superseded: see Part II §7.6 (Scout takes any file) and §8 (Maybes).]*

### 9.1 Capture Philosophy

Capture must be the fastest action in the application. A user reading an article on their phone who notices a ceramics studio must be able to save it in under ten seconds. Capture is instant. Enrichment is asynchronous. Nothing about the capture flow waits for any external process.

### 9.2 Supported Capture Sources

**Browser screenshots:**
The most common capture method. User takes a screenshot of an article, map, or listing and uploads it to Wander. OCR extracts text. AI identifies the experience name, description, and any visible ratings or location information.

**Copied text:**
User copies text from any source — article, email, AI chatbot output — and pastes into the capture interface. AI parses the text for experience names and descriptions. If the text is a list, the list-format capture flow applies (Section 7.2).

**URL paste:**
User pastes a link. The system fetches the page and extracts title, description, images, and any visible ratings. If the URL is a Google Maps or Yelp listing, the system extracts structured data directly.

**AI chatbot output:**
Treated identically to copied text. The system is optimized to handle semi-structured list output from AI assistants, which may include bullet points, numbered lists, or paragraph descriptions of multiple places.

**Manual entry:**
User types the experience name and description directly. Always available as a fallback.

### 9.3 Capture Interface

The capture interface is accessible from every screen via a persistent capture button (bottom right, prominent, always visible).

The capture interface presents:
- An input area accepting paste (text or image), file upload, or camera capture
- City association selector (required before saving — user selects which base city this experience belongs to, presented as a simple tap list of the trip's cities)
- Optional: user note ("why I saved this")
- A "Save" button that commits immediately without waiting for enrichment

The city association selector must not attempt to guess the city. The user selects it explicitly. Experienced travelers always know which city an experience belongs to.

### 9.4 What Capture Creates

Each capture event creates one or more Experience records in the Possible state with:
- City association (from user selection)
- Name (extracted or entered)
- Description (extracted narrative text)
- Source reference (URL, "screenshot," or "manual")
- Location status: unlocated (until geocoding completes asynchronously)
- State: possible
- Created_by: current user's access code

### 9.5 Post-Capture Enrichment (Asynchronous)

After capture commits, the following enrichment happens in the background while the app is open:

**Geocoding:** System attempts to locate the experience using Google Places API, matching on name and city. If a confident match is found, latitude, longitude, and place_id_google are stored and location_status updates to "confirmed." If no confident match is found, location_status remains "unlocated" and the user sees the location affordance indicator. Geocoding runs automatically with no user action required unless confirmation is needed.

**Image extraction:** If the capture included a URL or screenshot, the system extracts the most representative image and uploads it to Cloudinary. The Cloudinary public ID is stored in the experience record.

**Ratings enrichment:** Triggered by capture as described in Section 11.

Enrichment results update the experience record silently. The user does not need to wait or take action unless geocoding requires confirmation.

---

## 10. Location and Geocoding Model

*[Superseded: see Part II §4.4, §4.5 and §7.7. The rule lives on: a misplaced pin is never a destination.]*

### 10.1 Location Status States

Every experience has one of three location statuses:

**Unlocated:** No coordinates. The experience was just captured and geocoding has not yet completed, or geocoding failed to find a confident match. The experience appears in lists and can be used in all planning flows, but does not appear as a map marker.

**Pending:** Geocoding has returned a potential match but confidence is below threshold. The system presents the match to the user for confirmation before committing.

**Confirmed:** Coordinates are verified. The experience appears as a map marker at the appropriate tier. Spatial overlay calculations include this experience.

### 10.2 Unlocated UI Affordance

Unlocated experiences in any list show a consistent visual indicator — a small location pin icon with a question mark, or the text "Location needed" — displayed inline within the list item. This indicator is not a badge or alert; it is a quiet signal integrated into the item's layout.

Tapping this indicator opens a location resolution panel (slides in, does not block the map):
- Shows the top geocoding match (name, address, map preview)
- "This is correct" button confirms and sets status to confirmed
- "Search for location" opens a map search where the user can drop a pin or search by name
- "Skip for now" dismisses without changing status

### 10.3 Map Marker Rule

**Hard rule: No experience appears as a map marker until its location_status is "confirmed."** A misleading map pin is worse than no map pin. The map must be completely trustworthy at all times.

---

## 11. Ratings Enrichment System

*[Superseded: see Part II §21. Ratings aren't part of the trip product.]*

### 11.1 Philosophy

Ratings in Wander serve one purpose: sanity checking. Users have already discovered experiences through credible narrative sources. Ratings answer a single question: "Is there evidence this place is disappointing?"

Ratings must never:
- Drive automatic sorting of experiences
- Prevent promotion from Possible to Selected
- Be averaged across platforms
- Dominate the visual design of experience cards
- Be used by AI to recommend or discourage any experience

Ratings must always:
- Appear as secondary, compact visual indicators
- Show multiple sources without combining them
- Display discrepancies honestly (a Google 4.6 alongside a Yelp 3.9 is informative — the discrepancy itself has meaning)
- Remain visually subordinate to the experience name and description

### 11.2 Enrichment Timing and Triggers

Ratings are fetched from external APIs under specific conditions:

**At capture time:** If the captured source (URL or screenshot) contains visible ratings from Google, Yelp, or Foursquare, those ratings are extracted and stored immediately as part of capture processing.

**While the app is open — specific triggers:**
1. An experience card is viewed (user opens detail view)
2. A city is loaded on the map (user navigates to a city on the selector strip)
3. Background enrichment process runs for experiences with no ratings or ratings older than 7 days

**When the app is closed:** No ratings enrichment occurs under any circumstances. The system makes no background API calls when closed.

### 11.3 API Implementation

**Google Places API:** Search by name and city, use place_id for detail fetch. Store rating and user_ratings_total.

**Yelp Fusion API:** Search by term (name) and location (city). Match on name similarity. Store rating and review_count. Yelp's international coverage is thinner than Google or Foursquare — if no result returned, store nothing and show nothing.

**Foursquare Places API:** Search by name and near (city). Match on name similarity. Store rating and stats.total_ratings. Foursquare covers international destinations well and serves as the primary fallback when Yelp returns nothing. Note: Foursquare uses a 10-point scale — display ratings as-is without converting to a 5-point scale.

**Matching confidence rule:** Only store a ratings result if the returned place name matches the experience name with high confidence using a standard string similarity library (e.g., Levenshtein distance or Jaro-Winkler). A low-confidence match is worse than no match and must be discarded.

**Silent failure rule:** If any platform returns no result or a low-confidence match, store nothing for that platform and show nothing in the UI. Never show a failed ratings badge, "not found" indicator, or any error state related to ratings. Absence of a platform's rating is completely invisible to the user.

### 11.4 Ratings Display

On experience cards, ratings appear as compact badges below the experience description:

Example: `G ★ 4.6 (1.2k)  Y ★ 4.1 (340)  4sq 8.2 (190)`

Platform abbreviations: G = Google, Y = Yelp, 4sq = Foursquare.

Only platforms with confirmed data are shown. If only Google has data, only Google appears.

### 11.5 Low Rating Warning

If any single platform returns a rating below 3.8 (Google/Yelp scale) or below 6.5 (Foursquare scale), the experience card shows a subtle warning text beneath the ratings badges: "Reviews are mixed on [Platform]."

This warning does not prevent any user action. It is informational only. It does not use alarming colors or prominent visual treatment.

### 11.6 Ratings Conditional Formatting in Lists

When experiences appear in the candidate list alongside the map, ratings provide subtle visual conditional formatting:

- Experiences with strong ratings (Google/Yelp ≥ 4.5 or Foursquare ≥ 8.5) show a subtle positive left border tint (soft green)
- Experiences with mixed ratings (any platform below the warning threshold) show a subtle cautionary left border tint (soft amber)
- Experiences with no ratings data show no border treatment

This formatting is a passive scan signal only. It must be conservative and understated — noticeable on close inspection but not visually dominant. It must never feel gamified or ranking-like.

### 11.7 AI Ratings Synthesis

The AI may use ratings data as one input when generating observations about an experience. When it does, the AI must synthesize patterns from review data rather than repeating raw review text or scores. Example of acceptable AI observation using ratings context: "Several reviewers mention advance reservation is required here." Example of unacceptable behavior: "This place has a 4.6 on Google with 1,284 reviews." The raw score display is already handled by the ratings badges — the AI adds no value by repeating numbers.

---

## 12. Image Storage and Management

*[Superseded: see Part II §16.]*

### 12.1 Cloudinary Integration

All experience images are stored in Cloudinary. The database stores only the Cloudinary public_id, not the full URL. URLs are constructed at render time using Cloudinary's URL SDK, allowing image transformation (resize, crop, format optimization) at delivery time.

### 12.2 Image Sources

Images enter Wander through three paths:

**From URL capture:** When a URL is pasted, the system fetches the page, identifies the most representative image (og:image preferred), downloads it, and uploads to Cloudinary.

**From screenshot capture:** When a screenshot is uploaded, the full screenshot is uploaded to Cloudinary. A basic cropping UI allows the user to select the relevant portion if the screenshot contains extraneous content.

**From manual upload:** User can upload any image file directly from their device.

### 12.3 Image Display

Each experience card shows one representative image. The image is displayed using Cloudinary's transformation URLs sized appropriately for the display context (list thumbnail vs. detail view full width).

If no image has been captured for an experience, show a neutral placeholder — a simple gray area with the experience name. Do not show a broken image state.

---

## 13. The Spatial Canvas

*[Superseded: see Part II §2.3 and §21. Ken (Oct 3): "stop the map".]*

The spatial canvas is the primary UI surface of Wander. It is not one screen among many — it is the persistent foundation that every planning and execution view is built on top of. The City Exploration view, the Day Planning view, and the Execution view are all the same canvas operating in different axis contexts. They are not separate screens.

The canvas consists of:
- A full-screen Google Map (the base layer, always visible)
- A selector strip anchored to the bottom of the screen (the navigation control)
- An experience list panel (slides in from the right on larger screens, drawer from bottom on phone)
- A capture button (persistent, bottom right)
- A "Now" button visible during travel dates (bottom left)
- A History button with unread indicator (top right or accessible from trip overview)

The map is never replaced by a full-screen list. On iPhone, lists appear as partial-screen drawers that leave the map partially visible above. On iPad and Mac, lists appear as persistent side panels alongside the map.

---

## 14. Navigation Axes

*[Superseded: see Part II §1.4 and §21.]*

### 14.1 Overview

The spatial canvas supports three navigation axes. Only one axis is active at a time as the primary navigator. The active axis determines what the selector strip shows. Non-active axes serve as contextual information layers — their data remains visible on the map in a de-emphasized form to provide spatial orientation.

**Cities axis:** Selector strip shows base cities. Map shows all experiences associated with the selected city at full visibility. Transportation segments and route paths are shown as contextual overlays.

**Days axis:** Selector strip shows individual trip days. Map shows the hotel, selected experiences, and nearby possible experiences for the selected day. City context (which base city this day belongs to) is shown as a map label. Transportation segments for travel days are shown as day anchors.

**Routes axis:** Selector strip shows route segments (e.g., Tokyo → Kyoto). Map shows cities along the segment, experiences near each stop, rail stations and transportation hubs along the route, and transportation infrastructure. City-specific experiences appear de-emphasized as context.

### 14.2 Dynamic Axis Role

Each axis can function as either the Navigator (primary selector, determining map focus) or as Context (information shown in de-emphasized form on the map while another axis is primary).

Example: When navigating by Days axis, transportation segments become contextual — they appear on the map but are not interactive selectors. When navigating by Routes axis, individual days become contextual — the day structure is visible but the route is the primary frame.

This dynamic role means the map always shows the full picture; only the interactive emphasis shifts.

### 14.3 Axis Switcher

Above or beside the selector strip is a small axis label showing the current axis name and a chevron: "Cities ▲" or "Days ▲" or "Routes ▲."

Tapping this label opens a small floating chooser with three options. Selecting an option replaces the selector strip content immediately. The map transitions to show the appropriate context. The selected item within the new axis defaults to the most contextually relevant item (e.g., if switching from Days to Cities, the map centers on the city corresponding to the previously selected day).

### 14.4 Selector Strip Behavior (Scrub Bar)

The selector strip behaves like a Live Photo frame selector — a compact horizontal row of labeled items that the user drags across to explore contexts.

- Items are rendered as compact chips or tabs
- As the user scrubs (drags), the map updates in real time
- When the user releases, the strip snaps to the nearest item
- The currently active item is visually distinguished (larger, highlighted)
- The strip supports both scrubbing (drag) and tapping individual items

The scrub interaction model is identical regardless of which axis is active. The axis changes the content of the strip; the interaction never changes. This is a core usability principle — one interaction learned once.

### 14.5 Context Persistence

Switching axes or scrubbing to a new item never loses or resets planning data. Experiences in the Selected state remain selected. Experiences in the Possible state remain in their city association. Nothing disappears — items outside the current view context are de-emphasized, but the underlying data is unchanged and always recoverable.

---

## 15. Three-Tier Map Marker System

*[Superseded: see Part II §2.3 and §21.]*

The map displays three tiers of markers simultaneously at all times — during planning and during execution. There is no mode that hides any tier. The visual hierarchy communicates the relationship between the tiers without requiring labels or controls.

**Tier 1 — Selected Experiences (full weight):**
Bold markers, full opacity, filled style, larger size. These are experiences committed to the itinerary. They are anchored to their day visually. Accommodations and reservations also appear at Tier 1 weight as they are also committed anchors.

**Tier 2 — Saved Possible Experiences (reduced weight):**
Lighter markers, lower opacity, outlined style rather than filled, smaller size. These are experiences the group has captured and is considering. They are present on the map as spatial information — showing where candidates are located relative to the plan — but visually subordinate to committed items.

**Tier 3 — Live Nearby High-Rated Places (ghost weight):**
Very subtle markers, minimal opacity, ghost style. These are places the group has never saved in Wander, surfaced in real time from Google Places API based on the current map view. They represent highly-rated restaurants, museums, landmarks, iconic buildings, and points of interest that happen to be near the current planning or execution context.

Tier 3 markers appear only for places that meet a high rating threshold (Google Places rating ≥ 4.4 with meaningful review count). They are categories: restaurants, museums, landmarks, religious sites, markets. They are not generic POIs.

Tier 3 markers are tappable. Tapping one opens a compact detail card showing the place name, category, rating, a brief description if available, and an option to save it as a new Possible experience in Wander. This card slides in from the bottom or side — it does not block the map.

Tier 3 markers are fetched and refreshed as the map viewport changes. They are never prefetched or cached — they represent what is currently visible on the map. On the Now screen during execution, Tier 3 markers near the current GPS position are especially relevant as opportunistic detour candidates.

### 15.1 Theme Filtering

The map includes a theme filter control that allows the user to filter which experiences are visible by theme. Themes available for filtering: Ceramics, Architecture, Food, Temples, Nature, Other.

The theme filter is a multi-select control — multiple themes can be active simultaneously. When theme filters are active, only experiences matching the selected themes are shown on the map. Tier 3 (live nearby) markers are filtered by equivalent Google Places categories when theme filters are active.

The theme filter control is compact and unobtrusive — a horizontal scrollable row of small theme chips above the selector strip or in the list panel header. Active filters are visually distinguished. "All" is the default state with all themes visible.

### 15.2 Map Interactions

Users can perform the following interactions with the map:

- Tap any marker (Tier 1, 2, or 3) to see a compact summary card
- Expand a cluster to see individual markers
- Drag the map to pan freely
- Pinch to zoom
- Filter by themes (see 15.1)
- The three-tier visual system is always active — no toggle is needed because the visual hierarchy itself communicates the distinction at all times

### 15.3 Passive Spatial Intelligence

The map quietly and continuously reveals spatial structure without requiring user action:

- **Geographic clusters:** Experiences that are geographically proximate naturally cluster, revealing walking groups and natural half-day groupings
- **Items reachable within short time:** Experiences within approximately 15 minutes walking of a current selection are visually distinguishable from those that require major travel — implemented via proximity rings or visual proximity emphasis
- **Items requiring major travel:** Experiences more than approximately 45 minutes walking from the current day's hotel or primary cluster are visually de-emphasized within the Tier 2 display, signaling that they require dedicated travel commitment
- **Natural walking groups:** When three or more experiences fall within a small geographic area, a subtle convex hull or proximity indicator highlights the grouping

These signals are visual and passive. They require no user action and trigger no notifications or suggestions.

---

## 16. Spatial Consequence Visualization (Travel Geometry Overlay)

*[Superseded: see Part II §21.]*

### 16.1 Purpose

When a user is planning a day and promotes experiences into the Selected state, the map should immediately convey how much ground the selected experiences cover. This is a passive signal — it reveals spatial consequence without making a recommendation.

### 16.2 Overlay Behavior

When two or more selected experiences for a given day have confirmed locations, the map displays a travel geometry overlay.

The overlay is implemented as one of the following (Claude Code chooses the most visually clean implementation):
- Smallest enclosing circle
- Smallest enclosing ellipse
- Convex hull polygon

The overlay is rendered as a subtle semi-transparent shape — low opacity fill, soft border — that does not obscure map content or Tier 3 markers.

### 16.3 Numeric Signal

Alongside the overlay, the map displays two numeric signals:

**"Span: 4.2 km"** — the maximum straight-line distance between any two selected experiences for that day.

**"Walking: ~50 min across"** — the implied walking time across that span (calculated as span distance ÷ average walking speed of 5 km/h, rounded to nearest 5 minutes).

Both signals are shown simultaneously. The user understands that transit or taxi reduces the walking time — the system does not state this.

### 16.4 Real-Time Update

When the user drags an experience into or out of the Selected zone, the overlay and numeric signals update in real time. This creates an immediate, visceral sense of the spatial cost of including or excluding an experience.

### 16.5 Transportation Mode Note

The travel geometry overlay always uses straight-line distance and implied walking time. Transportation mode tags on individual experiences (walk, transit, taxi) are used only by the leave-time calculation on the Now screen — they do not affect the overlay. This separation is intentional: the overlay is a planning tool that makes no assumptions about how the group will move; the Now screen is an execution tool that uses the specified mode for precise calculations.

### 16.6 Restraint

The overlay does not suggest routes. It does not suggest optimal ordering. It does not calculate total walking time for the day. It shows only the footprint of the current selection. It is a calm constraint visualization, not a planner.

---

## 17. In-Canvas Promotion UI

*[Superseded: see Part II §21.]*

### 17.1 Concept

When navigating by Cities axis or Days axis, the experience list panel shows all experiences associated with the current context, divided into two zones.

### 17.2 Selected Zone and Candidate Zone

The list is vertically partitioned:

**Selected zone (top):** Experiences promoted into the itinerary for the current day or city context. Items here have a day or route segment assigned.

**Candidate zone (below the divider):** Experiences in the Possible state associated with this city. Not yet committed to the itinerary.

A visible, labeled divider separates the zones. The divider shows the count of items in each zone: "3 Selected · 8 Possible."

### 17.3 Drag and Drop

Each list item has a drag handle (left side, standard grip icon).

Drag behaviors:
- **Drag up across the divider into Selected zone:** Triggers the promotion flow — a compact inline panel appears (not a modal) asking for day or route segment assignment (required) and optional time window. Confirming commits the promotion.
- **Drag down across the divider into Candidate zone:** Demotes the experience back to Possible. Day assignment, route segment assignment, and time window are cleared. No confirmation required.
- **Drag within Selected zone:** Reorders priority among selected experiences. This order is meaningful as a user expression of priority but does not force specific scheduling times.
- **Drag within Candidate zone:** Reorders priority among possible experiences. This order is preserved and meaningful.

### 17.4 Promotion via Tap

Tapping an experience in the Candidate zone opens the Experience Detail view. Within that view, a prominent "Add to Itinerary" button triggers the same promotion flow as drag-to-selected.

### 17.5 Promotion Flow Detail

When promotion is triggered (by drag or tap), the system presents an inline panel (not a modal overlay):
- **Assignment type:** "Add to a Day" or "Add to a Route Segment" — user chooses which
- **Day selector** (if day chosen): shows all trip days with their dates and base city
- **Route segment selector** (if route segment chosen): shows all route segments with origin and destination cities
- **Time window:** optional text field (e.g., "morning," "2:00 PM," "after lunch")
- **"Add to [Day/Segment Name]"** confirm button
- **"Cancel"** to abort without any change

On confirmation, the experience moves to the Selected zone, the map marker transitions to Tier 1 visual weight, and the travel geometry overlay updates immediately.

### 17.6 Capacity Guidance

Wander does not enforce a maximum number of selected experiences per day. Capacity guidance is communicated entirely through the spatial consequence overlay (Section 16) — the growing span distance and walking time signal naturally communicates over-selection without the system imposing a cap.

---

## 18. Day View

*[Superseded: see Part II §3 (the day screen).]*

### 18.1 Access

Day view is the spatial canvas operating on the Days axis with a specific day selected on the selector strip. It is not a separate screen.

### 18.2 Day Structure

A day is organized around anchors — fixed, time-bound commitments. Anchors include:

- **Hotel** (shown at top as the day's base — check-in or check-out details visible if relevant)
- **Transportation segment** (shown as a day anchor when the group moves between cities on that day — includes mode, origin, destination, and any departure time if known)
- **Selected experiences** (shown in priority order, with optional time windows)
- **Dinner reservation** (shown at its scheduled time)

Between anchors, the day has intentional open space. The UI must reflect this openness — dense timeline views are explicitly prohibited. The day should feel spacious and navigable, not packed. Anchors are separated by generous vertical space. The empty time between anchors is represented as breathing room, not as slots to fill.

### 18.3 Exploration Zone

Below the anchors, the day view may show an exploration zone — a neighborhood or district the group plans to explore that day (e.g., "Gion district"). This is a text field the user populates.

When an exploration zone is defined, the map biases its display of nearby Possible experiences to favor those geographically near the zone's name (resolved to coordinates via Google Maps geocoding). This is a display bias, not a filter — experiences outside the zone are not hidden, they are de-prioritized in the list ordering.

### 18.4 Nearby Possible Experiences in Day View

Within the day view, the Possible experiences for that city are shown in the Candidate zone, ordered by proximity to the day's selected experiences and exploration zone. This ordering is spatial and informational — it does not remove or hide any experiences.

---

## 19. Execution Mode — The "Now" Screen

*[Superseded: see Part II §2.4 (Next).]*

### 19.1 Access and Visibility

The "Now" button is visible in the bottom left of the spatial canvas during the active travel dates of the trip (from trip start date to trip end date inclusive). Outside those dates, the button is hidden.

Tapping "Now" opens the execution screen. The execution screen must load immediately from local cache — no network request is required or made for the initial load. All data for today must be available offline.

### 19.2 Four Questions

The Now screen must immediately and unambiguously answer:

1. **Where am I?** — Today's hotel and base city, shown at top
2. **What is next today?** — The next upcoming anchor (experience, reservation, or transportation) based on current time
3. **When should I leave?** — The calculated departure time for the next anchor (see Section 20)
4. **What matters right now?** — Time-sensitive information only: approaching departure time (within 60 minutes), a reservation window that opens soon, a transportation departure approaching. These alerts are specific and factual — no behavioral language, no action encouragement beyond the bare fact.

### 19.3 Today's Full Schedule

Below the four answers, the Now screen shows today's complete day structure — all anchors in chronological order, with a current time indicator showing position within the day. Past anchors are visually de-emphasized. The next anchor is visually prominent. Future anchors are shown at normal weight.

### 19.4 Opportunistic Awareness

If the current time is more than 30 minutes before the calculated departure time for the next anchor, the Now screen map shows Tier 3 ghost markers near the current GPS position. These represent high-rated nearby places (restaurants, landmarks, museums) that could be visited in the available time window. No text suggestion is shown — the markers are visible on the map and tappable for detail. The user notices them or doesn't. The app does not prompt action.

This section requires GPS to be active. If GPS is unavailable, no opportunistic markers are shown.

---

## 20. Leave-Time Calculation

*[Superseded: see Part II §2.4. Walk, Train and Taxi open Google Maps from where the phone is; on the last day her own way to the airport is used.]*

### 20.1 Calculation Logic

For each upcoming anchor with a known location, the system calculates a recommended departure time:

1. Determine destination coordinates (from experience, reservation, or accommodation record)
2. Determine transportation mode (from transport_mode_to_here field on the anchor, default: walk)
3. Query Google Maps Distance Matrix API for travel time from current location (GPS if available, hotel if not) to destination using the specified mode
4. Add buffer time: 10 minutes for walking, 15 minutes for transit, 5 minutes for taxi
5. Subtract total (travel time + buffer) from anchor time to get departure time

**Example:**
- Dinner reservation: 7:30 PM
- Transport mode: walk
- Google Maps walking time: 38 minutes
- Buffer: 10 minutes
- Recommended departure: 6:42 PM

### 20.2 Display

The departure time is displayed prominently on the Now screen:

**"Leave by 6:42 PM"** in large, clear type.

Below it in smaller type: "38 min walk + 10 min buffer to [Reservation Name]"

### 20.3 Dynamic Update

While the app is open, this calculation updates every 60 seconds using the current GPS position as the origin. If GPS is unavailable, the calculation uses the day's hotel coordinates as the origin.

### 20.4 Transportation Mode Default

If no transportation mode is specified for an anchor, the system defaults to walking and shows a small inline indicator: "Assuming walk · change." The word "change" is tappable and opens a compact inline selector for walk, transit, or taxi, which recalculates departure time immediately on selection.

---

## 21. Departure Handoff

*[Superseded: see Part II §2.4 and §3.6 (Send this day).]*

The web application cannot send notifications or fire alarms when the browser is closed or the screen is locked. This is a fundamental web platform constraint. The application handles this by providing excellent handoff to native device capabilities. The timer handoff is primary. The original specification's description of alarm as "most trusted" is superseded by this specification — the timer via Siri is the primary and preferred handoff mechanism for this application.

### 21.1 Primary Handoff: Timer

The primary departure handoff is a timer.

The Now screen displays prominently below the departure time:

**"Set a [38] minute timer"** — displayed as a prominent tappable button.

Tapping this button triggers a Siri deep link pre-composing the command: "Set a 38 minute timer." The user's Apple Watch picks up this timer automatically. The timer fires on the watch at the departure moment.

The timer duration is calculated as: minutes from now to recommended departure time, rounded to the nearest minute.

### 21.2 Secondary Handoff Options

Below the timer button, secondary handoff options appear as smaller, less prominent buttons:

- **"Set alarm for 6:42 PM"** — Opens iPhone Clock app with alarm pre-set to departure time
- **"Create reminder for 6:42 PM"** — Opens iOS Reminders with a reminder pre-set to departure time
- **"Add to Calendar"** — Creates a calendar event titled "Leave for [Destination]" at the departure time
- **"Open in Apple Maps"** — Launches Apple Maps with the destination pre-loaded
- **"Open in Google Maps"** — Launches Google Maps with the destination pre-loaded (shown below Apple Maps)

### 21.3 Share Plan

A "Share Today's Plan" button on the Now screen generates a plain text summary of the day's schedule that can be sent via iMessage, email, or any share sheet destination. Format: day date, hotel, each anchor in order with times, any notes.

---

## 22. GPS Behavior and Offline Mode

*[Superseded: see Part II §15 (offline) and §7.7 (location).]*

### 22.1 GPS Constraints

The application is a web app. It can access device GPS only while the browser tab is active and the screen is on. It cannot perform background location monitoring. The application must behave correctly under all GPS states without ever showing an error state.

- **GPS active and accurate:** Use current position for travel time calculations and Tier 3 nearby markers
- **GPS recently acquired (position is stale):** Use for calculations, show no indicator to user
- **GPS unavailable:** Use hotel coordinates for origin in calculations. Tier 3 nearby markers on Now screen are hidden. No error state shown anywhere.

### 22.2 Offline Mode

Wander implements partial offline support optimized for execution.

**Cached for offline access:**
- Complete data for the current calendar day: hotel, all selected experiences with full detail, all reservations, all notes
- Complete data for tomorrow: same as above
- Trip structure overview: cities, dates, route segments
- All confirmed experience locations (coordinates) for the full trip
- All experience names for the full trip (for search and change log queries)

**Not cached offline:**
- Ratings data (fetched fresh when online)
- Images for days beyond tomorrow (fetched on demand when online)
- Change log entries beyond the last 50
- Tier 3 live nearby markers (always requires network)

**Offline behavior:**
- Now screen loads instantly from cache with no network request
- Day view loads from cache for today and tomorrow
- Map shows cached Tier 1 and Tier 2 markers with a subtle "Offline" indicator in the corner; Tier 3 markers are absent when offline
- Capture is queued: new captures are stored locally and sync when connectivity returns
- Change log updates are queued locally and sync when connectivity returns
- Ratings and images beyond cache show placeholder states

The application must detect connectivity status. The offline indicator is subtle — a small icon, not a banner. Never show stale data as current data.

---

## 23. Change Log, Group Awareness, and Natural Language Search

*[Superseded: see Part II §17.3 (History) and §15.2 (other people's changes).]*

### 23.1 What Is Logged

Every state-changing action creates a permanent change log entry. Read operations are not logged.

Actions that create log entries:
- Experience created (any method: capture, import, manual)
- Experience promoted to Selected (with day or route segment assignment)
- Experience demoted to Possible
- Experience edited (name, description, notes, themes, location)
- Experience deleted
- Day notes edited
- Exploration zone set or changed
- Accommodation added or edited
- Reservation added or edited
- Trip created
- Trip archived

### 23.2 Log Entry Content

Each log entry stores:
- Timestamp
- User display name (e.g., "Ken")
- Human-readable description: "Ken promoted Tokyo National Museum to Day 4 (Tuesday)"
- Entity name at time of action (stored even if entity is later renamed or deleted)
- JSON snapshot of entity before and after the change

### 23.3 Group Awareness Indicator

The History button (accessible from trip overview or persistent navigation) shows a subtle unread indicator — a small dot, not a count badge — when changes have been made by any group member since the current user's last visit to the History view.

The dot is the complete notification system. There are no push notifications, no in-app alerts, no banners. The dot is purely informational. Its purpose is to invite curiosity and awareness of group activity — particularly useful for sparking group conversation about planning decisions. It does not demand attention or convey urgency.

The dot clears when the user opens the History view.

### 23.4 Change Log UI

The change log is accessed via the History button. It displays as a reverse-chronological list of entries. Each entry shows:
- User display name (most prominent)
- Human-readable action description
- Timestamp (relative: "2 hours ago," "Yesterday at 3:14 PM")

### 23.5 Natural Language Search

Above the change log list is a search input supporting natural language queries:

- "Tokyo museum" → returns all log entries mentioning any experience with "museum" or "Tokyo" in the name
- "who moved the cooking class" → returns log entries where the action involved an experience with "cooking" in the name, showing user display name most prominently
- "yesterday" → filters to entries from the previous calendar day
- "Ken" → filters to entries made by the user with display name Ken
- "promoted" → filters to entries of type experience_promoted

Search is implemented using full-text matching across the description field and entity_name field of all log entries. No AI is required — keyword and phrase matching only. Recent entries (last 50) are filtered client-side for speed. Older entries are queried server-side.

Search results display the user display name first and most prominently — the primary use case is answering "who did this?"

---

## 24. Between-Cities Experiences

*[Superseded: see Part II §21.]*

Some experiences are physically located between two base cities — a temple on the route from Kyoto to Nara, a roadside attraction between cities.

**City axis context:** The experience is associated with the preceding city in sequence. If the experience is geographically between Kyoto and Nara, it appears in Kyoto's experience list. The decision to include it is made while planning from the prior location.

**Route axis context:** The experience additionally appears as a potential route stop along the relevant segment. It is shown with a subtle "Along the way" label to distinguish it from base city experiences. Its appearance in route context is additive — it does not replace or change its city association.

**Permanence rule:** An experience's city association never changes when the user switches axes. An experience never appears to vanish or reclassify. The city association is permanent. Route context appearance is supplementary.

---

## 25. Exploration Zones

*[Superseded: see Part II §21.]*

An exploration zone is a named neighborhood or district designated for a day's wandering. Examples: "Gion district," "Yanaka neighborhood," "Shibuya area."

Exploration zones are text fields attached to day records. When defined, the map resolves the zone name to coordinates via Google Maps geocoding and uses the result to bias the display ordering of nearby Possible experiences — experiences geographically near the zone are shown higher in the candidate list. Experiences outside the zone are not hidden.

---

## 26. Trip Overview Screen

*[Superseded: see Part II §2.1 (Home).]*

The trip overview is the entry point to all planning and the only screen in the application that does not center the map.

It shows:
- Trip name and dates
- Cities in sequence with arrival and departure dates and nights count
- Route segments with transport modes
- Count of selected experiences per day
- Count of possible experiences per city
- Total days planned vs. total trip days
- History button with unread dot indicator if applicable
- "Start Planning" button (enters the spatial canvas on the Cities axis)
- "Now" button if currently within trip dates (enters the Now screen directly)
- Your other trips listed below the one you're on (§6.1: each person's own current trip; set-aside trips aren't listed)

---

## 27. Experience Detail View

*[Superseded: see Part II §8 and §3.4.]*

The experience detail view shows the complete record for one experience. It slides in as a panel — it does not replace the map on larger screens.

Contents:
- Representative image (full width at top, placeholder if none)
- Experience name (large type)
- City association and themes (displayed as small tags)
- Narrative description (full text)
- Source reference (tappable link if URL available)
- Ratings from all platforms with last-refreshed timestamps
- Low-rating warning text if applicable
- Map preview showing the experience location at Tier 1 weight (if confirmed) or location needed affordance (if unlocated)
- User notes (editable inline, saves automatically)
- Compact change history for this specific experience (last 3 changes, with "see all" link)

Action buttons:
- "Add to Itinerary" (if Possible state) — triggers promotion flow
- "Move to Candidates" (if Selected state) — triggers demotion (no confirmation needed)
- "Edit" — opens edit mode for name, description, themes
- "Refresh Ratings" — manually triggers ratings enrichment for this experience
- "Delete" — triggers the deletion confirmation dialog (the only modal in the application)

---

## 28. AI Assistant Behavior

*[Superseded: see Part II §7 (Scout).]*

The AI assistant in Wander is passive and advisory. It never acts autonomously on itinerary data. It never uses conversational language or action-encouraging framing. It surfaces observations as plain factual information. It does not say "you should," "consider," "we recommend," or any similar phrasing.

### 28.1 When AI May Offer Observations

The AI may surface observations in specific contexts:

**Spatial clustering:** "These four experiences fall within a 12-minute walk of each other."

**Day density:** "Current Day 3 selection spans 8.4 km."

**Route detour awareness:** "This temple is 90 minutes round trip from the Kyoto base."

**Ratings synthesis (pattern-based, never raw scores):** "Several reviewers note this studio requires advance reservation."

**Comparative selection patterns:** "Most visitors to this area choose two of these four ceramics studios." (This observation is derived from Google Places review patterns and Foursquare tips data — it synthesizes behavioral patterns, not ratings.)

**Import extraction notes:** "14 items found. 3 items were ambiguous and flagged for review."

**Time-sensitive alerts (the only proactive AI output permitted):**
- "Departure for [Anchor] in 45 minutes."
- "Reservation window for [Experience] opens in 10 minutes and fills quickly." (Only when this information is verifiable from review data or known reservation behavior.)

### 28.2 How AI Observations Are Displayed

AI observations appear as dismissible information cards, visually distinct from system UI. They are never blocking. They can always be dismissed. They never modify data. They contain no action language — only facts and context.

Time-sensitive alerts are more visually prominent than general observations but still not modal or blocking.

### 28.3 What AI Must Never Do

- Automatically promote or demote experiences
- Reorder the itinerary
- Delete or hide experiences
- Use conversational, encouraging, or action-pushing language
- Present an observation as a recommendation or instruction
- Average ratings across platforms
- Repeat raw ratings data that is already visible in ratings badges

---

## 29. Trust Model and Immutability Rules

*[Partly superseded: see Part II §1.3 and §4.3. The spirit holds, more strictly: nothing in Wander changes her Guide, and nothing people add is lost on a re-read.]*

These rules are absolute and must be enforced at the application layer, not just the UI layer:

1. **No automatic itinerary modification.** No background process, AI agent, or enrichment task may change the state, day assignment, route segment assignment, or sequence of any experience.

2. **No silent data loss.** Demoting an experience preserves all its data — description, images, ratings, notes. Only the state, day assignment, route segment assignment, and time window are cleared.

3. **No automatic archiving of experiences.** Experiences are never automatically moved, hidden, or removed from the user's view.

4. **Confirmation required for deletion only.** The deletion confirmation dialog is the only modal permitted in the application. All other actions are reversible and require no confirmation dialog.

5. **Change log is permanent.** Log entries are never automatically deleted or pruned.

6. **Ratings never override user decisions.** No rating threshold prevents, blocks, or creates friction for any user action.

7. **The map is always trustworthy.** No marker appears without confirmed coordinates. No travel time estimate appears without a specified transportation mode.

---

## 30. Device-Specific Layout Rules

*[Superseded: see Part II §1.2 and rules/engineering.md § iPhone.]*

### 30.1 iPhone

- Map occupies the full screen at all times
- Selector strip anchors to bottom, above the safe area
- Capture button: bottom right, above selector strip
- Now button: bottom left, above selector strip (visible during trip dates only)
- Experience list: bottom drawer, slides up to approximately 40% of screen height, map remains visible above
- Experience detail: slides up as a tall bottom sheet, leaving map partially visible at top
- Promotion UI: compact inline panel within the list drawer, not a modal
- Change log: full screen from trip overview
- Theme filter chips: horizontally scrollable row above the selector strip

### 30.2 iPad

- Map occupies the right 60% of the screen
- Left 40%: persistent side panel showing experience list with selected/candidate zones
- Selector strip: anchors below the side panel, spans the left panel width
- Axis switcher: above the selector strip in the left panel
- Capture button: bottom right of map area
- Experience detail: slides in as right panel overlay on the map (map de-emphasizes behind it)
- Promotion UI: inline within the list panel, no sheet required
- Travel geometry overlay and numeric signal: always visible on map when applicable
- Theme filter chips: top of the left panel

### 30.3 Mac (Browser)

- Layout mirrors iPad with additional hover states and larger proportions
- Map occupies the right 60-65% of the window
- Left panel: persistent, scrollable, resizable within reasonable bounds
- Hover on list items previews the map marker (marker pulses, map does not pan)
- Drag and drop uses mouse drag with standard cursor feedback
- Keyboard shortcuts for common actions (Claude Code implements using standard conventions)
- The application must be fully functional in a standard desktop browser with no extensions required
- Theme filter: top of left panel, same as iPad

---

## 31. External API Dependencies and Failure Handling

*[Superseded: see Part II §20.1.]*

### 31.1 Google Maps JavaScript API

Required for: map rendering, clustering, geocoding, travel time calculation, Tier 3 nearby place discovery.

Failure handling: If Google Maps fails to load, display a message "Map unavailable — check connection" and present the experience list in full-screen list mode as a fallback. All list-based planning features remain functional without the map.

### 31.2 Google Places API

Required for: ratings enrichment, geocoding confirmation, Tier 3 live nearby markers.

Failure handling: Silent. Failed calls skip enrichment for affected experiences. No error state shown. Retry on next trigger event.

### 31.3 Yelp Fusion API

Required for: secondary ratings enrichment.

Failure handling: Silent. Show only Google and Foursquare ratings when Yelp calls fail. Never show a Yelp error indicator.

### 31.4 Foursquare Places API

Required for: tertiary ratings enrichment, international coverage.

Failure handling: Silent. Same behavior as Yelp failure handling.

### 31.5 Cloudinary

Required for: image upload and delivery.

Failure handling: If upload fails, store the experience without an image and show the placeholder state. Retry upload on next app open. Capture is never blocked by image upload failure.

### 31.6 General API Failure Philosophy

Core functionality — viewing the itinerary, using the Now screen, accessing the change log — must never depend on third-party API availability. All critical data lives in Neon PostgreSQL. The application degrades gracefully and silently when external services are unavailable. Users should rarely if ever see an error state caused by a third-party API failure.

---

## 32. Implementation Priority Guidance for Claude Code

*[Superseded: Part II describes what was built; CLAUDE.md holds the working rules.]*

Claude Code should implement features in this sequence to ensure a usable application exists at each stage:

**Phase 1 — Foundation:**
Database schema (complete, as specified in Section 6), authentication (access codes with display name pairing), trip creation, city/day/route segment structure, basic experience capture (manual entry only), basic list views, change log writing, Railway deployment.

**Phase 2 — Core Planning:**
Google Maps integration, three-tier marker system (Tier 1 and 2 from saved data first, Tier 3 as subsequent addition), selector strip with Cities and Days axes and scrub behavior, drag-and-drop promotion UI with both day and route segment assignment, basic day view, travel geometry overlay with real-time update.

**Phase 3 — Capture Enrichment:**
URL capture with page parsing, screenshot upload with OCR, Cloudinary image integration, AI extraction for trip import documents with review-before-commit flow, list-format capture choice flow.

**Phase 4 — Ratings and Geocoding:**
Google Places geocoding with location status flow and unlocated affordance, Google Places ratings, Yelp ratings, Foursquare ratings, ratings display with conditional formatting, theme filtering on map.

**Phase 5 — Execution:**
Now screen with four-question layout, leave-time calculation with Google Maps Distance Matrix, transportation mode default and override, timer handoff via Siri deep link, secondary handoff options (alarm, reminder, calendar, Apple Maps, Google Maps), offline caching for current and next day, GPS fallback behavior.

**Phase 6 — Intelligence and Polish:**
Routes axis with rail station markers, between-cities experience handling, Tier 3 live nearby markers, change log natural language search, group awareness dot indicator, AI observations (spatial clustering, day density, detour awareness, comparative patterns), share plan feature, exploration zone geocoding bias, passive spatial intelligence signals (proximity rings, reachability de-emphasis).

---

## 33. Closing Directives for Claude Code

*[Superseded: Part II describes what was built; CLAUDE.md holds the working rules.]*

These directives summarize the non-negotiable implementation requirements. Each represents a decision made explicitly by the product owner that must not be revisited or overridden:

- **The spatial canvas with Google Maps is the center.** Build it first. Every other screen is secondary.
- **The three-tier marker system is always active.** Planning mode and execution mode show the same map. There is no mode switching that hides tiers.
- **The selector strip scrub interaction must feel smooth and immediate.** Map transitions must be fast. One interaction model, always.
- **Capture is always instant.** The user never waits for enrichment, geocoding, or image processing before the experience is saved.
- **No experience appears on the map without confirmed coordinates.** No exceptions.
- **Ratings are a background layer.** They never sort. They never block. They never average across platforms.
- **The change log is permanent.** Every state change is logged from day one of development. Never pruned.
- **The Now screen loads from cache.** No network request required or made for initial load.
- **Timer via Siri deep link is the primary departure handoff.** Build it before alarm and calendar options.
- **Railway single-deployment architecture.** No split deployment. Frontend served as static files by Express.
- **Cloudinary handles all images.** No images in the database. No images on Railway filesystem.
- **Access code authentication only.** No OAuth. No passwords. Format: CODE:DisplayName pairs in environment variable.
- **Each person on their own current trip** (Nov 16 2026, §6.1). Finished trips keep all their data and their last-day
  look.
- **Promotion supports both day assignment and route segment assignment.** Both paths must be built.
- **The app is smart, never chatty.** No action-encouraging language anywhere in the UI. The only proactive output permitted is time-sensitive factual alerts.
- **No modal dialogs except deletion confirmation.** Everything else slides, opens inline, or draws from the bottom.
- **Visual density reflects travel reality.** Open space is intentional. Dense timelines are prohibited.

---

*End of Part I (Wander Master Specification v3.0)*


---
---

# Part II — Wander as built (October 2026)

Part II describes Wander as people use it on the Japan trip. It was written on Oct 15, 2026 from CHANGELOG.md (every
entry from Sep 27 on, and the March–April entries marked "SPEC UPDATE NEEDED"), CLAUDE.md, rules/engineering.md and
rules/tone.md. Where Part I and Part II differ, Part II wins. Where two changelog entries differ, the newer one wins.
Ken's words are quoted with their dates. Lines marked (Claude) are the engineer's reading beside them.

Keeping it current: every batch that changes behaviour updates this part in the same pass as its CHANGELOG entry. Ken
(Oct 13): "Product spec should be up to date!" and "yes. Always! Should not need my approval!"

---

## 1. What Wander Is Now

### 1.1 Purpose

Ken (Apr 11 2026, reconfirmed Sep 27): "Wander is a value-add front end to Larisa's Japan Guide."

Larisa's Guide is the Google Sheet she built for the trip: an Itinerary tab, a tab for many key days, dining
reservations, hotel notes, pasted emails, pictures, to-do lists. Wander reads a copy of it and never changes it. Wander
makes her plan easy to use on a phone during the trip: what's next, what today holds, what not to miss, how to get
there, and answers to questions about any of it.

Ken (Oct 1 2026): "be creative… friends travelling to a new location with new culture, style, foods… hand built for
the individuals instead of mass appeal… 10 or more exciting yet safe-to-implement ideas."

Ken's ambition (Sep 27; a close paraphrase, his exact words weren't recorded): Wander seduces people, Larisa included,
into seeing it as a parallel tool that earns its place as the main window into the plan through its charm, its ease
and its usefulness. Larisa is the final judge, comparing it with her own sheet.

The design standard. Ken (Apr): "UX for non-technical users resulting in delight without having to be trained".

### 1.2 The people

Four travelers, with accounts named Ken, Larisa, Andy and Julie. Ken (Oct 10): "They see themselves as andy and Julie.
The initial was yours. And the initial seems to have caused a problem".

- **Ken** looks after Wander. He is the trip's first member (the "organizer" in Wander's words), and a few actions are
  his and the person who added a thing (removing from Maybes, removing a phrase from everyone's card).
- **Larisa** owns the Guide. Wander speaks to her about it as hers: "your Guide", "your tabs", "your plan for the day".
- **Andy and Julie** join a week after Ken and Larisa. For any Japan date when someone is still at home, Wander says so
  and keeps the others' plan apart (§18).
- Everyone carries an iPhone 16 or later. Screens are reviewed at 393, 402 and 440 pt wide and on iPad. The 375 pt SE
  must work but isn't polished for.

Wander speaks to the person holding the phone. Larisa sees "your Guide"; Ken sees "your rail sheet"; everyone else
reads "Larisa's Guide" and "Ken's rail sheet". Wander's own lines never talk about the reader in the third person
(Sep 30, Oct 5, Oct 10).

### 1.3 The rules that govern every screen

1. **Downstream of Larisa's Guide (hard rule, Sep 27).** Her sheet is the master. Ken (Oct 2): "The ONLY reason for
   non-live connections is the danger of you changing something or deleting something or destroying something she
   created." Nothing in Wander writes to any sheet. Google access is read-only, so Google itself would refuse a write.
   A trip read from her Guide can't be deleted. Scout's tools for restructuring the trip are withdrawn (§7.9).
2. **Lightweight planning only, inside her plan's open space.** Ken (Sep 27): "which of 3 restaurants", "what Andy and
   Ken do on the spur of the moment while Larisa and Julie are at a ceramics demonstration". Days, cities, hotels and
   tours are her Guide's job. Ken: "no non-Wander workflows". Ken (Sep 27): "May change while on the road, but it's
   the right start."
3. **Faithfulness with judgement.** Ken (Oct 2): "everything in the spreadsheet is data". Ken (Oct 10): "Faithfulness
   continues to be Key. But your judgement as head of engineering with faithfulness as a goal is just as important.
   Perhaps more because 'you are the head of engineering creating a great product that has faithfulness at its
   core.' This optimization would be clear to a human." (Claude) Two questions of every fact on screen: is her word
   kept exactly, and is this the best a traveler can have right now? When they differ, both show: live first, hers
   labelled hers.
4. **Scout never lies (Sep 29).** Ken: "one scout error when asked when or where something is happening can overwhelm
   multiple correct answers." Ken (Oct 2): "if they go to the airport on the wrong day because of Wander, I will never
   hear the end of it". Ken (Oct 13): "Why hide rain if a legitimate forecast has it? If it is real, use it. If not,
   don't. Scout does not lie." The same honesty applies to every screen.
5. **Disagreements are shown, never settled.** When her tabs, her pictures, Ken's rail sheet or a file someone sent
   differ on a time, a place or a booking, Wander shows both and where each comes from. It never picks one.
6. **Done or out of date isn't shown.** Ken (Oct 14): "You don't change her sheet. You add value to it. So if it is
   done or out of date, you don't show it" · "Just don't show it in wander".
7. **Personal information.** Ken (Oct 4): "unless the info passes through the vault in a safe way, Wander should not
   surprise people by surfacing their personal info." (§19)
8. **Each fact once.** A booking, a disagreement or a deadline is said in one place on a screen, with a pointer from
   anywhere else that needs it (the day screen review, Oct 4).
9. **Words.** The test in CLAUDE.md §5: could this string appear unchanged in Jira, a banking app or a form builder? If
   yes, rewrite it. Ken (Oct 2): "remember to use table for two, and don't use ambiguous nouns." The full rule is
   rules/tone.md.
10. **Nothing moves under the reader.** (Claude) A card arrives in a screen's first drawing or waits for the next
    visit. One ask per visit, in a fixed order. Layout shift stays under 0.1. Most of the Oct 10 audit fixes were
    this.
11. **Chat parity for Wander's own additions.** "anything that can be done by the visual UI should be able to be done
    by the agent" (Apr). When a screen changes something Wander owns, Scout has a matching tool, and the reverse.
    Never for anything read from her Guide. Ken (Oct 13): "Good job ensuring scout can reorder like a user. that is
    big picture thinking. Keep it."
12. **What matters is Japan.** Ken (Oct 13): "Focus on what matters to users in Japan. Wander must be honest, no bugs,
    usable with no training and no manual. What it says about Japan to andy and Julie while in California is not
    important."

### 1.4 The screens

The bottom bar, on every screen: **Home · Today · Notes · Scout · Budget · Convert · Phrases** (Ken, Nov 25
2026: "Last 3 buttons on right in menu should be budget >> convert >> phrases (so from left, home, today, next, notes,
Scout, budget, convert, phrases)"; then Dec 3: "I see there is still a today button and a next button on the nav bar.
I still think those probably can be intelligently combined, maybe with a today page that has a floating and always
visible now button"; Dec 4: "today is supposed to completely include the functionality of next"). Next left the bar on
Dec 4 2026 and is part of Today (§2.4). Convert shows only on a trip whose money Wander converts and that isn't over
(§23), so Japan's October bar has six. The tab whose screen is up wears the selection pill; Scout's while its panel
is up. The to-dos open over Home, so Home stays lit under them (Dec 13 2026: with nothing lit, Scout's ink capsule,
there on every screen, read as the chosen tab on Ken's screenshot of a reminder's to-dos).

**The Now button** (Dec 4 2026). On today's page, one maroon capsule (the now-line's maroon) sits 8 pt above the bar,
16 pt from the right, at least 44 pt tall, always in view while the day scrolls. It says the very line Today lights:
"Next · in 30 min · Cooking class ↓" or "Now · Kappabashi Dougu Street ↑", one line, ending "…" when long; the arrow
points the way to the line, and there is none while the line is in sight. A tap brings the line up just below the top
bar, on Today itself, where its photos and Walk / Train / Taxi are. After 6 PM with nothing timed left it reads
"Tonight and tomorrow" (or "Tonight") and goes to those. With nothing to go to (a day whose times Backroads sets,
mid-day; before a person's first day; after their last) it is not shown. Not on any other day, Home, Notes or Budget;
it steps aside while a box is being typed in, while Scout's panel or slim bar is up and while Show me around runs. It
shows only once the day's page has drawn and is today, so it never names a line from a page that's gone. While it
shows, the day's room at its foot grows by its height, and the "No signal" and "new changes" notices sit above it. It
is part of the bar's own box (placed above the row), so it moves with the bar wherever the bar is placed. Every item is the same width and height with the same 11 pt label (10 pt on a
phone under 390 pt wide), and the icons are one drawn family: Convert a banknote's outline with the day's money sign
in it, Phrases the language's letter (V, 日) in a small outlined tile. The screen you're on has a soft pill behind its
item, its icon filled and its label heavier and darker; before Nov 25 the two differed only by two browns. **Scout
stands out** (Ken, Nov 25: "I like scount being integrated in the menu, but it should pop out more"): a white speech
bubble on a dark capsule, the one filled item in the bar, with a darker, heavier label. Where: components/BottomNav.tsx,
components/barSlot.ts (the slot every item shares).
**The bar floats on glass** (Ken, Nov 25 2026: "Build it to the standard for apple. do your best to specifically
mitigate the risk"), as iOS's own tab bar does: one rounded capsule, 6 pt in from the screen's sides (4 on a phone
under 390 pt wide) and lifted off its bottom edge (20 pt on an iPhone, 6 on an iPad, 4 in a browser tab), 62 pt tall
(52 in a browser tab), its items 54 pt (44). The page shows around it and softly through it: 86% warm paper over a
blurred, richer copy of what is passing underneath, with a soft shadow. Every screen still ends clear of it, so the
last line and the last button are never under the glass. Only the capsule takes a touch: what shows beside it (wide
on an iPad) can be tapped. With iOS's Reduce Transparency on, or in a browser that can't blur, the capsule is solid
paper. While Scout's slim bar is showing, the strip behind the capsule is the slim bar's own paper, so the two read
as one sheet. The risk was Oct 9's (a change to the bar's box broke Scout's panel on the iPhone), so the bar's box is
unchanged to the point on every device (same place, same height, same placement in the Home Screen app) and only
what is painted inside it changed: Scout's panel, its slim bar, the notices above the bar and every page's room at
its foot measure from the same box as before. Where: components/BottomNav.tsx, index.css (.wander-bar), checked by
session-tools/december/glass-bar-check.mjs against the old build's measurements. **Today** (Oct 16, where Maybes was — Ken: "Replace 'maybes' with 'full itinerary for today'") opens
the traveler's own today's full day page and is lit there; Maybes opens from a row on Home. Budget took Actions' place on Oct 15 (Ken: "There seems to be no need for the [Actions] button in
the main navigation menu, so you can replace that with budget"); to-dos and deadlines open from Home (§11). Budget's
icon says who pays next (§9.9). Tapping Home while on Home closes any open panel and Scout and goes back to the top. A dot on a tab means
something new there.
**A bar that starts small** (Batch 224, Dec 19 2026) is built behind the start-simple switch and is OFF: everyone sees
the bar described above. §28 says what the switch would show.

**A screen opens at normal size** (Ken, Dec 3 2026: "When I enlarge the homepage and then tap on a day, that page to
which the tap links comes in enlarged; it should not come in enlarged"). To the iPhone, Wander is one page, so a
pinch used to stay when the screen changed. Now, when a screen changes while the page is enlarged (a tap in the bar,
a day in the calendar, a link, Back), the new screen is at normal size, and a pinch enlarges it again at once. A
sheet or panel opening over a screen is not a screen change: the size stays the person's. At normal size nothing is
touched, and nothing on the first screen Wander opens on. How: a page can't ask an iPhone to zoom out, so the page's
size rule is restated with its largest size held at 1 for 0.3 s, then put back as written; the size is watched for
0.6 s after the change, since a browser can put a screen's old size back on Back. Limit: Safari in a tab may ignore
the held size; the Home Screen app is expected to obey it, and only an iPhone can show that. Where:
components/NormalSize.tsx, alone (rules/engineering.md, "iPhone"); checked by
session-tools/december/batch140-walk.mjs with the browser's own two-finger pinch, and by scout-panel-check.mjs.

Other screens: a day (tap any day on Home's calendar), the budget page, the story of the trip, the whole trip on one page, History ("What's changed in
Wander"), People, Settings, Profile (travel documents), How Wander works, the ticket pickup page, and Ideas for Wander.
The old Plan screen's address now opens Maybes. *[Since Dec 17 2026 both addresses open Home: §8.]*

---

## 2. Home and Next

### 2.1 Home

Home is the trip at a glance, with today first. (A Home that leads with what's next, Batch 224, is built behind the
start-simple switch and is OFF: §28.) From the top:

- **The header** is one row: the trip's name with ▾ and its dates, then "🔍 ? History ⚙ <your name>" (Sep 30; the
  magnifying glass, search the trip, Dec 12 2026, §2.5). The ▾
  lists only trips you're on that were read from her Guide, each with its dates and when the Guide was read.
- **Wander ideas** (Ken and Andy only): a small amber chip with a sparkle that opens Ideas for Wander, with a dot when
  something there is new (§12).
- **Today's weather**, one line just under the dates: "63‑73°F, rain 18% (.09")" with **Go to today ›** at its right.
  Ken (Oct 13): "Can it be one line of: 63‑74°F, rain 6%      Go to today ›". It shows only on your own days in Japan,
  so it needs no place name; a screen reader hears where it's measured. When her plan takes you somewhere other than
  where you sleep, a second line follows, each line naming its town, in the order the day is lived. On a travel day,
  from noon in Japan, tonight's town leads. Rain hours aren't on Home: Ken asked for one line there (§6).
- **The trip map** (§2.3).
- **The Today card** (§2.2), or before the trip the countdown and your first days, or after it "Welcome home".
- **The calendar**: every day of the trip in its city's colour with a small map (hidden when Google's maps can't be
  reached), a "B" beside the date on a Backroads day ("B · with Backroads" under it), today ringed. Every day is one
  tap. It stays after the trip, and once the trip's last day is past each square takes its city's colour strongly over
  the small map (Nov 15: at a quarter over Google's grey streets every day read washed out). A square whose day a
  forecast reaches carries a small drawn sky and the day's high at its foot (§6.8; Dec 3 2026); a day further off
  carries its town's average high for the month with a * (§6.8; Dec 10 2026). On a trip built from a
  plan, each square inside a person's own days shows their own city, its colour and its forecast (§22.7); days outside
  them show the day's city, as before. Ho Chi Minh City reads "HCMC" in the calendar only: the long name pushed the date
  out of its square (Batch 155, Dec 7 2026).
  It sits just under the Today card, above the budget line. Ken (Dec 3 2026): "please move the calendar just above the
  line for budget. The logic of the map then photo at top , and then today, and then the overview is compelling, but
  the overview is very important, so I hate to see it buried."
- **Home's list** (Batch 177, Dec 11 2026), under the calendar: one white card, every row alike, an icon, a title and
  a line saying what it opens. Ken (Dec 11 2026): "The lower home page attached looks like what it is: build built over
  time without a plan. I'd forgotten there were to do items and see that's where the new items went. Reconsider, try a
  few things, test with an agent, pick the best." Three layouts were tried (this list; the to-dos on a card of their
  own over the rest; tiles); a fresh judge picked the list. The rows, in order:
  - **To-dos and deadlines**, saying what is yours: "3 for you. First, Tue, Jan 5: Verify ZIPAIR meals and blanket kits"
    in amber; one: "One for you. <day>: <title>"; none: "Nothing for you to do right now", quieter (Batch 232m-2). Counted as the to-dos
    screen counts (§11; frontend lib/todoSummary): your open to-dos, and your deadlines in the next two weeks that ask
    something of you; "first" is the soonest date ahead (a deadline, a due date or a reminder). It opens the to-dos.
  - **Weather, day by day** (§6.9), so long as one of your own days is ahead.
  - **The whole trip on one page** (§4.6): "Every day: beds, booked meals, flights and trains".
  - **Maybes**: "Ideas anyone on the trip can add, city by city". *[Removed Dec 17 2026: §8.]*
  - **The story so far**, during the trip.
  - **People on this trip**: the organizer reads "Who's in, and letting someone in"; others "Who's using Wander on this trip".
  - **Everyone's WanderMints today**, the organizer only.
  Over the card, once a payment is kept, **the budget line**: the next action only — "Who pays next: KL Ken & Larisa ·
  ¥23,475 to be even". A tap opens the budget page (§9.9). Before anything is kept there is no line (Budget is in the
  bar). Ken (Oct 16, replacing his Oct 15 "a button on the homepage that actually shows the total"): "people do not want
  to be reminded how much they've paid. They simply want to understand the next action, which is who pays next and
  what the difference is."
- **Quiet notes**: the Safety tips note under the day's card (§6.7); and one ask per visit, in order, the leaving card,
  Face ID, then the welcome (§17.1).
- **Your Guide, tab by tab**, with Find a word (§4.6).
- **Recent activity**: what people did in Wander (maybes, shared notes, picks, plans added), in a card like Home's list. One person's quick changes
  of mind on one line within half an hour merge into the latest. Something added and taken back is left out (History
  keeps both). A private note never appears.
- **A Maybes line** when there's something new: "Andy has a maybe for Tokyo: "…" · and 1 more ›". No phone alerts. *[Removed Dec 17 2026: §8.]*

**The leaving card** (Oct 2). For anyone whose own first flight is after the trip begins (Andy and Julie), once a day
before they leave: "You leave in 10 days", "You leave tomorrow", "You leave today · Safe travels." It shows their
flight as her Guide has it and one fact about Japan, a different one each day, each checked against published sources.
It shows only if it's ready before they've touched anything, with nothing else open; otherwise on the next visit. Ken
(Oct 10): "conflict in the UI since both are early and unexpected info… Overlap, race condition". Ken can preview it
with a setting: "If Julie and Andy open Wander today, this is what they'll see:".

**Your own days** (a plan trip, Nov 30 2026). A person's days on the trip can be fewer than the trip's (§22.3), and Home
follows them. Before a person's first day, for someone with no flight or check-in of their own in the plan, the card
reads "You join the trip in N days" (tomorrow: "You join the trip tomorrow"), shows that day's lines that name them or
everyone, and "Your flights aren't in Wander." under "See the day ›". Wander knows the day they join and not the day they
leave home, so it never says "You leave". Someone with a flight or check-in of their own reads "You leave in N days" as
before; over the city's photo band it reads "You leave tomorrow for" ("You leave in N days for") above the city they
fly to (Batch 241 round three: "YOU LEAVE TOMORROW" over "Hanoi" read as leaving Hanoi). Next says the same count, then "Here's your first day. Your flights aren't in Wander." When the list has
someone leaving before their first line (Batch 156, Dec 7 2026: four people fly the day before their first line, a hotel
check-in), their first day is the list's: "You leave in N days" counts to it, with "Your flights aren't in Wander.", and
on that day Home says under the day's heading "You leave today. Your flights aren't in Wander." A person whose first flight in the plan leaves from a clock more than three hours from their phone's (Batch 165, Dec 10
2026: a flight from Seoul, read at home in the United States, said "You leave in 2 days" with Korea's time) reads "You
land Wed, Dec 23" with no count of days, and "Your flight to Seoul Incheon isn't in Wander." under "See the day ›". With
the phone on that airport's clock the flight's day is the day they leave, and neither is said. A person whose first
flight is held as its landing alone, with no take-off row (§9.6; Batch 215d, Dec 19 2026: a landing in Hanoi from
Tokyo Narita, read at home in California, said "You leave in 2 days" for a day they don't leave), reads the same: "You
land Wed, Dec 23" on the landing's own date and clock, "Your flight to Tokyo Narita isn't in Wander." under it, and on
that day "This is your first day. Your flight to Tokyo Narita isn't in Wander." With no "From …" in the row: "The
flight before it isn't in Wander." With the phone within three hours of the landing's clock, neither is said (the
rule is lib/guideDisplay.ts firstFlightFromAfar and landingHasTakeOff). On a person's last day
with no flight of theirs on it or after it, Home says "Your flight home isn't in Wander." The calendar shows the
days outside a person's own paler, each still one tap, with "The paler days are before you join and after you leave."
under it. With the same days as the trip, nothing is paler and the line is absent. On a trip built from a plan, a square
outside the person's days names its city only when that city is theirs on one of their own days (§22.7; the same set as
the map's stops). Otherwise it shows the date alone on the calendar's blank-cell colour, with no town, picture, edge
colour or forecast, and is spoken as the date. Tapping it still opens the day (Ken, Dec 7 2026: a person not going
somewhere should not see it as theirs).

**If Google's map won't load**, Home opens at the trip's name without the map, and the phone tells Wander's server why
(Oct 15).

### 2.2 Home's Today card

During the trip the Today card is today from her Guide, on Japan's date for you:

- **The city's photo across the top** (Nov 30 2026; a day whose city is in the trip's countries). A band 104 pt tall
  holds the city's kept photo (the day screen's own, §3 and §16), with the card's heading ("Today · Saturday, Dec 26")
  and the city's name on it in white, and the photographer's line small at the top right, on its own dark tab so
  it reads over any photo; a sight's name longer than 34 characters keeps its part before the first comma. The band's
  height never changes: until the photo arrives, or with no signal, it is the city's pastel with dark words, and nothing below it
  moves. On the day you fly out, before your first night in the trip, the band says "On the way to Hanoi" in place of
  the city's name. On a day that crosses a border (Dec 30) it names both towns all day: "Hoi An → Siem Reap" (§22.2).
  The before-trip card ("The trip starts in 14 days") has the same band, with the city of your own
  first day.
- **One mark per row** (Nov 30 2026). A row with a time shows the time. A row with none shows its kind's mark (the day
  screen's own: 🧭 🍽 🛎 🧳 🚐 ✈️ •) in the same column, never both. A day with no time anywhere has a narrow mark
  column. Rows have the same space above and below. A row that is someone else's ("For …") reads in a quieter colour
  than your own. The tour's own "Backroads …" line wears the compass here, on Next and on the day screen. On Next the
  "Tomorrow ·" line sits under a hairline, clear of Walk and Taxi.
- Her open question about today comes first ("Still open in her Guide: …"), unless her own line marks it done.
- Her Itinerary line for the day leads, saying whose it is when it's someone else's ("— For Ken & Larisa"). From
  6:00 PM, another party's untimed day lines are left off Home (their evening lines stay): at 11:30 PM a person
  arriving read Ken and Larisa's morning as still ahead (Dec 11 2026). Short
  untimed bits share one line: "In her Itinerary for today: "…" · "…"".
- Then the day in time order: her timed lines, your booked trains, flights, bookings. A train, a flight, a booking,
  a line to a station or airport, and a line still waiting for a pick ("Lunch · 2 places to choose from ›") are never
  folded away. When other lines are left out, "and 9 more from 11:35 AM ›" sits at the gap and opens the day there.
- **Now** and **Next** by the clock (§2.4). A booked meal under way is "Now · <restaurant>, booked for 6:00 PM" with its
  confirmation, for two hours, with the restaurant's checked photos and "Maps ↗" to its address; tapping it opens Today
  at that line (Oct 16, stability walk 2: at 7:30 PM it had no photo and the only Maps on Next went to the hotel).
  A meal that is a line of the plan's day with no confirmation carries an hour someone suggested, so it is the hour
  alone, "Now · Leisurely breakfast at Hôtel des Arts, 8:00 AM"; "booked for" is said of a meal with a confirmation or
  from a bookings tab (Batch 165, Home and the day).
- **Tonight**: where you sleep, both hotels when her Guide lists two, each one tap to Maps by its name. The check-in
  row leaves once you're there.
- **Tomorrow**: the earliest of her Itinerary, her day plan and your booked trains. "her Guide lists two places" when
  it does, never a pick.
- **Your deadlines** in the next few days, said by whose name the booking is under. Charges that have started sit under
  "Now in effect". A free-cancellation day says "Last day … Nothing to do unless plans change", never a gold deadline.
  On a plan trip a tap on a deadline or an "Open now" line opens its own line on its day (Dec 3 2026).
- **Earlier today: … ›** folds the morning's check-out and the lines that only got you here, once you've reached
  tonight's place (§2.4). A check-out is behind you once the day has moved on: a line of yours that is not a meal has begun,
  tonight's check-in is behind you, or its own hour has come (with no hour, noon). Breakfast alone never folds it away
  (Batch 165: at 8:30 AM it sat under "Earlier today" with the 8:00 breakfast). On a plan trip a line with no hour
  that she names for the night or the evening ("Christmas shopping night") belongs to the evening: it keeps its place
  after the day's timed lines and is never folded under "Earlier today" at 6:00 PM (Batch 165: at 7:15 PM on Dec 24
  it was folded away with the 1:00 PM lunch). A hotel line is never read this way. On your first night, or a day before
  it, with no flight of yours in Wander, the hour you arrive isn't known: tonight's check-in is never folded (Batch 169:
  at 11:30 PM on a family's arrival night it read as done). On a plan trip the line you are on stays out of the fold
  for its first hour, or until its own end, or until your next timed line begins, and Home says it as **Now** (Batch
  171: at 5:30 PM a 5:00 PM food tour was folded and Home showed nothing for the evening; a person running late looks
  for the meeting place in that hour). Your last timed line of the day stays out of the fold three hours from its
  start, on the day page and on Home alike, by one shared rule (Batch 232r: at 7:05 PM a traveler on the 6:00 PM food
  tour found it folded under "Earlier today"). The lines before it fold as before. A flight folds when it leaves. A line the
  day's untimed lines follow before your next timed one stays under way thirty minutes from its start, then folds
  (lib/guideDisplay FOLLOWED_HELD_MIN, with the server's copy in services/planUnderWay): those lines are lived after it,
  and a person running late still reads where to meet (Dec 25: the 10:30 meeting, then the tour's orientation and
  walk; Batch 250: a guided riding day, "8:00 AM Meet outside by the bikes", then the morning ride, the lunch and the
  afternoon as lines with no time, which stay on the page until the next timed line begins). Before Batch 250 such a
  line folded at its own minute.

Before the trip, the card says "You leave in N days", shows only your own lines and the deadlines in the next two
weeks, and says where the others are now (§18.3).

On a Japan date you're still at home, Home's now and next only take lines that name you; the others' lines sit under
"The rest is the others' plan." That sentence is left out when a row under it is yours (a line that names you, a train
of yours), and the day screen's "The rest of this day is the others' plan." when a line of the day names you (Batch
232o).

After the trip: "Welcome home, Ken." with the trip's days and places, a way into the trip notes (or an offer to write
some), "The story of the trip ›" (§9.8; Next links to it after the trip too), and the last day. While the flight home
is in the air: "Should be in the air"; after it lands, "Safe travels
home." Each person's own trip is counted. The city the trip leaves from is not one of its places: that is the first day's
city only when no hotel of the trip is in it (Japan began in San Francisco; December begins in Hanoi, which counts;
Nov 30 2026).

**A plan trip's day with no clock** (Nov 30 2026). A tour's lines have an order and almost no times, so Home's card does
not wait for a clock. It lists the lines still ahead for you in the order the day is lived, in one style of row, with no
"In the plan for today:" quotes. A line is behind you by the rules in §2.4. When no row shown has a time, the empty time
column is left out. The next line with a time sits among the rows at its place, and the separate Next box and the list of
check-outs are not drawn while the rows hold them. "and N more ›" opens the day at the first line Home left out. On Dec 26
at 7 AM the card lists check-out, shuttle, flight, bike fitting, biking, "and 3 more ›" and Tonight. At 6 PM it lists
the Citadel walk and dinner.

**A person's own last day** (a plan trip). After their last day, Home says "Welcome home" even while the trip goes on.
On their last day there is no "Tonight", and past it no "Tomorrow". The last day is the person's own (§22.3). The other
days stay open to everyone.

**Batch 241 (Dec 22 2026).** "The others today" leaves out their lines that are over, by the same clock rule as a
person's own lines: a timed line two hours after its start when the plan gives no end, else at its end; an untimed line
once a later timed line of the same people has begun. With none left, the heading goes too. When the person's own
tomorrow holds a time the plan moved, Tomorrow stands above "The others today", so "5:30 PM · was 5:00 PM" is on the
first screen at any hour. The link that ends today's own lines reads "See all of Today ›". Home's "What changed" row
names the newest change for every person (it was a planner's only); a time moved in the plan is not in that change list.

**Batch 242 (Dec 23 2026).** Nothing of tomorrow stands above anything still ahead today: "The others today" always
comes before Tomorrow, a moved time included (Batch 241's exception drew "Tomorrow · 5:30 PM · was 5:00 PM" above the
others' 4:00 PM class at 10:30 AM). Every line of theirs shown is still ahead or under way, since the ones that are over
leave the card. The card's order: own today, Tonight, "The others today", Tomorrow, the person's deadlines of the next
few days.
Round Two. A person's own flight or train stays on the card all day, passed or not, only when it has a clock time. A line
of the plan's that names a flight and gives no time ("Flight to Danang", which Backroads books) leaves like any untimed
line, once a timed line written after it has passed (it opened the card at 2:00, 6:00 and 9:30 PM, after the 9:30 AM
landing and the 12:00 PM ride). "The others today" also leaves out a line of theirs that their own card holds behind now
(the day page's rule for the line's first person): an untimed line of two people once a timed line of a larger group
they are in has begun, and a timed line once it has begun when an untimed line of theirs is written after it.

**Batch 243 (Dec 24 2026).** A check-in the plan puts before a line of its day comes before that line everywhere it is
drawn. The fact is the plan file's: a stay's `checkInBefore` (a clock time of a line on its check-in day; Dec 25's
Metropole, before the 10:30 AM meeting, by Backroads' app: "please check into the Metropole and drop off your luggage
before our 10:30 a.m. meeting"). The plan tool numbers that check-in just before the line (a time that is no line of that
day is held), and the phone and the server read that number (lib/guideDisplay checkinBefore): the day page, tomorrow's
row on Home (the check-in above its first line, "and N more" one fewer) and Home's card that morning, where it stands
with the check-outs above the Next line, with no address of its own (the box for tonight and the line it comes before
hold it), until that line begins. Every other check-in keeps its place.
Another person's hotel line under "The others today" reads as a statement: "<name> checks in", two or more "check in".
With one of the person's own lines left today, still ahead, the plan's note under it stands under it on the card in its
small quiet type, three lines at most (its first paragraph; a paragraph wholly in brackets, her short names for families,
never). A plan someone else added in Wander is the reader's own only when they added it or its words name them or
everyone (the data holds who added it and nothing of whom it is for); any other is drawn under "The others today" with
"Added by …", never under "Next for you". Before the trip, "Right now in Vietnam (…): the plan has the others in Hanoi".
Round three: the day page takes the same rule (lib/addedBy choiceIsFor): an added plan that is not the reader's folds
under "What the others do today" with the others' lines and is never "Next"; "Nothing on the plan for you today."
counts every plan that is theirs. *[Replaced Dec 27 2026, Batch 254 round two: a plan anyone adds is everyone's, on
Home and the day page alike, at its time in each person's own day with "Added by <name> · come along if you like"
under it; it may be next. At 2:40 PM Larisa's day went from the afternoon shuttle to 4:00 PM, Ken's 3:00 PM coffee
below the Tonight card. choiceIsFor now chooses only those words.]* A time's clock words ("Vietnam time") are one rule for Home and the day page
(lib/guideDisplay lineClockWords): none when the phone's clock reads the same as the line's at that moment, whatever the
zones are called; otherwise the words of the line's own clock, on Home's card lines too. The plan tool gives a day's
lines before the line naming where its leg goes the clock of the night before's city (Dec 30's morning in Hoi An is on
Vietnam's clock, its flight and dinner on Cambodia's). Japan's trip keeps its own rule. The heading over Home's card
(lib/homeFirst cardHeading): one row with no clock time reads "For you today" (Wander cannot say it is next, and one
row is not a day in order); one timed row reads "Next for you"; two or more rows are unchanged.
Round four: someone following the trip from home gets no papers for a country and no "You arrive in …" or "You land at …"
sentence, on Home, Profile or Scout's panel (lib/borders papersBorders: none when the sign-in follows; the day page
already kept its card from them). Everyone on the trip sees the same cards on the same days.

**Batch 244 (Dec 23 2026).** Tomorrow's lines on Home are the same whether or not the person has a line today
(lib/homeFirst tomorrowPreview): up to three, then "See all of tomorrow ›". Round two (the fresh reader: on Dec 31 at
7:00 AM the 7:25 PM flight out of Cambodia had gone): always a check-out, the first timed line, and the row the bottom
Tomorrow row would show (the flight the night before it, a train or the plan's first line when it comes first, else the
first appointment, with a check-in the plan puts before it: TripGlance tomorrowKeep); the rest in the day's order, where
a sentence with no time that is neither a check-out nor a check-in, and a line marked "Optional", take a row only when
no other line is left (lib/homeFirst tomorrowFiller); the rows drawn in the order the day page draws them, so Jan 1's
check-out stands above 5:00 AM as it does there. The bottom row's "first appointment and N
more" form stays only for a tomorrow with no line of the person's. A plan someone added goes where the day page puts
it (lib/homeFirst addedPlanSlot, the rule Home's own rows use): before the first later timed line, else before the
evening's first untimed line, else last (since Batch 254 round two, in every person's own rows, never under "The others
today"). A plan added in Wander is under way from its time
until it has led Home's card for two hours (lib/homeFirst addedPlanUnderWay): Home's "Started" and the day page's mark
come from that one rule. A country's clock words stand only beside or under a clock time, never under "On arrival",
"After landing" or "Morning" (lib/guideDisplay clockWordsBeside). The day page's "Then" and the landing after "See
everyone's day" are in §3 (the day page).

### 2.3 The trip map on Home

Numbered markers in visit order, each in its city's calendar colour, with names beside them and gently arced legs with
one arrow each; "start" and "end" on the first and last stops (Oct 1). Google's own place names are off; the only words
are Wander's. Tapping a marker opens that city's first day, or today if it's today's city. Two stops close together
that the trip doubles back through share a split marker ("2 | 3") that opens a chooser. During the trip, today's city
is dark and what's behind you goes quiet; no city is "today's stop" for someone still at home, or before their plane is
due to land. Once the trip's last day is past (on the trip's own clock), every city is in its own colour and every leg
at full strength: the route as a finished journey (Nov 15; Ken: "I would like the old Japan to open, looking like it
looked on the last day"). On a trip built from a plan, a stop is drawn for a person only when it is their own city
(§22.7) on at least one of their days, and the numbers run 1, 2, 3 over the stops they have: Ho Chi Minh City is a stop for
Ken and Larisa only (Batch 155, Dec 7 2026). A marker's "from" date, and the day its tap opens, is the person's own
first day in that city: Hanoi reads "from Dec 20" for the four who land Dec 21. Pinching or dragging with two fingers works wherever the fingers land; a "Whole trip" button brings the
view back.

The map is built once per visit and kept with the view it settled on, so coming back to Home draws it at once (Oct 9).
Its layout is worked out in the background, so opening the app never freezes (Oct 10). It never shrinks under someone
reading. It is never drawn, kept or used again under 180 pt tall: a kept view under that is ignored and the map fitted
afresh, and a map drawn under it anyway is reported by the phone (Nov 15: a view kept at height 0 hid Ken's map on
every visit, silently. Ken: "missing the map that is a static image that is also navigation to locations just seems
wrong").
A map drawn at one height (the new Home's 180 pt) uses only a view kept at that height, and keeps its views apart from
the older Home's (Batch 238, Dec 21 2026: a view the older Home kept 234 pt tall, its zoom fitted to that height, was
drawn in the 180 pt box on Ken's iPhone and cut Hanoi at the map's top edge, on every visit). Over a view kept at another
height it fits afresh, as a phone with nothing kept does, and keeps the new view for its own height, so the next visit
draws it at once with no refit. The older Home is unchanged. Test: tests/home-map-kept-view-238-phone.test.ts.

**A live header** (Dec 1 2026; Ken, Nov 30: the map "stays and sized as 'live header'"). The map is 27% of the
screen's height and never under 200 pt (it was 40%): 230 pt on a 393 pt phone, 236 on a 402, 258 on a 440. It still
pans, zooms and opens a day from a marker. A view this phone kept at the older, taller height is set aside and the map
fitted afresh, so the route sits whole in the shorter box.

**Full screen** (Dec 3 2026; Ken: "A tap on the map should let it go full screen with an appropriate icon on that
screen to go back to normal size"). A tap on the map itself, away from a marker, opens it the size of the screen with
the whole route fitted and a white "Done" button at the top right. It is the same map in a larger box, so nothing more
is asked of Google. One finger moves it there; on Home one finger still scrolls the page past it. Two fingers zoom
the map alone, never the page around it, and the markers regroup while the zoom is still going: two cities drawn as
one marker part as soon as there is room between them, as they do on Home's small map (Ken, Dec 3: "when I zoom in on
Japan, those two cities should separate based on where they are"). A marker opens its
day or its chooser as before. Done, the phone's Back and Escape each close it and put the map back at the size and
view it had. "Whole trip" isn't offered in full screen, and a view reached there is never kept on the phone. A screen
reader or keyboard has "See the map full screen" as a button of its own.

**The part of the trip it opens on** (Dec 4 2026; Ken, with a picture of his own pinch: "I'd rather the natural state
I'd the map be more like this. The challenges our closing visit to Japan is shrinking, Vietnam and Cambodia to the point
they are not legible, and they are the point of the trip"). Stops within 2,000 km of another are one part of the trip;
Home's map opens on the part with the most days, and the route to the rest runs off its edge. December opens on Vietnam
and Cambodia, the line to Japan leaving at the right. After a pinch or a drag the button that brings it back is named
for that part ("Vietnam and Cambodia"); on a trip in one part (Japan 2026) it is still "Whole trip". Full screen shows
every stop, Japan included, with room at its sides for a name at the edge. A stop with no country leaves the map
opening on every stop, as before. The view a phone kept from before is set aside. Fixed with it: the button's tap had
settled the map on the zoomed view and kept that for the next visit.
From the day you are in Japan the map opens on Japan, and its button reads "Japan" (Ken, Dec 4 2026: "it would be lovely
for Japan to be highlighted on the homepage once we are actually in Japan"). The rule: the part holding today's city
comes first, for a person whose own days include today. December: Jan 2 to Jan 8 for the three who go on to Japan; the
seven who fly home after Jan 1 keep Vietnam and Cambodia, their own trip. Before the trip, and after a person's last day,
the part with the most days.

Ken (Oct 3): "stop the map". No more spending on its polish. A map that is added or changed is reviewed by a fresh
agent against a rubric, at the review sizes, on production data (rules/engineering.md).

### 2.4 Next

**Since Dec 4 2026 Next is part of Today** (Ken: "today is supposed to completely include the functionality of next").
The bar has no Next; the Now button on Today (§1.4) takes you to the line. Its address (/now, from Home's Today card,
the keyboard's "g n" or a saved link) opens Today at that line. What only Next had is on Today: in the evening, or with
nothing left today, "Tomorrow" with tomorrow's first line (a tap opens that day); Scout's evening question after 6 PM;
before a person's first day "You leave in 5 days. This is your first day." (the trip's first day keeps "The trip starts
in 10 days. This is its first day."); after their last "Welcome home. This is your last day. The story of the trip ›".
A person's first day is the same on Today and Home: their own first flight's date when the plan has it, or the
list's day when that is earlier (§22.3); with no flight of theirs in Wander the sentence stays up on that day itself and
ends "Your flights aren't in Wander." (to someone who joins a trip under way: "Your flights aren't in Wander, so
the day you leave home isn't here."; Batch 160). A person whose first flight leaves from far from their phone (above) reads "This is your first day. Your flight to Seoul
Incheon isn't in Wander." there, and on a last day with no flight of theirs "This is your last day of the trip. Your
flight home isn't in Wander." (Batch 165). On that first day of a plan trip, when no place listed for the night is
the person's own, the night's section first says "The plan has no hotel for you that night. Your first is Hanoi Solis
Hotel, from Mon, Dec 21." (Batch 160). On their last day, when it is before the trip's and no place or flight listed
for the night is theirs, the night's section first says "Your trip ends today. The night below is for the people still
travelling." (Batch 165: a person home after Jan 1 read the others' overnight flight as their own night). On a plan trip a day outside a person's own says "You aren't on the trip this day.
Your first day is Sun, Dec 20." (after their last: "Your last day is …"), and their last day, when it is before the
trip's, says "This is your last day of the trip." (Batch 156, Dec 7 2026). The rest of this
section describes the Next screen as it was (Oct 2 – Dec 4 2026), whose code stays but which no address opens.

Next (the Now tab until Oct 2) answered what's next, when, and how to get there. Ken (Oct 10, Hakata): "given the time
of day that you know, I would think you would realize that when I tapped on next, you would know that I was already in
Hakata at the hotel, and so when I tapped on next, it would not tell me we were taking a local train to Hakata."

**Just next** (Oct 16 — Ken: "Next should just be next. It shouldn't then scroll to the equivalent of what is on the
today tab. Add more visuals to next… Be able to hop to maps at any time based on either of them"): what's now and what's
next, each with its place's checked photos (one or two) and Walk / Train / Taxi. Then "All of today ›"
(the Today tab's page). The day's list, its photos and notes are Today's, not Next's. "Now, in Larisa's plan · …" opens
Today at that line.

**Pictures on Next** (Oct 18; Ken, on the Nikko day's Next with only "Tonight" and "Tomorrow": "Next page should have
pictures"): a booking, a meal or a tour as the Next card has its own checked photo, as the day's list does. When nothing
with a time is left on a Backroads day, Backroads' stops for the day come first, "Today with Backroads, in their order",
side by side with their photos and no times (their itinerary has none); a tap opens a stop's photos. Tonight's hotel
shows its photo.

**How Wander decides what's next.** One reckoning for Next, Home and the day screen: the train you're on; otherwise the
sooner of your next booked train and her next timed line for you. A plan added in Wander counts. "This morning" lines
show before the first clock time. Once you've reached tonight's place (the evening, tonight's check-in time, or the
booked train here has arrived), the morning's check-out and the untimed lines that got you here fold into "Earlier
today: … ›". The check-out goes once your first booked train has left.

Rules that keep it right:
- While you're on a booked train, her lines timed before its arrival wait. "On this train now, by the schedule ·
  arriving 7:05 PM", with the seats, stays in view between leaving and arriving.
- A line her other tab puts at another hour is never Next or Now; it stays in the day with its difference said.
- On a split day, a line inside the split with no name on it is never anyone's Now or Next. It's mentioned: "At 10:35
  AM, her plan has … — her Guide doesn't say which group".
- An end time is only one her plan gives. A line with no end runs until her next line.
- Before you land, the landing is next.

**What Next shows.** One strong card at a time; a second card is a step quieter.
- **The Next card**: the time, how long until it, her transit and dress notes ("Notes from your Guide ›"), the group's
  pick or "2 places to choose from", whether her tabs differ. Under it: About this place, then **Walk · Train · Taxi**.

**Walk · Train · Taxi, everywhere you'd go** (Oct 27 — Ken: "The experience should be more consistent, and the simple
ease of tapping walk or taxi or train to somewhere seemed a good innovation, and the variation is just confusing"): the
same three buttons, in the same order, on every line naming a place on Today, on Now, a booked meal under way, the Next
card, tonight's hotel and the day's bookings (the address in words above them, for a taxi driver). Each opens Google
Maps with walking, transit or driving directions from the phone to her own place (the pin of a place she linked, the
address she wrote, a hotel's booked address). Nobody types an address. On a line with choices, each choice keeps "Maps ↗"
until the group picks one; then the line has the three to the pick. A day already past, a flight's airport, or a link
that isn't a map (a Michelin page) keeps a plain "Maps ↗". Nothing for a stop with no place ("Taxi north").

**Every map link opens Google Maps** (Oct 15): Walk / Train / Taxi, a past day's "Maps ↗", the
airport-to-hotel route, Play's Maps and Scout's directions. Ken: "Apple Maps sent us to the wrong place for dinner
tonight. Putting address into Google Maps went to right place. Please have the map link go to Google Maps if you can."
Her own Apple Maps search links in her cells open the same search in Google Maps. Her Apple Maps guides, which she made
in Apple Maps, stay Apple's.
- **The train card**: "Next train · in 2 hr 57 min", car, seats, reservation number, any check before boarding, and the
  seat from a ticket you kept (§5.5).
- **The landing card**, for the person landing: the status by the schedule (§18.4), and how to get from the airport to
  the hotel in her own words from whichever tab says it, then the hotel's address with **Copy address** (below), with
  **Ask Scout the ways to go ›** and **Directions in Maps ↗**. It leaves three hours after landing, and a day already
  past has none (Batch 202: two days on it still read "You land at Seoul Incheon…").
  Once the landing time has passed, the sentence names the flight by its number, the one on the baggage board: "VN 247
  was due to land at Ho Chi Minh City (SGN) at 12:45 PM Vietnam time." (Batch 215a, Dec 18 2026; Ken, at the belts: "If
  you had simply put the flight number instead of the phrase your flight, I would know where to find my luggage by
  looking at the board.") After a change of planes it is the last flight's number, with the operating airline's own
  number when the plan gives one: "DL 7807 (Korean Air KE 447)". A plan that holds no number for the flight keeps
  "Your flight". The hotel's address and its car buttons join the card once the plane has left: before take-off the
  car being called is the one to the airport, and the address stays on the hotel's own check-in row.
  "Anything earlier on this day is the others' plan." follows the landing only when it is true for the person reading
  (Batch 232o, Dec 20 2026: Ken's Dec 20 said it under his own Saigon morning, check-out and 7:00 PM flight, while the
  only other family's line that day came later): a line timed before the landing is someone else's, and none timed
  before it is the person's own but the journey that lands (their flights that day and their way to an airport). A line
  with no time is never said to be earlier. A line for everyone, or with no names, is the person's own once they are on
  the trip, and the others' on the day they arrive (lib/guideDisplay earlierIsOthers). So it reads on the day someone
  lands from home with the others already there, and not on a day they fly between cities. Said only when it is
  certainly true (Batch 232p): a line of the person's own on that date with no time (a check-out, a morning) means it is
  not said, the journey's own lines and tonight's check-in aside (her plan gives check-ins no time, and one is reached
  from the landing); on a change of planes every line of the person's own up to the last landing is weighed, so a meal
  of theirs at the connecting airport means it is not said.
- **A hotel's address, one tap from a car app** (Batch 202, Dec 15 2026; Ken, landed in Hanoi: "Hotels need address
  on next and day screen's for fast copy and paste into a car app like grab… e.g., fly, arrive, car to hotel"). The
  address the plan or her Guide holds for a stay is shown as words with **Copy address** beside it: on the landing
  card, on the night's card of today and every day ahead (left out there while the landing card on the same screen
  holds it: each fact once, Batch 203), in a check-in row once opened, and on the check-in row itself before it is
  opened (there in the title's own column, a second line under the title with the time column beside both, so a time
  column taller than the title, "from / 3:00 PM / Japan time", leaves no empty band above it: Batch 245 B), for the
  people checking in, today and every day ahead (Batch 210, Dec 17 2026; Ken, the night before flying
  to Ho Chi Minh City: "Unless I'm missing something this is the next hotel and it has no quick copy of address for
  grab."). Where that row holds it the night's card leaves it out, and a row for someone else's check-in has none. A tap puts exactly those
  words on the phone's clipboard and the button says "Copied"; a phone that refuses says "Press and hold it", and the
  words can be pressed and chosen. In a narrow row the button sits under the address. A past day's night card keeps
  the address as its link to Maps. components/AddressCopy.tsx.
  **Any line whose place is a street address** (it holds a number: a dinner, a meeting point, luggage to collect)
  shows it the same way once opened, today and every day ahead (Batch 211, Dec 17 2026; Ken: "Ensure that the address copy works for
  all locations, not just tomorrow."). A place that is a name alone ("Bamboo Bar") stays words.
  **Paste in Grab ↗** (Batch 211; Ken: "Can you add a button next to the copy address that automatically inserts that
  address and grab. It's OK if you cannot, it would just be a nice feature."). On a day in Vietnam or Cambodia, where
  Grab runs, the button sits beside Copy address. One tap copies the address and opens Grab on its screen for booking
  a ride; the traveler pastes it as where they're going. Grab publishes no way to hand it an address in words, and
  the plan holds no map point for a hotel, so Wander never fills Grab's box itself: a guessed point could send a car
  to the wrong door. A phone that refuses its clipboard stays in Wander and says "Press and hold it". A day in Japan
  has no such button. There the address takes its own line and the two buttons share the line under it, each half the
  width, the same shape as Walk and Taxi beneath them. The airport is named as an airport: its own name ("Hanoi Noi Bai",
  "Narita"), or the city with "airport" ("Ho Chi Minh City airport"; Batch 171: "Getting from Ho Chi Minh City to Hôtel
  des Arts Saigon" read as a trip across town). On a plan trip a flight that lands the day it leaves counts as a
  landing here and on Home, the same as one that lands the next day; a to-do's words never count as the way to the
  hotel (Batch 169: Ken's Dec 18 landing in Ho Chi Minh City had no such line, and "Book Kagayaki 514", whose words say
  "The train is on Thu, Jan 7", hid it on the day). Between two flights of one journey the card waits: Home leads with
  the next flight, and the way from the last airport shows once that flight has left (Batch 199, Dec 14 2026: at Seoul
  with 65 minutes to change, "Getting from Hanoi Noi Bai to …" sat above the flight to Hanoi).
- **The last day**: her own way to the airport (her train) replaces Wander's "leave for the airport" estimate; that
  estimate shows, labelled as one, only when her Guide gives no way.
- **Leaving for a flight in Vietnam** (Batch 209, Dec 17 2026). From Hanoi (Noi Bai) or Ho Chi Minh City (Tan Son
  Nhat) the estimate is about 45 minutes by car, and 2 hours at the airport for a flight within Vietnam or 2½ for one
  that leaves it. The city is the one the flight's own line names. The evening before, Home's Tomorrow line and
  Today's say ". Leave about 7:45 AM (Wander's estimate)" after the flight. On the day the card "Leave for Noi Bai
  airport by about 7:45 AM" shows until take-off, first on the day when the flight lands that same day. A plan's own
  ride to the airport for those people replaces the estimate: ". GrabCar to airport at 4:00 PM" when it has a time,
  nothing when it has none. Past the time to leave: "go now" while the ride still beats check-in's close (40 minutes
  before a flight within Vietnam, an hour before an international one), then "you may miss check-in … call Vietnam
  Airlines now", the airline named in full, with the clock time check-in closes ("about 9:50 AM"). Scout's context
  carries the same estimate. A day whose ride to the airport is the plan's own, with a flight that lands the same
  day, opens on that ride: "Leave in 4 hr", "GrabCar to airport at 4:00 PM" and the flight's line under it; past the
  ride's time it counts down to the flight, and an hour past it the ride is gone and the flight's line is the card's
  large line (Batch 215a: at the gate it still read "GrabCar to airport at 4:00 PM"); at take-off it goes. With no ride in the plan and no estimate, the card is
  the flight alone. Wander's estimate is never set beside the plan's own ride.
- **Tomorrow**, naming its clock on a phone not on Japan time.
- (Until Oct 16 a labelled **日 Phrases** button sat in the header; the bar's **日 Phrases** is now the one way in, §10.)

**A day with no clock, on a plan trip** (Nov 30 2026). On a tour day most lines have no time, so Next goes by the order
of the lines.
- **Today, in order.** When lines for you with no time come before the day's next line with a time, and at least one
  of them is not a check-in or check-out, Next shows "TODAY, IN ORDER" and those lines as the day page's short cards
  (their checked photos come with them), with no countdown. On a tour day "Backroads sets the times." sits under them. The
  next line with a time follows in a quieter card, "Then · in 11 hr 25 min". With no such list Next is as before.
  On the day's own screen that line says "Then · in 10 hr" as well; it had said "Next" under lines with no hour that
  come before it (Batch 165).
- **What is behind you.** A line with a time is behind you once its time has passed. Tonight's check-in is behind you from
  6 PM, when its own time has come, every ride before it has ended, you have no flight before it, and no line before it
  says evening, night or late. On a day with no check-in for you and a stay tonight, from 6 PM every line with no time
  that comes before dinner is behind you. Everything up to the last of these is behind you. Only lines for you count, and
  a to-do's last day is never behind you. Dec 26 at 7 AM and 1 PM: nothing is behind you. At 6 PM and 9:30 PM only the
  Citadel walk and dinner remain. Dec 30: nothing is behind you at any hour.
- **Tonight and Tomorrow.** Tonight's card shows "Tomorrow" from 6 PM, or when nothing remains today, and is not drawn
  when it would be empty.
- **Getting to the airport.** A line with no time such as "Shuttle to the airport" is the plan for getting there, so
  Wander's own "leave for the airport" estimate is not shown.
- **After your own last day** Next reads "Welcome home. Here's your last day." and shows that day (§22.3).

A screen opened from Next says "‹ What's next".

### 2.5 Search the trip (Batch 184, Dec 12 2026)

*[Dec 17 2026: search finds no maybes and its opening words don't name them: §8.]*

Ken (Dec 12 2026): "How hard would it be to add a universal search? … I realized I just wanted to search for upstairs
and I couldn't do it". Then, on the plan: "analogous to what a modern Google search does, or it attempts to provide a
response or context or even an answer instantly with a link to more. that seems a nice value added approach. Please
continue".

- **Where.** A magnifying glass first in Home's header row ("Search the trip", 44 points). One tap opens a full screen
  with the box ready to type in; the iPhone's keyboard comes up in the same tap. "Done", the phone's Back, or a tapped
  result closes it. Back on Home, the glass shows the last words again, chosen, so typing replaces them (this visit only).
- **What it reads.** What the phone already holds: every day's lines (bookings, hotels, flights, trains, tours, her day
  plans), deadlines still to come, Maybes not taken off, and the notes this person may read. It searches on the phone,
  so it answers at once, with no signal, and calls no model. Before anything is typed one line says what it searches.
- **How words match.** Every typed word must appear; case and accents don't matter ("hoan kiem" finds "Hoàn Kiếm").
  A line's name counts most, then its place, who it's for, its time words, its details and its day's words. A word's
  start counts more than its middle. Equals come in trip order, days still to come first.
- **The answer.** When one line stands clear of the rest, it comes first as a card: its day in full and its time ("SATURDAY,
  DECEMBER 19 · 8:45 PM"), the line, its place, "For Ken & Larisa" when it isn't everyone's, and "Open Sat, Dec 19 ›".
  A time on another clock than its day's says so ("9:10 AM Korea time"), as the day screen does. A deadline answers as
  "Deadline · <day> · <time>" with "Open the to-dos ›".
- **A maybe that answers** (Batch 201, Dec 14 2026) opens Maybes on that maybe itself: it is brought to the middle of
  the screen with a gold line round it for two and a half seconds, and "Earlier" unfolds when it sits there. Home's
  line about a new maybe or a new note on one does the same (it used to open the town's list at its top).
- **The rest.** Below, "Also on the trip": each hit with its day and time (or "Deadline", "Maybe" and its city, "Note"
  and its writer) and the words marked. A long detail or note shows only the stretch around the words.
- **Where a tap goes.** A line: its day, scrolled to it and ringed (§3, "#item-"), shown even when it is someone else's.
  A deadline: the to-do list. A Maybe: Maybes for its city. A note: Notes, every writer's, with the same words in its
  Find box.
- **Nothing found.** "Nothing on the trip says “<words>”." and "Ask Scout instead", which opens Scout with the words in
  its box, not sent.
- **A person's own papers** (Batch 212, Dec 17 2026; the experience walk: in Siem Reap a search for "visa" read
  "Nothing on the trip says 'visa'"). Visa, e-visa, passport, immigration, documents and insurance, from the word's
  fourth letter as it is typed ("pass", "immig"), and "papers", "customs" and "arrival card" whole, bring a card under
  the answer: "Your own papers · Your Documents · Where your passport, visa and insurance details are kept, with the
  pictures you show at immigration. · Open Your Documents ›". It opens Profile with Your Documents at the top of the
  screen (/profile#your-documents); Back returns to Home. With nothing else found, the card stands alone above "Or ask
  Scout", and the "Nothing on the trip says" sentence is left out. lib/tripSearch.ts `asksForPapers`.
- **Not shown.** A deadline already passed (Ken, Oct 14: "if it is done or out of date, you don't show it"); a line on a
  date that isn't one of the trip's days; Maybes taken off.
- Notes' own Find box reads words the same way now: each word, accents aside, each one marked (§9).
- **Batch 186 (Dec 12 2026), after a fresh agent walked it as Larisa and a person from another family.** A day typed as a day ("dec 19", "19
  dec", "December 19", "12/19", "Sat, Dec 19") answers with that day, its town and "Open Sat, Dec 19 ›", then "That
  day, by the clock": its lines with no time first (an all-day tour), then by the clock. Before, "dec 14" answered with
  Jan 7's Kagayaki 514. A number matches only as a whole number. "deadline", "flight", "train", "hotel" and "maybe"
  find what the screens call by those words. Another family's line is found by its name, place, time and whom it's
  for, never by the notes under it, which their day screen folds away (the other family searching "seats" had been shown Ken &
  Larisa's seats). A line found only by its notes shows that stretch, words marked, so it's clear why. Whose line it is
  reads as the day screen says it: "Yours · Ken & Larisa" to them, "For Ken & Larisa" to others. The box's hint is "A
  place, a day, a name", whole at 375 points; the ✕ and every row are 44 points.
- Chat parity: Scout already answers the same questions from the same lines ("When is Upstairs?"); search adds no new
  action, so no new Scout tool.

---

**Batch 232r part two (Dec 21 2026).** The older Home's line under way reads "Started" (it said "Now"); past the
time to leave for a flight, "Flight in…" keeps its minutes under six hours, whole hours rounded down from six, as the
day page's does. The "Tomorrow ·" row keeps its label in its own column; the words wrap under their own first word, at the row's own size.

## 3. The Day Screen

Ken's decision (Oct 4, Oct 8): first the day in a few sentences, then what you can't get wrong today, then the day by
the clock in ONE list in the order it's lived; reference last; never category sections. Chips may filter that list in
place. Each fact once. Ken (Oct 8): "the general principle is an absolute yes to your ideas… create an agent that is an
expert in user experience and discuss options… you are the head of engineering, so you can sequence it".

Before changing the day screen, run day-risk-check.mjs and lost-facts.mjs (trip-data/session-tools). Everything the
day draws (her Guide, the rail sheet, Wander's summaries, her other tabs, her maps and pictures, plans added in Wander)
is asked for at once and drawn in one step, from the phone's copy when it has one. On a very slow first open the day
waits up to 4 seconds, then says "Still getting the train times from the rail sheet…" rather than look trainless.

### 3.1 The top

- **The top bar**: a back button that names where it goes ("‹ Home", "‹ Notes"; the word is read from the screen Back
  really returns to, and is "‹ Back" when that screen has no short name), the date, the way on
  a travel day ("Tokyo → Nikko"), "Today" on today, and the neighbouring days as bordered buttons ("‹ Sat", "Mon ›").
- **The city band**: the city's name large in its calendar colour, on the city's photo with the words in white and the
  photographer credited (Oct 15; Ken: "Do it… the look was beautiful"). It carries the day's quiet facts: the forecast
  lines (§6), "With Backroads · day N of 8" on a Backroads day, and **Send this day ›**. Until the photo is ready, or
  with no signal, the band is plain; its height never changes. Tapping the city's name brings back the arrival photo.
  A browser that refuses to decode the photo ahead of drawing it gets the photo as soon as it has loaded (Dec 2 2026;
  before, the band stayed plain until the day was opened again).
- **Her Kyoto map, one day at a time** (Oct 15). On each Kyoto day, just under the band, her illustrated Kyoto map's
  panel for that date, shown whole: a tall panel at most 340 pt, over a soft blur of itself, so the day's summary still
  starts on the first screen. Under it: "Larisa's map · tap to see all five days" ("Your map" to Larisa). A tap opens her
  whole map to pinch and zoom. Each panel was cut once from her picture, and her picture is never changed. If a new copy
  of her Guide brings a new map, the old panels stop showing. Those days don't also offer "See her map from this tab".
  Not on Next.

### 3.2 The day in a few sentences

"Scout's summary of Larisa's plan" (to Larisa, "your plan"), first under the band: two or three sentences on what
kind of day it is, its shape, and what anchors the evening. It is written from the same day Scout reads (her lines,
her pictures' words, who isn't in Japan yet, Backroads) and says only what they say. It names the people actually
there and says "you" to the reader. It says Backroads leads its days and states her disagreements neutrally. Every
summary is read against her lines before it's published. When a new copy of her Guide changes a day, its summary is
hidden until it's rewritten and read. The phone keeps a copy for no signal.

### 3.3 Don't miss

"Today, don't miss" (or "Don't miss" on another day), right under the summary. In this order:
1. The storm watch's line, when there is one (§6.6).
2. The ticket pickup card, on its day (§5.4).
3. Each thing to check, once: a disagreement between the sources today; her open question for the day; a train still
   marked to verify; your own deadline ending today (or one of your own party's, said as theirs: "Larisa's to-do, last
   day today: …"); a line where her tabs name two places.

Each has ↓, which opens the line it points to. Four show; more open in place. Left out: anything her own words mark
done, a deadline someone marked done in Wander, "Free cancellation ends" (it asks nothing), and someone else's to-do.

The "You land at …" box shows on the day screen only when it says something the day doesn't: that earlier lines are the
others', or how to get from the airport to the hotel. It goes three hours after the landing; the landing stays in the
day.

### 3.4 The day by the clock

One list, in the order the day is lived.

**What's now stands out** (Oct 16, today only). The line under way — or, until it starts, your next — has a deep maroon
edge and wash, its title two points larger in maroon, and above it "Now" or "Next · in 50 min": the same line the Next tab
reckons, moving down the day as the hours pass. A booked meal under way counts as now. The rest stays in view; lines
already past are quieter. The line that stands out shows its place's checked photos (Oct 17: up to six — the best wide,
the rest small beneath it, each opening the full-screen photos at itself; two side by side; one alone); every other
line one. The Now button above the bottom bar (§1.4) names it and takes you to it. (Until Dec 4 2026 a "Now · … ↓" line
under the day's summary did that, and from Dec 3 it stuck under the top bar; a fresh look found the same words three
times on one screen, so the button alone carries them now.) A day that is over, a day ahead and a day with nothing left
have no lit line. A row a tap jumps to (from this line, from Home, from
Next) stops below the top bar, in a browser and as the Home Screen app, where the bar is the status bar's room taller. Ken: "imagine the full orientation being visible but the 'now' gets more prominence…
So that exact page changes as hours pass on what pops out."

**At its top**, her Itinerary's heading for the day as one quiet line: "In her Itinerary for today: …".

**Her plan for the day.** On a day with her detailed day tab, "Larisa's plan for the day" leads: her tab, in her order,
with her times as she wrote them ("~8:30–9:15", "After dinner"). Beside its heading: **▶ Play the day** (§3.7). Under
it, when her tab has one: **See her route for the day in Google Maps** (the day's city and "Japan" are added to bare
stop names so the app finds every stop) and **See her Apple Maps guide for the day ↗** (§4.5).
- Each line says who it's for when the group splits ("Yours · Ken & Andy", "For Larisa & Julie").
- A line with no name inside a split says "No group named here". When her picture names the group, Wander quotes it:
  "a picture in your tab lists it under "You & Julie (morning)"".
- Her longer notes sit under "Larisa's notes ›" ("Transit:", "Experience:" on their own lines). Short ones show
  without a tap.
- Maps for a line comes from her stop list's own link, then her booking's address, then a place her words name; the
  town her tab names is added. "Leave …" and "Depart …" lines get no Maps. "The hotel" means tonight's hotel.
- **Two versions of the day** in one tab: Wander follows the one she added most recently and says so ("Wander follows
  the one she added most recently; the other has different times"). Scout sees the other as the earlier version. This
  holds for a plan written in one cell and for a plan written as a table with a "Time" column (Oct 26 copy: her new
  Shigaraki plan beside the old one): two tables whose titles name the same date are two versions.
- **A column per couple** in a plan table ("Time | You & Julie | Ken & Andy"): each row is each couple's own line; a row
  the other column marks "Together" is everyone's. Her "you" in a column that isn't hers is said as Larisa ("Rejoin
  Larisa and Julie").
- **Choices in a block.** When she lists several places for one time, each has **We're going here**. The pick is a plan
  added in Wander; her sheet is untouched. It shows "✓ The group's pick · Ken, in Wander" with **Undo** and **Tell
  Larisa**; the others offer **Switch to this**. One pick per line, kept on the server. With no signal, "✓ Your pick ·
  on this phone until there's signal".

**Her stops' photos** (Oct 15). Under a stop's name, a 16:9 photo from Google's listing of the very place its Maps
button searches, kept only when a check reads her line (and the stop her tab names) and Google's place and finds they
are the same place. A tap opens that place's photos full screen, swiping across, with the time, name and Maps pinned
below. Trains, walks and "refresh at the hotel" stay compact text rows. The time column stays on the left; nothing of
her plan moves or is reordered. Ken (Oct 15): "simply adding a photo on each day page does not seem to fulfill Andy's
social media vision of a visual flow… It might be an option when you see a picture to see more pictures".
- **Every photo checked, up to six** (Oct 17). Ken, on Robuchon with none: "I would expect four to six pictures of the
  restaurant and food", and for "the rest of Wander". Google's up-to-10 photos of the place are each looked at; only
  those that show it as her line means it (a restaurant's room or food, a market's stalls, a food hall's counters) are
  kept, best first, up to six; a lesser place keeps fewer, and none means no photo. Phones are only given checked photos.
- **A photo shows only once it has fully arrived** (Dec 11 2026; Ken on his Mac, a hotel room photo drawn as a thin
  strip over black). Full screen, the photo's small copy shows first and the sharp one takes its place once whole; a
  quiet spinner turns while neither has come. Play the day keeps the moment's words on the dark until its photo is whole.
  A photo cut short on the way is never kept on the phone, and one kept that way before is asked for again.
- **Her booking's place.** When a line's Maps search is her booking's address, the check reads her booking's name too
  ("her booking for it: LeTable de Joel Robuchon - 1F"): her Oct 17 day plan says Gastronomy, her Dining Resos tab books
  La Table in the same château, and Ken: "we're at la table". "Her tabs differ" stays on the line.
- A "no" is searched once more by her line's own words. Every answer keeps for a week, a "no" too (Dec 1 2026; it was a
  day). A hotel is one place from both ends of the stay: "Check in · X" and "Check out · X" are the same words, so
  opening the other day checks nothing again and the photos keep their addresses. Words that truly change are checked
  again, once.
- **Photos on every day** (Oct 17; Ken: "Why aren't there pictures on the day?"). On a day without her detailed plan,
  each booking, meal, stay, tour and check-in/out line shows its place's checked photo (the one Play shows); on a
  Backroads day their stops are listed with their photos and lengths; tonight's hotel shows its photo. A line of her
  plan that names a place with no Maps link ("…at Bizen KIBIDO") is looked up by the place her words name, in the day's
  town — for its photo only, never a Maps link; the same-place check decides.

**A day that follows another list of hers** (Oct 17). Ken, sending her Google Maps list "Tokyo Day 3": "Adjust this day
on wander to reflect these places. Remove existing wander places not on the Google map. (Ie, treat as a replacement
set). If order is not clear pick an order that makes sense… Robichon is last". Her tab's lines for the day are hidden in
Wander, never deleted, and her list's places stand in their place in an order Wander chose, untimed; the lines she keeps
(the dinner) follow. The plan's heading says "From her Google Maps list "Tokyo Day 3"". Each line shows her list's words
for the place (its kind, or her note on the pin: "3D panda billboard"); each Maps search was checked to land on her pin.
Scout knows the day follows her list by Ken's choice, what was set aside, and Wander's straight-line distances between
her pins, said as Wander's. Her sheet is untouched; a new Guide copy doesn't undo it (day_plan_swaps).

**When a stop is open** (Oct 15). Ken: "the feature or info or view the user would want before they realize they want
it". When her plan's time doesn't fit the place's hours as Google lists them, the stop's line says so, as Google's:
"Google lists … as opening at 11 AM" (her plan has it at 10:00), "… as temporarily closed", "… as closed on Mondays", "… as
closing at 4:30 PM" when her time runs a quarter hour or more past closing. For a whole street or market it says
"Google's hours for … start at 10 AM", since one listing isn't every shop's. It shows only on the line that is the stop
itself (never "Taxi to…" or "Finish…"), and only for a place Wander has already checked is the one her line means (the
place of its photo). Nothing is said when her times fit or Google has no hours. Her plan is never changed. Hours come
from Google's listing, special days included for the coming week, and are looked at again every three days.

**Your trains, in the day** (Oct 4, Oct 8). Each booked train is drawn once: under her line when it names the train,
else at its time. The short row keeps what you need on the platform: times, name and route, car, seats, reservation
number, any check before boarding, and her Guide's other time for it. "Reservation, notes and steps ›" opens the rest.
A car, taxi or local leg with no booking is one thin row beside the train it connects to ("After train · … · Car /
taxi · no booking"). Her untimed lines sit right after the train or leg that goes where they name. On your landing day,
untimed lines come after you land, and the airport leg follows the landing. The others' trains fold to one line ("Ken &
Larisa's trains today (4) ›").

**Plans added in Wander** sit at their time, "Added by you" (or by whoever added them; Batch 232r: "Share ›" sends that one plan, and words that name a place by the plan's own "at …" rule get the way there a plan row has), with
Tell Larisa and Take off this day. A plan with no time sits under "Added in Wander". **+ Add a place or a plan** (Batch
254; it read "+ Add a plan for this day") and
**+ Add a note for this day** are on every day (§9.3), side by side on one line where the phone is wide enough (Batch 204).
On today and a day already lived, "+ Add a note for this day" sits with that day's notes and photos instead (§3.5, Batch 209).
On the new Home's list (Batch 241 round three, plan trips) the same words sit small under the plan's own row: "Added by
<name>", or "Added by you" to the person who added it (lib/addedBy, one helper for both screens). Since Batch 254, to
everyone else: "Added by <name> · come along if you like", unless its words name the reader (then "Added by <name>"); one of
Larisa's ideas keeps "Put on this day by <name> · one of Larisa's ideas".

**A real place on a day** (Batch 254, Dec 26 2026; Ken's Dec 19 "Yes. Go"). The moment: lunch in Hué, someone read about
the salt coffee there and says "let's go at 3". The form (components/AddPlace) keeps "What's the plan?", its placeholder
and the optional time. Once three letters are typed a link appears under the words: "Find this place". It asks
GET /api/day-choices/:tripId/find?date&words (members only; services/dayPlace findPlaces): Google's text search near that
day's city (the city's point, 20 km; a place over 30 km away or closed for good is left out), up to three, each with its
name, address, that day's hours in words ("Open 7 AM to 10 PM on Sunday"; "Closed on Sunday"; "Open 24 hours"; nothing
at all when Google gives no hours, never "open") and how far it is in a straight line from that night's hotel for the
person ("About 1.7 km from the Riverside Hotel (1.1 miles)"; the hotel's own point or Google's for its name; none
when neither is known). A Google Maps link in the words is read first: a maps.app.goo.gl share link is followed hop by
hop, only to google.com/maps (no other host is ever opened); a link that names a place id opens that place, else the
name and point it gives are searched within 300 m. Its one match is offered. While Maps is asked the link reads "Looking
for it on Maps…" and a second tap asks nothing more. The list's last row is "None of these" (the list closes, the words
stay). A picked place shows as a small card (name, address, hours, distance) with "Not this place". Under the time, as
warnings that never block: "Not open at 3:00 PM on Sunday." (or "Closed all day on Sunday.") when the time falls outside
its hours, and The plan has “<line>” at 2:30 PM. (its words in curly quotes) for the plan's own timed line nearest that
time within an hour (round three: "Closed at 11:30 PM" read as a closing time, and the plan's words ran into the
sentence). Nothing
found: "Maps found no place by that name near Hué. You can still add it in your own words." A link that didn't open:
"Wander couldn't open that link. Type the place's name instead." No signal: "Finding a place needs a signal. Your words
will still be added." Maps gave no answer: "Maps didn't answer just now. Your words will still be added." (both with "Try
again"). New words bring "Find this place" back. "Add to this day" sends the words (the place's name when none were
typed), the time and the place's Google id alone; the server fetches the place's name, address and point from Google by
that id and keeps them on the plan (day_choices place_id_google, place_name, place_address, place_lat, place_lng), never a
name or address from a phone. Google out of reach then (a plan queued with no signal and sent later): kept with its id
and words, the rest filled in when the day is next read. The same place at the same time on the same day is one line
("That's already on this day at 3:00 PM.", which goes at the form's next step: new words, a new search, a pick or a drop;
lib/placeDay afterFormStep). The hours and warnings are said in the same words on the phone (lib/placeDay)
and on the server (services/dayPlace), held equal by a test.
The line: drawn as a place line of the plan is. Under its words and "Added by …": "At <place>" when the words are other
words, the place's photo (its place_photos row, made from the id the person chose, with no "is it her line" check; its
photos looked at by the photo check when first opened, as every place's are), that day's hours (and the closed warning
for its time), the address, then under it one quiet line of how far it is from that night's hotel for the person looking,
in the finder's words ("About 1.5 km from the Riverside Hotel (0.9 miles)"; none when the hotel has no point;
round three: Larisa at 2:40 PM chooses Walk or Taxi by it; services/dayPlace drawnPlaces, AddressCopy `under`), Copy
address and, on a day in Vietnam or Cambodia, Paste in Grab, About this place, and
Walk and Taxi to that very place by Google's id (`query_place_id`, kept as `destination_place_id` by lib/directions; never
"Maps will search for"). A day gone: Maps only. Share sends its words, the place's name and address, and the day.
Home's row for a plan added in Wander opens the day at that line (`#added-<id>`); another person's, folded under the
others' row, opens that row first.

**Each line is short until tapped** (Oct 9). A row is its time and what it is; a tap opens the rest in place, "Show
less ‹" closes it. What you can't be without stays in sight: a train's essentials; a line's open question or
disagreement; a question for you; check-out timing; a flight's status and confirmation; a meal's name, whether it's
booked, and its Map; a to-do's window and phone numbers. Class, sources, addresses and her notes open on a tap.

**A connecting flight** (Batch 188, Dec 12 2026; Ken, on Dec 14's SFO → Seoul card: "this does not show me the flight
number of the continuing flight? Ironically, I need that for my pre-arrival submission to Vietnam."): a flight's row
and card name the same people's next flight out of the airport it lands at, when it leaves within a day of the
landing: "Then DL 7807 to Hanoi Noi Bai (HAN), 6:45 PM Korea time", with the weekday when it leaves on another day.
Opened, the line is a link to that flight on its own day. Its two ends are read from the plan's title ("<flight> ·
<from> → <to>", by airport code when the name has one). lib/guideDisplay.ts `connectingFlight`; test
backend/tests/connecting-flight.test.ts.

**Today**: the line that's now opens by itself. Earlier timed lines turn a quieter colour, never hidden. On a day
ahead its first timed line opens; a day looked back on stays short.

**Someone else's line** on a split day is one quiet row at its time ("Ken & Larisa · Day trip from Tokyo to Mashiko ›"),
opened in place.

**Mornings.** A check-out on a morning you leave earlier reads "Check out before 8:30 AM · Meet Backroads, …", with the
hotel's own time below, smaller. On a two-hotel morning each check-out shows with its own time and confirmation.

**Deadlines** say whose booking they are ("Booked under your name", "Larisa's to-do · …"). Amber is only for the person
who must act. "Why this date? ›" opens the policy. A deadline someone marked done reads "Done — Larisa, Oct 14 (marked
in Wander)" (§11).

**Her tabs differ** is said on the line itself, both quoted, both spots one tap each ("In your sheet: Itinerary ↗ ·
Kyoto Thu… ↗"). A disagreement already said at the top points up: "The sources give two times for this — see the top of
the day ↑".

**A plan trip's day with no clock** (Nov 30 2026). The list is in the order the day is lived (§22.1).
- **Earlier today.** On today, what is behind you (§2.4) is one quiet row, "Earlier today: <title> ›". With two lines
  the titles are joined by semicolons. With more, the first title and "and N more". A tap opens them in place.
- **"Backroads sets the times."** On a tour day whose lines have no time at all, it is the first quiet line of the list.
  A tour day with any timed line (Backroads' app times, Dec 25 to Jan 1) has no caption; a timed check-in or a plan
  added in Wander does not count. It goes with the lines when none without a time is left.
- **Short cards.** When no row has a time, the cards leave out the time column. On a tour day a short card does not repeat
  "From Backroads' itinerary", and the opened card keeps it.
- **Walk and Taxi.** A day that is not today offers Maps only. On today, a line after your last ride before your first
  check-in that is not behind you, and the hotel, offer Maps only, since you are not in that city yet (§22.2).

**Source links** are quiet: "From Larisa's Guide — the Itinerary tab ↗" in small gray, opening her sheet at the exact
cells (§4.6). Phone numbers can be tapped only when they're shaped like a phone number.

**About this place** (Ken, Oct 27: "a quick-access button that's colored and bold so it's evident but tasteful…
reviews… or background… about 3 to 5 paragraphs"): an amber, bold button under the photos of each line that names a
place Wander checked, here, on Next and on bookings. It opens full screen: "What reviewers say" with Google's rating for
a place to eat or drink, "Staying here" with Google's rating for a hotel or another place to stay (what staying there
is like; a hotel with a restaurant is a hotel), "Background" for anything else; one bold sentence, then 3–5 short
paragraphs; said as Scout's ("Written by Scout from Google's listing and reviews and pages on the web"), never her
Guide; the sources behind "Where this comes from ›". The writer is told who reads it by the place's own country: for a
place in Japan, word for word what it was always told; for a place anywhere else, "a group of family and friends
travelling together in" that country. Nothing about the travelers themselves goes to the writer. A piece is kept once
per place for every trip, so one written before Dec 3 2026 keeps its heading until it is written again. Written once per place and
checked sentence by sentence against what was read: reviewers' words only as written, no inferences, disagreements
said, prices only from the place or a dated guide, closures "as of". A place's own website gives the piece facts,
never wording: its sentences and its praise of itself stay out, and a hotel's first line is about the stay, never a
check-out time; Wander's own label on a stay's line ("Tonight's hotel:", "Check in ·", "Check out ·") never reaches
the writer, since a kept piece is read on any day (Dec 3 2026). A plan trip's pieces are written ahead after each import and read word for word before
travelers open them (Ken, Dec 3 2026: "preload (cache) each… review the text, make sure it is solidly 'Table for
2'… both instant response and superior writing"). A Guide trip's coming days are written ahead; anything
else is written on its first tap (about a minute) and then opens at once for everyone. While it is written the screen
reads "Reading about it… The first time takes about a minute: Scout reads and checks it. After that it opens at once,
for everyone." and keeps asking until the piece is there, also when the phone locks or loses its connection midway
(each ask is answered within 20 seconds, "still writing" or the piece). However many phones ask, a place is written
once. If the writing fails the screen says so with "Try again", and only that tap starts it again.

**Batch 241 (Dec 22 2026).** Walk and Taxi on a place that is only words (an added plan's café by name, a line of
the plan with no street) carry the caption Scout's buttons carry: "Maps will search for "<words>". Check it's the right
place before you go." Her own map link and a hotel's check-in carry none.

### 3.5 Reference, last

At the foot of the day: "Also in her Guide for today" for what has no line of hers; where everyone sleeps ("Tonight",
or "The night of Wed, Oct 14" on another day); "Notes and photos from the day" (below, §3.8; on a day still ahead, "Notes for this day"); her note for a whole stay, folded to one
row ("Larisa's note for the Okayama stay, Oct 6–8 ›"); the papers kept for that day (§9.6); and the gray footer: "Larisa's Guide, as Wander last read
it …" and "The trains are from your rail sheet, as Wander last read it … Japan time."

**Notes for this day** (Nov 30 2026, every trip). A day page shows the trip notes written for that day (§9.1) in a section
"NOTES FOR THIS DAY" just above "Photos from the day". Each note is shown whole, in the order written, with "Shared with
the trip" or "Just you". Someone else's shared note names its author and says "shared with the trip". A note that came
from Scout's evening question, a spoken note, or one told to Scout or kept from a Scout answer says so, and a changed note
says "changed". Another person's private note is never shown. A day with no notes has no section. Next never shows it.
With no signal the notes this phone has saved are shown. A note whose author tidied it (§9.4) shows the tidied words.

**Notes and photos from the day** (Batch 209, Dec 17 2026). Ken: "Adding a picture on TODAY and add notes should be
integrated." On today and on a day already lived the notes and the photos are one section under that heading: the
photos (§3.8), the day's notes under them as above, "+ Add photos" and "+ Add a note for this day". There is no
separate "NOTES FOR THIS DAY" or "Photos from the day" heading on those days. A day still ahead takes no photos: it
shows "NOTES FOR THIS DAY" alone when it has notes, and its "+ Add a note for this day" is under the day's list.
Today's top has "✎ Add a note" and "+ Add photos" side by side, each 44 points tall: the first opens Notes on today,
the second opens the phone's photos and then brings the page to this section, where they land.
Scout, asked how to add a photo or a note on a plan trip, names these ways first by the words on the screen (Today's
top, the writing box on Notes, this section on the day's page), then how a photo is shared, then that it can take one
itself (Dec 17 2026: asked "How do I add a photo from today?" it had offered only itself).
A sounding-out on the phrase card is kept with no brackets of its own (the card draws it inside brackets): an aside
becomes a sentence after the sounds, "Sin dung chaw dow fawng ah. Dung rhymes with sung".

### 3.6 Send this day

**Send this day ›** opens the phone's share sheet (or copies) for someone outside the four: her plan in her order with
her times and whose each line is, her Itinerary line, the booked trains, where they sleep, and "— from Larisa's plan for
the trip". Since Batch 232q (Dec 21 2026) it holds exactly the lines the day page draws as the sender's, in its order,
untimed lines and plans people added among them ("(added by Julie)"); the others' lines stay out; the date and city
are said once (no share title). No confirmation numbers. A time her tabs dispute goes out marked "her tabs differ on this; check before
relying on it". A time on another clock goes with its clock. **Share ›** (was "Send ›" until Dec 4 2026: the word every phone uses;
rules/tone.md) on a booked meal, check-in or tour sends its
name, day, time, address and confirmation, for a concierge. A hotel two families booked is named once under where they
sleep (Dec 3 2026). Where the phone copies instead of sharing, the screen says "Copied. Paste it into a message."

### 3.7 Play the day

The day's moments full screen, one per screen (Oct 15). Ken: "'Play the day' feels right"; for 2.0, "treat current as
1.0… make it fabulous".

- **Every day plays** (Oct 15). Ken, on a Backroads day: "Looking ahead I don't see it every day… I wanted to see Nikko
  and looked ahead at this backroads day. But nothing." Then: "Create play every day. Use what you have from the
  backroads content."
  - **Where**: "▶ Play the day" beside "Larisa's plan for the day" on a day with her timed plan; beside "The day with
    Backroads" on a Backroads day; beside "The day in her Guide" on any other day.
  - **A Backroads day** plays Backroads' own itinerary (the one Ken gave Wander, §4.5), moment by moment in its order:
    their words exactly ("Backroads' words" opens the whole passage, keeping its "…" where a sentence runs on), a short
    title, the length they give ("13 or 26 miles by bike", "1 hour"), and a photo of each place they name, each checked
    by AI to be that place. Where Backroads describes a place without naming it, a stand-in photo says so beside its
    credit. Her Guide's own lines are those moments where she has them (the morning meeting, each dinner by her name for
    it, the check-outs). Times only where she gives one; Backroads gives lengths. A choice in their day reads as one
    moment ("…, or a climb to a viewpoint"). Play on a Backroads day waits for Backroads' moments before it offers itself.
    The cover says: "The moments that follow are Backroads' general itinerary for their Day N, with Larisa's Guide's own
    lines where they're the same moment. Details can differ for your departure." Backroads' current web page describes
    another departure and isn't used. A moment quotes the sentence its title names (both, when the title names two).
  - **On the day's page**, under "The day with Backroads", one line names their moments with their lengths ("Backroads'
    general itinerary for their Day 1: Shuttle to Kanuma (2 hours) · … Play the day shows each, in their words."), so
    the ride and the stops are there without opening Play; her check-out, meeting and dinner follow in the list.
  - **Two moments with one name say whose each is** (December, Batch 201, Dec 14 2026: Jan 7 played "Check in ·
    Marunouchi Hotel" twice, once for two travelers and once for a third, with nothing to tell them apart). Under the
    name: "Yours · Ken & Larisa" on the reader's own, "For <name>" on another's. The Next button says the same in its
    small line ("Next · On arrival · Yours", "Next · For <name>"). A name that comes once in the day says nothing more.
  - **Check-out on the morning they leave** (day list, card, Home, Play): "Meet Backroads, Courtyard by Marriott Tokyo
    Station is at 8:30 AM, so check out before then. The hotel's own check-out time is 12:00 PM." A flight is named by
    where it goes, never quoted by its code line: "The flight to Ho Chi Minh City is at 10:00 AM, so check out before
    then." (Dec 11 2026) Where Wander has a time to leave for that flight's airport, the reason is that time: "Leave
    for Noi Bai airport by about 7:45 AM (Wander's estimate), so check out before then." The flight's own time stays
    beside a plan's own ride to the airport and for an airport Wander has no estimate for. (Dec 17 2026)
  - **Any other day** without her timed plan plays her lines in the day list's order.
- **A moment**: the photo, the time, the name, a line of her note, a train's booking, her bookings and dress code, the
  stop her tab names for the line, Maps, "6 photos". "Her full note" shows all her words for the line.
- **The list's corrections come along**: each moment carries what the day's list says about it (a booked arrival, "the
  sources give two times", her tabs differing), and the stop's hours when they don't fit her time (§3.4). A line her
  Guide marks done is never a moment. An open note never stops the words scrolling.
- **Her order, nothing dropped**: her travel lines (taxi, transfer, return, and "Leave…" lines) fold into the moment
  they lead to as "Getting there: 9:15 AM · Taxi back to …". A "Finish X" line joins X as "Then: …".
- **Moving**: a white **Next** button names what comes next ("Next · 1:30 PM / …"), with ‹ for the one before. Swipe left
  and right moves between moments; taps on the picture still work; swipe down, ✕ or Back closes. It never moves on by
  itself. Keyboard focus stays inside Play while it's open.
- **The cover**: a day that isn't under way opens on the date and city over the day's own first stop photo (or the
  city's), the day in a few sentences (her Itinerary line when there's no summary), "13 moments · 6:45 AM to 6:30 PM"
  (the span only when the first and last moments have times), and **Start**. To Larisa the summary speaks in her voice ("your tab"), as the day page does. When her tab has two
  versions of the day, the cover says which one Play follows. Today opens on Now, with the cover one step back.
- **Rain and sunset** (Oct 15). Play has no weather band, so the band's rain hours are said on the moments they touch:
  "The forecast has rain likely 2–6 PM" on the first moment of that span, "One forecast sees showers 9–10 AM" likewise.
  They come from the same forecast as the band, for days up to three ahead (§6.4). Today, only what's still ahead, on
  the next moment ("… until 6 PM"). Sunset is worked out on the phone for the day's city, on the day's own clock (Hué on Dec 26 is about 5:24 PM), and said as "about" with AM or PM as it is: on the
  cover ("sunset about 5:07 PM", never split across lines) and on the moment the sun goes down in. No sunset line once
  the sun is down. Ken (Oct 15): "the feature or info or view the user would want before they realize they want it".
- **Today**, each moment says when it is: Now, "in 45 min", Under way (someone else's line), Earlier today. A moment
  further off says This morning, This afternoon or This evening. A check-in that waits on a ride ("On arrival", "After
  landing") says none of these: the hotel's "from 3:00 PM" is not when they get there (Batch 203).
- **No sure photo**: the moment shows a drawing of its kind of stop (a bowl for a meal, a gate for a temple, a train, a
  bed for the hotel) on a warm colour, just above its words. On a Kyoto day her own map panel for that day fills the
  upper part, captioned "Larisa's map of the day" ("Your map of the day" to Larisa). On other days the upper part is a
  faint pattern of the drawing. Her map sits centred in its room. Nothing suggests a photo of the stop. A small photo
  shows whole over a blur of itself.
- **On a booked train**, its moment leads with the booked times and gives her plan's time beneath. Once you're on the
  train, no "Getting there" shows.
- **Your own photos**: photos shared with the trip, and your own, play right after the moment they were taken in
  ("Next · 1:42 PM / Andy's photo"), whole and uncropped, with their words under them when someone added a few. A photo
  with no clock comes after the timed ones. Someone else's photo shows only once its picture has come, and drops within
  seconds when its taker makes it private or deletes it (§3.8).
- **Motion**: photos drift slowly closer and fade into each other; none of that under Reduce Motion.
- **Moving on by itself** (Oct 16): the first time after 3 seconds, then every 4 (Ken: "with more photos, auto advance
  can be 1-2 seconds faster"; it was 5), a second photo at 2 seconds, the bar at the top filling for the
  moment showing. It waits while a finger rests on the screen, while a moment's full words or its photos are open, and
  while Wander isn't on screen; it stops at the end and never goes into the next day by itself. Ken: "Play day should
  auto advance after a few seconds… first change after only 2-3 seconds to teach users about auto… then slow to 5
  seconds for rest."
- **All its checked photos** (Oct 16 two; Oct 17 up to six): each fades in over the last, 2 seconds each (six photos,
  12 seconds; a tap moves on), with its own credit; after a pause it goes on from the photo showing, the bar filling over
  what's left. "6 photos" opens them full screen at the one showing.
- **On Home** (Oct 16): today's lines carry their places' photos, small at each line's end, and Next's box its place's
  photo on its right side — the same checked photos as the day's screen.
- **The end**: "That's the day.", ‹ back to the last moment, and **Play tomorrow**, straight into the next day's Play,
  or **See tomorrow** (the next day's page) when that day has nothing to play. Played on a day other than today, they
  read **Play the next day** / **See the next day**.

### 3.8 Your own photos

Each of the four keeps their own photos on the trip day they took them (Oct 15). Ken: "Yes. Value, delight. Not
gimmicks. Go", to: "let each of you add your own photos to a day… private by default, with a choice to share with the
trip".

- **Where**: "Notes and photos from the day" near the foot of today's page and of each day already lived (§3.5), and
  on the Notes page under the writing box ("Photos from today", or "Photos from Wed, Dec 16" for another day chosen
  there; none for a day still ahead). Today's top has "+ Add photos" too. With none yet: "Your photos from this day,
  kept with it." and, following the box, "The ones you add are shared with the trip." or "The ones you add are just
  yours."
- **Adding**: "+ Add photos" on today or an earlier day, several at once. Each is filed under the day its own clock
  says it was taken (else the day you're on), and shrunk on the phone. "Share with the trip" starts where you left it
  last time. Wander says where they went: "3 added, shared with the trip (some on Oct 14, when they were taken)".
  Beside that line, one tap changes who sees the ones just added: "Share them with the trip" or "Keep them just for
  me" ("it" for one photo). With no signal nothing is added and no such choice is offered.
- **The strip** shows your photos and the ones the others shared, by when they were taken; your private ones are marked
  "just you". Photos with no clock sit after the timed ones. A photo just added is brought into view in the strip
  (the strip moves, the page stays). When a photo could not be added or shared, the words say so in the warning
  colour and stay until the next try; good news fades after six seconds. (Dec 17 2026)
- **The viewer**: a tap shows them full screen, a swipe for the next, with who and when ("You · 1:42 PM · just you"). On
  your own: "Add a few words" (a caption, shown under it there and in Play), "Share with the trip" or "Keep it just for
  me", and Delete, which asks first ("Delete for good" or "Don't delete") and is gone for real.
- **Through Scout**: send a photo and say "keep this for today" (just yours) or "…share it" (keep_photo, prompt rule
  62). A receipt or a ticket stays a paper (§9.6).
- **Also in**: Play the day (§3.7) and the story of the trip, where shared photos lead their day (§9.8).
- **Privacy**: nobody else ever sees a photo its taker hasn't shared (§19).

#### 3.8.1 Photos: every photo on one page, choosing many, saving someone else's (Batch 221, Dec 2026)

Ken (Dec 18 2026): "Make sharing a flexible feature: one, all, or select in a way similar to iPhone photo app selection
from all available photos", and "yes to andy and Julie". Ken (Dec 19 2026): "It's not intended to be a full album, but
it is intended to allow sharing. I might want to download other people's photos that are made visible to me into my own
photo library. I want to look with joy at what someone else posted about their trip".

- **Where**: the page "Photos" (/photos). From a day's photo row, "All photos ›" at the right end of its heading (once
  the day has a photo; it opens /photos?day=that day, at that day). From the story's header, "All photos ›" (once there
  is a photo). From Home: a traveler's list has a row "Photos", with the newest photo's day ("Mon, Dec 21 · Hanoi") and
  the four newest photos this person may see; no row while there are none. It sits in the list under the calendar,
  above "The story so far", so today's card never moves. Someone following from home: §27. (Batch 222 gives this row
  three forms: §3.8.2.)
- **The page**: every photo this person may see (their own, and everyone's shared), by day, newest day first, each day
  headed as a day's page heads it ("Sat, Dec 19 · Ho Chi Minh City", the person's own city for that day). Each day opens
  with its first photo across the full width, whole, in a box from square to wide over a soft blur of itself; the rest
  three across, square, in the day row's order. Another person's photo carries their first name on its lower edge; my
  own kept back, "Just me"; my own shared, nothing. With none: "No photos yet. Add them from a day's page." (Batch 252:
  with days of the trip so far, "No photos yet. Tap Add beside a day to put that day's photos here." and a row for each
  day, below.)
- **The days with no photos** (Batch 252, Dec 26 2026). Ken: "Ensure I can review the set of saved photos in UI like
  Apple iPhone photo list, with standard "send" button and dates x subtle but visible (e.g., to quickly tell me if a
  date gap exists in case I forget to save anything from a particular location/date)". The moment: the evening at the
  hotel, which day of the trip so far has none, and add them right there. For a traveler only (none of it for someone
  following from home):
  - *The days of the trip so far*: from the person's own first day on the trip (the day page's reading of it,
    lib/guideDisplay myFirstDay and lib/planScreens myDays; the trip's first day when the phone has none) to today on the
    trip's clock, never past the trip's last day; none before the trip begins (lib/photosPage daysSoFar, PhotoBits
    useDaysSoFar).
  - *The strip*: one quiet line under the title of those days' numbers, oldest at the left, a small month word where a
    month starts ("Dec 14 15 16 … 31 Jan 1 2"). A day with a photo of this person's own in the page's dark ink
    (#3a3128), medium; a day with none of theirs in a pale ink (#9c8e7a, 3.0:1 on the page), also when someone else
    shared photos that day, since the gap a person looks for is their own. 13 pt numerals, each a 44 pt-high
    button that scrolls the page to that day (its photos or its row); a screen reader hears "Wed, Dec 16, none of yours".
    No box, border, heading or count. Wider than the phone, it scrolls sideways and opens at its right end, the newest
    days (lib/photosPage stripCells). Someone who joined late sees the others' earlier days on the page, not on the strip.
  - *A row for each day of the trip so far with no photo*, in its place among the days (newest first): one line, the
    day's heading words ("Sat, Dec 26 · Hué") in the muted ink, then "No photos" and "Add" (44 pt tall; the row 44 pt).
    A day that has only other people's photos says under its heading, in 12 pt muted, "None of yours on this day." with
    the same "Add" (lib/photosPage pageDays).
  - *Add*: the phone's photo picker; the photos chosen are kept on that day by the day page's own path
    (components/useAddPhotos, shared with DayPhotos: keepPhotos, "Adding 1 of 2", the same failure words, a photo whose
    own clock says another trip day goes there and the line says so, the one tap to change who sees them, shared or
    not as the person last chose). When they are kept the row becomes a day.
  - *While Select is open*: the choose line takes the strip's place in a box of the same 44 pt; each "Add" is off and
    out of sight in place, so no photo moves under the finger. "Select this day" and "This day as a collage" take 44 pt
    to tap but 32 pt of the line, so a day's heading is the same height in both modes.
  - Tests: backend/tests/photos-page-phone.test.ts (the days so far, the rows, none of yours, the strip, a follower).
- **The viewer**: a tap opens the full-screen viewer at that photo, with the taker's first name and the time, and under
  them the day and the city. A swipe carries on from one day's last photo into the next day's first. Everything the
  viewer does on one's own photo stays (words, share or keep, delete).
- **Choosing many**: "Select", top right, shown to someone with a photo of their own. Then "Cancel" top left, "Select
  all" (my own; "Select none" once all of mine are chosen) top right, "Select this day" ("Unselect this day") beside
  each day with a photo of mine, and the line "Choose photos to send or save, and your own to share or keep." (Batch
  252; it was "Choose your own to share or keep, and anyone's to save.") A chosen photo
  shows a filled round check at its lower right and a light veil; one that can be chosen, an empty ring.
- **The bar** (one fixed element, just above Wander's bottom bar): the count ("Tap photos to choose them", "1 photo
  chosen", "12 photos chosen"), then "Share with the trip" and "Keep just for me", each off with none of mine chosen or
  when every one of mine chosen is already that way. When that is why one is off, a small line under the buttons says
  so: "The photos you chose are already shared with the trip." or "The photo you chose is just for you now."
  (alreadyWords). They act on my own chosen photos only. On a tap they read
  "Sharing…" or "Keeping…"; then select mode ends and the bar holds one line for about four seconds: "12 photos shared
  with the trip." or "12 photos are just yours again." (counting only the ones that changed; "1 photo is just yours
  again."). With no signal: "That didn't go through. Try again when you have signal." and the choice stays.
- **Delete from the bar** (Batch 248, Dec 24 2026). Ken, with Photos in Select and one of his own photos chosen: "From
  this spot, can a user delete from wander? There should be a way. Perhaps next to "share," with confirmation." The
  moment: after dinner, several near-copies and blurred ones, gone in one go, nothing by accident. While at least one
  chosen photo is the person's own, the count line carries "Delete" at its right end: 14 pt, underlined, the light
  screens' muted red (#8a3a1a), 44 pt tall, above "Keep just for me" and never over "Share with the trip". Never with
  nothing chosen, never with only others' photos chosen, never for someone following from home (they have no Select).
  A tap deletes nothing: the bar's lines and buttons give way, in place, to the question, "Delete this photo from
  Wander for good?" / "Delete 3 photos from Wander for good?", or with someone else's photo chosen too, "Delete your 2
  photos from Wander for good? The other 1 is not yours and stays." ("Delete your photo …", "The other 2 are not yours
  and stay."), over "Don't delete" (outline, left) and "Delete for good" (the muted red filled, white words, right),
  the share buttons' size and the viewer's own words. Tapping a photo's circle, "Select all" or "Select this day"
  takes the bar back, since the question no longer matches; "Cancel" leaves Select as before. "Delete for good" reads
  "Deleting…", both buttons off, a second tap nothing; each of one's own chosen photos goes by the viewer's route
  (DELETE /api/trip-photos/:id, one call each, side by side; lib/tripPhotos deletePhotos), and those gone leave the
  grid and the choice at once. The bar's line, for about four seconds: "3 photos deleted." ("Photo deleted."). Someone
  else's chosen photo stays chosen and Select stays open; nothing left chosen, Select closes as after Share. Some not
  through: "2 photos deleted. 1 didn't go through. Try again when you have signal.", the ones that failed still chosen;
  none: "That didn't go through. Try again when you have signal." A photo already gone (deleted on another phone, the
  server's 404) counts as deleted. No undo. The page's foot is the bar's measured height in every state, the question
  included, so the last photos scroll just clear of it (12 pt). Words: lib/photosPage deleteChoice, deletedWords,
  countsAsGone. Tests: backend/tests/photos-page-phone.test.ts, photo-delete.test.ts.
- **Save to my Photos**: on a shared photo someone else added, in the viewer, beside the send button at the top
  (Batch 252, below). It hands the photo's file to the iPhone's own share sheet, where "Save Image" puts it in the photo
  library. Asked at the moment of the tap: a phone whose sheet takes no file shows "Touch and hold the photo, then Save
  to Photos." under it. A sheet the person closes says nothing.
- **The send button** (Batch 252, Dec 26 2026; Ken: "with standard "send" button"). The iPhone's share glyph (a square
  open at its top, an arrow rising out of it, a 1.9 pt line; components/SendGlyph), named "Send or save", the one
  drawing in three places:
  - *The select bar*: one button, the glyph then "Send or save", shown as soon as one chosen photo is one the person may
    send (their own, shared or just theirs, and anyone's shared one; lib/photosPage sendChoice, the viewer's rule). It
    shares its row with "Make a collage"; alone it takes the row; with only others' photos chosen, Share and Keep are
    gone and it sits with the collage. It hands every such chosen photo to the share sheet in one go, so the iPhone
    offers Messages, AirDrop, Mail and "Save N Images". The files are fetched as each photo is chosen, so the tap goes
    straight to the sheet ("Getting the photos…" when some are still coming); a photo taken out of the choice leaves the
    phone's memory too. More than 20 chosen: nothing is fetched ahead, and the tap says "Choose 20 or fewer to send at
    once." and does nothing else. The sheet refuses the tap (its permission ran out while the files came): "Ready. Tap
    Send or save again." A phone whose sheet takes no files: "Open each photo, then touch and hold it and choose Save to
    Photos." After the sheet, Select closes. (It replaced Batch 221's "Save N to my Photos", which took only others'.)
  - *The viewer*: the glyph alone at the top right, left of ✕, each 44 pt square and 8 pt apart, on every photo the
    person may send (sheetWords). On one's own photo it replaced Batch 247's "Send or save" link under the four links; on
    someone else's shared photo "Save to my Photos" stays too. Refused once: "Ready. Tap the send button again."
  - *After a collage is saved*: the viewer opens on it as before, with one line above the links for that opening only:
    "Kept in Wander, just for you. To put it in your iPhone's Photos, tap [the glyph, drawn in the line] at the top,
    then Save Image." ("Save Image" is the sheet's own row for one picture.) It goes once another photo shows or the
    viewer closes, and does not come back on swiping back.
  - Tests: backend/tests/photos-page-phone.test.ts (what the button takes: none, mine, others' shared, mixed, a
    just-mine photo, never another's unshared one, a follower, 21).
- **Who sees what you share**: to Ken and Larisa only, while someone follows the trip from home, one small line in the
  bar, in the viewer on their own photo and under the day row's box: "Andy and Julie see what you share, from home."
  ("Andy sees…" for one). The names are those People gives a planner; nobody else is ever shown it (§27).
- **Server**: PATCH /api/trip-photos/trip/:tripId/share { ids (1 to 500), shared } changes only the caller's own photos
  on that trip in one go and answers { changed, ids }, ids being the ones that are the caller's; anyone else's id is
  left alone and never named back. One decision, services/tripPhotos maySee, answers both the list and the picture.
- **Not built, on purpose**: drag to choose a run of photos, albums, favourites, reactions (Batch 222), any phone notice.

#### 3.8.2 Photos people talk about: reactions, a few words, Home's row, the evening line (Batch 222, Dec 2026)

Ken (Dec 18 2026): "Think through real world use cases and the way real humans might allow themselves to be drawn into
other people's photos and recommend new user experiences. And yes to andy and Julie. Think about optimizing for them from
home AND [another family] sharing and getting excited about sharing and triggering discussion." To the five ideas: "Write
it. And not just heart. Copy the full flexible emoji options in iPhone iMessage. Other than that all your suggestions."
No phone alerts in any of it.

- **Reacting, as in the iPhone's Messages**, on any SHARED photo in the full-screen viewer, for everyone who may see it,
  its taker and someone following from home included. Two ways: touch and hold the photo for half a second (the photo
  is built with -webkit-touch-callout: none, so the iPhone's own Save Image sheet stays away), or the button at the
  photo's lower right, a smiling face with a small plus ("React to this photo"); once this person has reacted, their
  emoji sits in that button in a ring. Either opens the bar over the photo: Messages' six in its order, ❤️ 👍 👎 😂 ‼️
  ❓, then this person's three most recent others (kept on the phone, `wander:emoji-recent`), then "More emoji". One
  reaction a person, a photo: a new choice replaces theirs; choosing theirs again takes it off. A tap outside the bar,
  or Escape, closes it. A reaction that doesn't go through: "That didn't go through. Try again when you have signal."
- **More emoji**: the full set in a sheet from the bottom, laid out as the iPhone's emoji keyboard: "Search emoji" and
  "Done", then the keyboard's groups in its order with its headings (Smileys & People, Animals & Nature, Food & Drink,
  Activity, Travel & Places, Objects, Symbols, Flags), eight across, scrolling, and a button for each group along the
  bottom. Every fully-qualified emoji of Unicode Emoji 15.1 without skin-tone forms (1,898; frontend/src/data/emoji.json,
  made by trip-data/session-tools/december/make-emoji-json.mjs from unicode.org's emoji-test.txt). The sheet and its data
  load only when "More emoji" is first tapped. Search finds every emoji with a word in its name that starts with each
  word typed ("bowl" finds 🥣 🍜 🎳); none: "No emoji with that name." Choosing one reacts with it and puts it first
  among the recents.
- **What everyone sees**: under the photo, each different emoji once, most used first, its count when above one, mine in
  a blue ring; a tap opens "Reactions": each person's first name ("You" for mine) and emoji, newest first, and "Done".
  On a thumbnail (the Photos grid, a day's photo row), up to three different emoji, most used first, on a small white
  pill at the upper right, no count.
- **A few words under a shared photo**: under the reactions, what people wrote, oldest first, each "{First name}  {words}"
  ("You" for mine), then (for someone on the trip) one box, "Say something about this photo", and "Send". Up to 280
  characters as a person counts them, kept exactly as written; the last 20 are counted down under the box. The writer
  can remove their own, and the photo's taker any under their photo: "Remove", then "Remove these words?" with "Remove"
  and "Keep". While the box (or the caption box) is being typed in, the viewer takes the part of the screen the keyboard
  leaves, and only then. The taker's own caption buttons now read "Add a caption" and "Change the caption".
- **Who sees whose** (inside the one decision of §3.8.1, services/tripPhotos maySee, asked for each reaction and words
  with its author): someone on the trip sees the reactions and words of everyone on the trip on any photo they may see;
  a follower's reaction and name reach only the people that follower follows (Ken and Larisa), never another traveler.
  A follower sees their own, another follower's who may see the same photo, and the followed planners' own; never
  another traveler's. Followers write no words. What someone no longer on the trip at all once said reaches no one but
  themself (backend/tests/photo-talk-left-trip.test.ts).
- **Home's Photos row** for someone on the trip, the first form that is true: (1) new photos from others since this
  person last opened Photos: "New photos from {names}" ("Mara", "Mara and Ken", "Mara, Ken and 2 others"; who shared
  last first), under it the newest one's day and city, the four newest; it opens Photos at that day. (2) Something new
  on my shared photos since I last looked: "On your photos", under it the newest three, each "{Name} {emoji}" or
  "{Name}: {first words}…", joined by " · "; it opens that newest photo in the viewer. (3) Otherwise "Photos", under it
  "Everyone's shared photos, and yours, by day". The first two read strong. "New" counts from when a photo was shared
  (TripPhoto.sharedAt, set as it turns shared by any route, cleared when it is kept back; one shared before this batch
  counts from when it was added). "Last looked" is kept per person on Wander, stamped by Wander's own clock: opening
  Photos (POST /api/trip-photos/seen { what: "photos" }) and opening a photo from the second form ({ what: "news" }).
- **The evening line**: from 8 PM in the trip's time, on TODAY's page and in Home's row, while this person has photos of
  today that are just theirs, until they answer for today. The day page, at the top of "Notes and photos from the day":
  "{n} of today's photos are just yours." ("1 of today's photos is just yours."; all of today's: "Today's {n} photos
  are just yours.", "Today's photo is just yours.") with "Choose which to share" and "Not tonight". Home's row, in its
  third form only: under "Photos", "{n} of today's photos are just yours. Share some?". "Choose which to share" (and a
  tap on that row) opens Photos at that day in select mode with today's own just-mine photos already chosen; nothing is
  shared until "Share with the trip", and sharing from there answers for today. "Not tonight" hides both until tomorrow
  (`wander:photos-evening:<date>` on the phone). Ken and Larisa, while someone follows them, see "Andy and Julie see what
  you share, from home." under it (once in the section). Both are lines on the page; neither floats or takes the
  visit's ask.
- **Server**: tables trip_photo_reactions (one per person and photo) and trip_photo_words, both removed with their
  photo or person; TripPhoto.shared_at. PUT /api/trip-photos/:id/reaction { emoji } (exactly one emoji: one grapheme, an
  RGI emoji, or on an older server's Unicode one built only of emoji parts) and DELETE /api/trip-photos/:id/reaction;
  POST /api/trip-photos/:id/words { words } and DELETE /api/trip-photos/words/:wordsId; a photo not shared, not on the
  person's trip or not theirs to see answers 404 as an unknown photo does. GET /api/trip-photos/trip/:tripId gives each
  photo sharedAt, reactions [{ emoji, name, mine, at }] and words [{ id, name, words, at, mine }], filtered for the
  caller (nothing on a photo kept back; the rows stay and return when it is shared again), and `seen`. A reaction is a
  follower's only new write (§27). A reaction or words tells the others' open screens to ask again by the trip's live
  stream with no name and no code: every member's phone hears that stream, a follower's included. For any change at
  all, a follower's open screen is sent only "ask again": no name, no code, no words, no notice over the screen
  (routes/sse.ts changeNewsFor; since Batch 220 it had been sent every change's name and words). Test:
  backend/tests/follower-live-stream.test.ts.
- **Cropping one's own photo (Batch 219, Dec 2026).** Ken (Dec 17 2026): "Can you add simple crops function to all
  photos to pull in from sides and corners instead of just each corner individually." In the viewer the photo's taker
  sees "Crop" after "Add a caption" (or "Change the caption"), before "Share with the trip" and "Delete"; nobody else
  sees it, and someone following from home never can. It opens the papers' simple box (components/PaperEdit,
  kind "photo"; lib/cropBox) over the viewer: "Cancel", the title "Crop", "Drag a side or a corner to crop.", the box on
  the photo with a circle at each corner and a bar at the middle of each side (a side moves in and out, a corner carries
  its two sides), and "Save". No straightening, Crisper or Turn: a photo is a picture, not a page. Save cuts the box from
  the photo's first picture on the phone (at most 1800 px, and a 480 px small copy, as when photos are added) and sends
  it with the box as parts of the first picture. The photo stays the same photo (id, day, caption, shared or just mine,
  reactions, words); its picture and thumbnail are replaced and the viewer stays on it, showing the new picture. The
  first picture is kept the first time and never overwritten (CLAUDE.md §6): Crop on a cropped photo opens on the whole
  first picture with the box where it was left, and offers "Back to the whole photo", which puts the first picture back
  (it stays kept). Save with nothing moved changes nothing; a box pulled back out to the photo's edges is "Back to the
  whole photo". With no signal the crop screen stays open with its box and says "That didn't go through. Try again when
  you have signal." Server: table trip_photo_originals (photo_id, image, thumb, width, height, box, created_at,
  changed_at), removed with its photo. PUT /api/trip-photos/:id/crop { image, thumb, width, height, box: { l, t, r, b } }
  and DELETE /api/trip-photos/:id/crop, the taker only; anyone else is answered 404 as for an unknown photo, and a
  follower is refused by the follower gate (services/follower MAY_CHANGE has no crop). The list gives the taker, on a
  cropped photo, `original: { url, box }` (box null when the whole photo shows again); a cropped photo's addresses end
  in "&v=<when it last changed>", and its picture's "not changed" tag carries the same, so every phone draws the new
  picture. The first picture's address (/api/trip-photos/image/:id/original) answers its taker only; anyone else, and a
  photo never cropped, 404 as unknown. A crop of a shared photo tells the others' open screens to ask again with no
  name (as a reaction does); one that is just mine tells no one. A photo already on someone's screen stays there while
  its new picture comes (lib/tripPhotos showKey), and a picture no list asks for any more leaves the phone's saved
  copies. Help's Notes paragraph says how; Scout has no line for it (its photo words, services/planTrip, are as
  before). Tests: backend/tests/photo-crop.test.ts, photo-crop-phone.test.ts.
- **A collage, and the day's collage made for you (Batch 247, Dec 2026).** Ken (Dec 24 2026): "Yes on collage", and "make
  photos impress me." The moment: a traveler with a dozen pictures of the day wants one picture to send home or keep.
  - *Make a collage.* In Photos → Select, with 2 to 9 photos chosen (one's own, or anyone's shared ones), the bar shows
    "Make a collage" under the share row, beside "Save … to my Photos" on one row as the two share buttons are (each half
    the row, the same type; one alone takes the whole row), so the bar stays low. Over 9 the button is not there and
    the bar's small line reads "A collage holds up to 9 photos." Someone following from home chooses nothing, so never
    sees it. The collage screen (components/CollageMaker.tsx; rules lib/collage.ts) is full screen and black: "Cancel",
    "Collage", "Save" at the top; the collage in the middle, already laid out, square, with thin light gaps around and
    between the photos; under it, the layouts for that number of photos as small drawings (two to four for each count
    from 2 to 9; the one in use marked), "Shuffle" (the photos change places, never into the order showing), and, when
    every photo is of one day, "Day and city" (on at first): the day as Photos heads it ("Tue, Dec 22 · Hanoi") in quiet
    dark type in a thin light band under the photos, part of the picture, so it never covers a face. Photos of several
    days have no band and no control. One line of help, "Drag a photo to move it inside its frame.", shows until the
    person first drags a photo, then never again on that phone. A photo dragged inside its frame (one finger or a
    mouse) slides within what the frame can't show, never to an empty edge; the page under it never moves. The first
    layout is Wander's: of the count's layouts, the one that cuts least of the photos (tall photos to tall frames), with
    the order taken kept wherever moving a photo would save nothing. A new layout fits the photos the same way.
  - *Save.* The collage is drawn on the phone from the full pictures (lib/tripPhotos photoFile), one at a time, 2048 on
    its longest side (2048 square, or 1905 × 2048 with the band), as a JPEG, and kept through the same path as adding a
    photo (keepPhotos, which now also returns the new photo's id; no server change): one of the person's own photos,
    just for them, on the day of the newest photo in it, with no clock of its own (so it sits after that day's photos
    with times). While it saves, "Saving…". No signal: "That didn't go through. Try again when you have signal.", and
    the collage screen stays as it was. A picture that won't load: "One of the photos didn't load, so there's no
    collage yet. Try again when you have signal." over the collage, and Save is off. Then Select closes and the viewer
    opens on the new photo, with the caption, Crop, "Share with the trip" and Delete, and the send button at the top
    with its one line (Batch 252, §3.8.1 "The send button"). "Cancel" changes nothing and goes
    back to Select with the same photos chosen. Nothing is sent to any AI or outside service.
  - *This day as a collage.* On Photos, a day with four or more photos this person may see shows "This day as a
    collage" at the right of its heading, once the day is over or after 6 PM on the trip's clock; never while choosing,
    never for someone following from home, nothing under four. No badge, no notice, no Home block (Ken, Dec 19: "a quick
    Easter egg you can enjoy and ignore"). A tap opens the same screen, already made from Wander's picks (lib/collage
    dayPicks, the same answer each time for the same photos): 4 photos give 4, 5 give 5, 6 or more give 6; only photos
    this person may see (their own, just-for-them ones included, and others' shared ones); most reactions from
    different people first, then photos with words under them (anyone's words, or the taker's caption), then the rest
    by the clock; of two taken within two minutes of each other, the one with more reactions (else the one taken first)
    goes ahead and the other waits until every other photo has been placed; with two or more takers, no more than half
    the picks from one person while that day's other photos remain. The top pick takes the largest frame (the first
    layout is the least-cut of those with one largest frame); the rest are in the order taken. The band is on. One more
    control: "Choose the photos myself", which goes to Select with Wander's picks chosen. A collage Wander saved (no
    clock of its own, and exactly a collage's shape) is never among the picks or counted toward four, so one collage
    never lands inside the next; a person can still choose one by hand. Its one known miss: a person's own square photo
    with no taken time (a screenshot, or a square photo whose clock was lost) looks like a collage, so Wander's picks
    skip it; it can still be chosen by hand.
  - *Send or save.* On every photo of one's own in the viewer (a collage, a cropped photo, any other), the picture goes
    to the iPhone's share sheet, the same code path as "Save to my Photos" (to text it home, or Save Image to the photo
    library); a phone whose sheet takes no file shows "Touch and hold the photo, then Save to Photos." Never on one's
    own photo for someone following from home (lib/photosPage sheetWords). Since Batch 252 it is the send button at the
    top right (§3.8.1 "The send button"); its "Send or save" link under the four quiet links is gone. Help's Notes
    paragraph says it in one sentence.
  - *Known and accepted*: a collage may hold another traveler's shared photo. If that traveler later takes the photo
    back, the collage stays with the person who made it, as a copy saved to their iPhone's Photos would.
  - Help's Notes paragraph says how (one sentence after the crop's); a traveler's Scout is given the steps (§7.6).
    Tests: backend/tests/collage-phone.test.ts (28), b220c-follower-plan.test.ts (the Scout line),
    photos-page-phone.test.ts (Send or save: mine, others' shared, a follower).
- **Not built, on purpose**: skin tones, phone alerts, words from followers, reactions on a photo that is "just me", any
  Scout tool (Help tells Scout the steps). Batch 219: a crop for receipts, Ideas for Wander pictures and Scout's
  attachments.
- **Chat parity**: none; Help says how to choose many and save, which Scout reads. Batch 252: Scout is given the send
  button's steps (§7.6, SCOUT_SEND_LINE); Scout already keeps a photo sent to it on the day asked (keep_photo), the
  same as "Add" on a day with none.

---

**Batch 232r part two (Dec 21 2026).** A countdown never says more time than there is. Over a line ("Next · in …",
"Then · in …") it reads whole hours past two hours, rounded down ("Then · in 10 hr", "in 2 hr" at 2 hr 31 min); two hours
or less keeps the minutes, a part of a minute not counted ("in 1 min" under one). "Leave in…" and "Flight in…" keep
their minutes under six hours ("Leave in 2 hr 31 min"), whole hours rounded down from six (LEAVE_MINUTES_WITHIN). Home
uses the same function (lib/guideDisplay countdownWords). The strip above the bar (start simple) shows for the lit line
when it is under way or two hours ahead or less, decided from the minutes its words were made from (each lit row's
data-now-in), since "in 2 hr" stands for anything from 2 hr to 2 hr 59 min: at 120 minutes yes, at 121 no
(lib/daySimple stripShows). The person's line under way (begun, not yet behind them by
doneThrough, no end of its own, never a flight, train, landing, check-out, check-in or to-do, and within the two hours Home's card keeps
it, homeFirst leadsUntil, so the day's last timed line is no longer marked in its third hour: Batch 244; lib/daySimple
underWayOnDay; from its own minute, as on Home, lib/homeFirst timedLinePassed, Batch 244 round two) is lit
"Started" and open, where "Now" used to be, when nothing ahead is lit; while a line ahead is lit, it says "Started" over
its time, as both Homes do, and (Batch 249) it opens by itself too when the plan gives it words of its own, so the line
someone is living is read without a tap ("Arrive in Danang": "Change into your biking clothes at the airport…"); with
no words of its own it stays closed (lib/daySimple underWayOpens). A plan the person added in Wander is marked the same way while Home says "Started" over it
(Batch 244, lib/homeFirst addedPlanUnderWay); another person's added plan under way gets the same small "Started" over
its time in the others' part, never lit (Batch 244 round two). A to-do (a deadline) is never under way, as on Home,
whose rule never lets its hour pass: "Deadline · …" until its time, then "Passed · …" closed and quiet, never lit
"Started" and never what makes the next line "Then" (Batch 244 round two, R2-5). A check-in is never under way either,
whether its time is a clock time or words ("On arrival"): its hour opens a window, Home never calls it started, and a
check-in is drawn after the day's last ride, so it was the one line that could be marked "Started" below a bus still
ahead (Jan 7) and turn the bus's "Next" into "Then" (Batch 244 round three, R3-1). The lit card says "Started" once,
beside its title: at a line's own minute the line is both under way and the day's next line, and it carries no small
"Started" over its time (round three, R3-2, lib/daySimple smallStarted). The next line says "Then" only when the list draws above it a line of the
person's under way or an untimed line of theirs still ahead (for a plan added in Wander, one above the day's evening);
otherwise "Next" (Batch 244, lib/daySimple nextWord). "Earlier today" with two or more folded lines names the first and "and N more"; the row's
last words and its mark never part. A line's words read her family codes as the people, through the trip's own parties
(lib/familyCodes). "(join ABC?)" on that family's line makes the family the line's firm people and the rest of its
people those who may join (joinSplit). The whose row, open and closed, names only the firm people (joinWhose): to one of
them "Yours · Bo, Cy & Al", with "Ken and Larisa may join" under it; to a reader who only may join, one row in place of
the two, "Bo, Cy & Al · you and Larisa may join" ("you may join" alone); to someone following from home the names, never
"you". The line stays in the day of everyone on it, and filters as before. In the named-people form the signed-in
person's own name is "you", first ("(with you, Eve, Xu & Eli)"), never to someone following from home;
a bracket of codes whose people the line already names is not said; her cell's words stay in the data and in "From
Larisa's sheet". "Yours ·" with every person on the trip that day reads "Everyone" (lib/guideDisplay peopleOn), never
for someone following from home. A zero amount of rain under a 20% chance has no bracket. In a hotel card with several
bookings, a tentative booking's tag sits after its dates, on their line.

## 4. Larisa's Guide as Master, and the Importer

### 4.1 Where her Guide comes from

Wander reads snapshot copies of her sheet that Ken downloads and gives to Wander. It never reaches her online sheet.
Ken's words for it: "never reach her online sheet". Changing that is Ken's call alone. Wander never uses the Google
Drive connector.

New copies during the trip. Ken (Oct 2): "I want you prepared for a new copy anytime during the trip that Larisa makes
changes to the sheet by phone or iPad. When she does that, I need to download with my phone (only device) and give to
you over the long distance remote control from Japan to Mac." The procedure (trip-data/session-tools/guide-update)
finds the copy, imports it into the test copy, and lists every warning and changed cell. Each is read before
production. After production, only the changed days' summaries are rewritten, and each is read before it's published.

### 4.2 How Wander reads her Guide

Ken (Oct 4): "I want to reinforce that this smart parsing of her unstructured (sometimes random) entries are the power
you bring. That intent and requirement should stay durable across sessions please." Ken (Oct 2): "Larisa has spent a
great deal of time on that spreadsheet. She is precise and intentional. Everything earning a place in the spreadsheet
is important… every word, image, and number [is] 'data' that is valuable…"

- **Every tab**, with each tab given exactly one reader: the Itinerary, a day plan, a reservations tab, a booking email,
  an actions list, a pasted copy of Ken's rail sheet. Columns are found by their header names. Her words are kept as
  written, her Notes column and rows without a date included. Sections she marked "SKIP" stay out.
- **Every word on her pictures** (flight confirmations, booking screenshots, illustrated maps). Scout gets each
  picture's full words, read once even when she pasted it in several tabs (Oct 2).
- **Pasted emails** for bookings and deadlines. A deadline worked out from a rule ("reconfirm 3–7 days prior") says so,
  quotes her words, and is listed on its last day. A date when charges start closes as that day begins (Oct 4).
- **Every line records its exact cells**, so Sources can open the spot (§7.4).
- **Day tabs**: time blocks, choices in a block, who each line is for, her stop list's map links, and a date matched
  when her tab gives none (Wander says how it matched).
- **Her shorthand**: initials become names ("KL day trip" is Ken & Larisa's; "AB / JD" is Andy & Julie). Initials no one
  on the trip has ("LT") stay as she wrote them; her "LT actions" list is a heading, never a person.
- **Her informal lists** in the Actions tab: a cell ending "actions" or "to do" heads a list of to-dos.
- **Backroads dinners** listed "Day 1" … "Day 7" are dated from the first Backroads night in her Itinerary, and say so.
- **Done marks** ("— DONE", "DONE —", "(done)", a tick) close a question or line, which then isn't shown as open.
- Hotel dates written into a hotel's name win over the date columns. A room description beside a hotel isn't the day's
  line. Working notes in a heading never create a city. "By 3:45p" is never a start time. Tab names cut at 31 letters
  end at the last whole word with "…".

(Claude) Never trust "accepted" on an import: a sentence she typed in the hotel column became a second hotel (Oct 4).
Fix the reader with a general rule tested on her real cells; never her sheet. Before asking Ken about her sheet, read
the cell. Ken (Oct 10): "There is no lt. why do you keep asking?" Ken approved (Oct 11): everything she wrote is data
Wander holds and Scout can answer from; how much screen work each piece gets is proportionate. Ken is asked only when
two readings would give a different time, place or booking.

**A picture older than her text.** Her Tokyo day tabs open with an illustrated map labelled with earlier dates. Ken
(Oct 15): "The map is old and should not be the target. Text under is correct". When Wander's reading says a picture
dates the day differently, the day page doesn't offer the picture, and Scout says it's her earlier plan. Home's tab by
tab says under it: "The dates in this picture are from an earlier plan. Her text in this tab is the plan Wander
follows."

### 4.3 A new copy

A good copy replaces the Guide layer, and Wander records what changed. A copy that looks broken (no itinerary, no
dates, or far fewer hotels or tabs than last time) is refused, and the last good reading stays.

Nothing people added in Wander is lost on a re-read. Plans added in Wander are stored apart from her Guide. An idea
that leaves her Guide carrying anything someone added is kept, marked "No longer in Larisa's Guide"; if she renamed it
(one new idea in the same city shares a distinctive word), the additions move to the new one. Wander's I'm in marks
survive (only her X marks are replaced). A maybe taken off the list stays off. Her maps, Wander's place notes, the
Backroads itinerary, the sheet's link and the day-plan version Wander follows are all kept.

### 4.4 Wander's own notes on her places

When her Guide only names a place (a Backroads stay, say), Wander can keep its own note on it, apart from her Guide:
where it is and where that came from (Oct 2). Scout reads it beside her stay, marked as Wander's addition. Sources lists
it as Wander's note. Walk, Train and Taxi use its location when nothing of hers gives one, and the Home map places the
stop by it. A stop is never given an old stop's pin by its dates alone.

### 4.5 Her other sources

From CLAUDE.md §2: "Her view-only share links (Apple Maps guides, her Google map) may be read; say so first."

- **Her Apple Maps guides** (Oct 2). For some days she made a guide in Apple Maps. **See her Apple Maps guide for the
  day ↗** opens it as it is now. Scout knows each guide's places and addresses and Wander's straight-line distances
  between them. Ken: "Scout might add value by saying what's close and what isn't". Scout says which are close and which
  need a train or taxi, as straight-line distance, never a walking time, and never reorders her day. Where her guide and
  her tab differ, Scout says both. A guide is matched to its tab by name; one no tab matches isn't put on a day.
- **Her Google map** (Oct 11): her map of every location of the trip, in layers she named. Anyone asking for it gets the
  link ("Open the Google map"; to Larisa it's her own). Scout uses her pins for "where is…", what's close to what, and
  directions when her sheet gives no address. A layer's name is hers, never a date. Wander reads its public export
  again every few hours and keeps the last good reading. A pin far from every town of the trip is weighed against her
  plan; a misplaced one is never used for directions.
- **Backroads' itinerary** (Oct 4). Ken gave Wander Backroads' detailed itinerary for their week. Its words are kept as
  written, its days dated from the day her Guide meets Backroads. Scout reads it as "Backroads' own words, given to
  Wander by Ken — NOT Larisa's Guide". It is their general itinerary, not one for this departure, and Scout says so
  when it matters. Where it and her Guide differ, Scout says both.

### 4.6 Seeing her Guide in Wander

- **Your Guide, tab by tab** (Home): her tabs in her sheet's order, each opening on its own. Her pictures open full
  screen ("See the picture ›": pinch or double-tap to zoom, Done or Back to close). Wander's own links say they're
  Wander's.
- **Find a word** at the top of tab by tab: every tab and every word on her pictures, searched on the phone, no accents
  needed ("osaka" finds "Shin-Ōsaka"). Each find shows the tab and cell, her words around it with the word marked, the
  day it belongs to, and "Open this spot in your sheet ↗". It works with no signal after the first search. A word she
  never wrote: "Nothing in your Guide says '…' — at least in the copy Wander has."
- **The whole trip on one page** (Home, under the calendar): day by day (where, her line for the day, where you sleep,
  meals booked; on a plan trip each day carries its own lines in her words and order, the first three and "and 5 more"
  on a phone, every one on a laptop under "The plan for the day", Batch 165; on a plan trip the day's city is the person's own, §22.7); where you sleep (titled "Where everyone
  sleeps" on a plan trip that lists another family's hotel; dates, nights, whose, check-in and check-out, confirmation, free to cancel until);
  every meal in her dining tab with any disagreement; flights and booked trains in one list (on a plan trip, "Flights
  and trains", holding the plan's flights and trains); every date to keep in mind.
  A table on a laptop, a list on a phone. Every row opens its day. On the phone each city's run of days starts with
  the city's photo, its dates and its name (§16).
- **Open at this spot in her sheet.** The phone opens her Google Sheet at that tab and those cells; Google decides who
  may see it. Wander never opens her sheet itself. A tab Wander has no address for opens her sheet, with the tab and
  cell named in words. Her sheet's address and tab ids live in the database, never in this public repo.
- **Settings → Where Wander's plan comes from**: the copy of her Guide and Ken's rail sheet, each with when Wander last
  read it, in Japan time on every phone.

---

## 5. Trains: Ken's Rail Sheet

### 5.1 The source

Ken's rail sheet is his own Google Sheet of rail reservations, written with AI help (Sep 30). Wander reads it live and
read-only: its robot can only view it, and nothing in Wander writes to it. It's read again every 10 minutes; a new copy
is kept only when something changed; if a read fails, the last good copy stays and Wander says so. It's never merged
into her Guide. Its tabs are recognized by their header rows (the trains, the ticket pickup steps, a rebooking tab), so
they'd be read the same way in any sheet.

### 5.2 Trains on screen

Each leg shows its times, train, class ("Green Car (JR's first class)"), car and seats, reservation number, how many
people, the sheet's own status words, its notes, and where it came from ("From Ken's rail sheet, written with AI help —
Rail Detail tab, row 6"). A leg with no booking says so. A leg the sheet marks "?" says its open question right there.
24-hour times get their 12-hour words ("18:17 (6:17 PM)"); 10:00–12:59 only gain AM or PM.

**Whose trains.** A leg with seats for the whole group is everyone's. Fewer seats are the sheet owner's couple (Ken &
Larisa). Andy and Julie never get Ken & Larisa's trains as theirs; a note that says whose ("Ken + Larisa only") shows up
top.

**Status words.** A status that starts with Done, Complete, Confirmed, Verified or ✓ is settled: shown in the colour of
a thing done, never under Don't miss, and Scout is told it's done (Oct 4). A "PENDING — SmartEX…" check goes once you're
aboard. A status naming a day already past reads: "The rail sheet still said, when Wander read it …: "…" Wander can't
tell whether that has been done since", with whose job it was.

### 5.3 Rebooked trains

When the sheet gains a rebooking tab, Wander marks each train it lists (Oct 9). A cancelled booking's number, seats,
cost and notes are kept only as "the cancelled booking's", never on a screen or from Scout as current. A rebooked train
says "Rebooked on Ken's new card — car and seats are on the paper tickets" until the new details are in the sheet. A
train cancelled and not rebooked says there's no booking for it.

### 5.4 The ticket pickup page

The sheet's pickup tab, step by step, in its order and words, with a tick for each that stays on that phone (Sep 30).
It opens at the step you're on, folds ticked steps to one line, titles each reservation by its journey with the
reservation number in bold and "The ticket should say:", and counts in tickets ("4 of 6 tickets ticked on this phone —
next: JR West 5"). A row of jump buttons sits near the top. It opens with no signal once seen. After the pickup day,
a ticket this phone didn't tick is said at the top of Home and Next on the morning it travels, with the sheet's own words
on where it can still be had. Once tickets are in hand, the collection steps are left out.

### 5.5 Your seat, from the ticket you kept

A train's card shows the car and seat from a ticket kept in Papers for that day that names the same train: "Car 9, seat
11-D, on the ticket you kept" (Larisa sees "on the ticket Ken kept"). Ken (Oct 13): "I know Scout knows my seat, and I
can't read it, and it's not showing up." A ticket carrying two trains gives each train the car and seats written after
its own name.

### 5.6 When the sources differ

Worked out by rule, never settled: when the rail sheet and her Guide give a train different times, both show, each with
its source. A window that holds the time ("ideally around 4:45–5:00 PM" for a 4:58 train) or "leave 6:15 or later" is
agreement. The difference shows until every time it names has passed.

### 5.7 Train status

Scout has no train-status tool: the old one read an empty route list and said there were no trains (withdrawn Oct 10).
For delays Scout finds the railway's own status page and says it found it online. It never says whether a train will
run. On a day with a train, the storm watch adds JR's rule (§6.6).

---

## 6. Weather and the Storm Watch

### 6.1 One source

The day's weather is the live forecast (Open-Meteo, in °F) for where you'll be. Its source and time ("Open-Meteo,
10:38 AM your time") have their own small line under it (Batch 204). Her pre-trip forecast shows only when
there's no live one, labelled "Her pre-trip estimate" (Oct 10). Ken (Oct 13), on Scout and the screens: "yes. One
unified and correct source". The day page, Home and Scout use the same forecast and the same words (one file on each
side, a test failing if they differ). Wander asks for 15 days (asking for 16 failed between midnight and 9 AM in Japan).

### 6.2 Which place

- **A day lived away from its town** (December's first day, at home in California) has no forecast, on the day page, on
  Home or from the server: the town's weather is not that day's (Dec 1 2026).
- **Where you sleep that night**: "Forecast at the <hotel>: 48‑66°F, 68% chance of rain". The town's forecast only when
  there's no stay that night, and before a person's own first night (they're on the plane). More than 7 days out the
  line says "Early outlook". A day that's over shows no forecast.
- **Two places when the day goes somewhere else** (Oct 13). Ken: "staying at [the hotel], but the day plan is to go to
  Mashiko, so both weathers should be there, even if it means an additional line of small text with the same standard
  spacing between lines. That should always be true if you can identify a different location from the plan." A day trip
  in her plan for you gives "Mashiko: …" then "Tokyo: …"; a travel day gives "Tokyo this morning: …" then "Nikko
  tonight: …". A second place counts only when it's more than about 15 miles from where you sleep. Plan words in a
  headline ("Rest Day", "Departure") are never a town. Home goes by the clock (Batch 232p, Dec 20 2026: at 9:53 PM, two
  hours after Ken's flight left Ho Chi Minh City, Home still gave that city's weather above Hanoi's): once the journey
  that leaves the morning's town has left, by the plan's own time for it, Home gives only tonight's town, still named
  ("Hanoi: …"). The journey is the person's own flight out or train that day (production's Home also counts a ride to
  another town; a ride to the airport or a station is still in the town). With no time for it in the plan, both stay.
  A day trip's second place is unchanged (components/TodayWeather, lib/guideDisplay leavesMorningTownAt; the new Home's
  card, lib/homeFirst bandWeather).

### 6.3 How much rain

Every forecast gives the day's expected rain in inches right after the chance: "rain 90% (.09")" on Home, "90% chance of
rain (.09")" on the day page. Ken (Oct 13): "rain percentage is important, but especially in Japan, the quantity of
rain matters, so can you in parentheses right after the percentage put the quantity of rain in inches? E.g., (.0x")".
An amount that rounds to nothing beside a chance of 20% or more reads "(under .01")". When the main forecast gives 30%
or more, Europe's, Japan's and the US models are compared: "though other forecasts show little rain" when none shows any
to speak of, "but the forecasts disagree" when some do.

### 6.4 When the rain comes

On a day up to 3 days ahead with a 30%+ chance, the day page says when it's most likely: "90% chance of rain (.09"), most
likely 3–7 PM, with showers possible 8–10 AM"; also "until 10 AM", "from 6 PM", "likely through most of the day", "on and
off 8 AM to 6 PM" (Oct 13). An hour is "most likely" when the main forecast gives it 50%+ or two of the three models put
measurable rain in it; "showers possible" when one model alone puts .02"+ in it at a 25%+ chance. Between 7 AM and 10 PM
Japan time. On today, only the hours still to come, worked out on the phone, so a morning copy stays right with no
signal. On a travel day, the morning's town gets its hours to 1 PM and tonight's town from noon. Not on Home.

### 6.5 Staying current

Home's line and the day page's lines ask again whenever the phone shows Wander again (unlocked, switched back to), once
more a minute later, when the signal comes back, and every 5 minutes while in view (Oct 14). A copy under 30 minutes old
is reused, the same time Wander's server keeps one. The forecast Scout read for an answer becomes the phone's copy, so
the screens show the numbers Scout just said. An older forecast never replaces a newer one. The phone keeps a copy for
no signal; a copy kept by an older version of Wander is fetched again.

### 6.6 The storm, warning and train watch

A watch on Japan's weather agency (JMA) for each person's own places, today through 5 days ahead (Oct 14; Ken, Oct 13:
"yes"; live before the Oct 21 Shinkansen). It is silent unless one of these holds:
- a Level 3+ warning is in force for the town you're in today (all of it, or "part of" it);
- a medium or high chance of warning-level weather there (by region for the next day or two, then by prefecture, said
  as the prefecture's, as far as the agency's outlook goes);
- a typhoon or tropical storm forecast within about 190 miles of you within 5 days, checked hour by hour along its track.

Its places are the day page's (where you sleep, a day trip, a travel day's start), the airports in her plan that day,
and the areas a travel day's road route crosses. A day with a train adds JR's rule: planned stops are usually announced
the day before, and a cancelled train is refunded in full. Its line is first under Don't miss, with a link to the
agency's English warning or typhoon map, or the Shinkansen's status page. Scout sees the line with every question, so a
typhoon on a travel day is said even when asked only "anything I should know about the 21st?". When part of the agency's
data can't be read, Scout says so and never gives an all-clear. A file that has stopped updating is refused.

### 6.7 Packing tips and the Safety tips note

**Packing tips** (Scout's packing_tips; Oct 12): Ken: "Adjust your packing tips for this. Don't say obvious things. Be
helpful." From the live forecast at each of that person's hotels, from their own first night: up to three items tied to
their dates and to what her Guide and Backroads have them doing, then a checked list of what Americans most often wish
they'd brought to Japan, seven in all. Nothing Backroads already tells them, no umbrella to pack (convenience stores
sell them), never "mild" or "bring ordinary clothes". Rain is "likely" only when all three models show it; otherwise
"may", saying the forecasts disagree. Julie and Andy were offered this once in Scout before they flew (§7.5). A trip
built from a plan has its own checked notes (§25.2).

**The Safety tips note** (Home, for Larisa, Andy and Julie; Oct 13): Ken got an alert pointing him to Safety tips, the
free warning app from Japan's Tourism Agency; he installed it, "and you're with him". "Here's how" shows three steps and
an App Store button; "Got it" puts it away for good on every phone. Ken: "Messages should be gentle".

### 6.8 The weather in Home's calendar (Dec 3 2026)

Ken, choosing among three pictures: "Weather: a (your pick). And you are correct the icons needed more contrast."

- **What a square shows**: a small drawn sky (sun, part cloud, cloud, fog, rain, snow or storm) and the day's high, on a
  white pill at the square's foot. The sky is drawn in grey, amber and blue: an emoji cloud is near white on that pill.
  A screen reader hears it after the day's name: "Tuesday, December 15, Hanoi, drizzle, high 67°F, an early outlook".
  The sky is the one the day's own forecast line draws, decided once (Batch 169: Dec 16, clear with a 20% chance of
  rain, drew a plain sun on the square and a sun behind a cloud on the day): snow and thunder from the weather code,
  then the chance of rain as the day's words read it. When the chance changed the picture the words say the picture
  and the chance: "partly cloudy, 20% chance of rain", "rain likely, 60% chance" (Batch 171: a square drawn partly
  cloudy was read "clear, 20% chance of rain").
- **Which days**: today and the 14 days after it, as far as the day screen's forecast reaches. A day gone by has none.
  A day past the reach shows an average until the reach arrives (below). A day lived away from its town (a flight day
  that starts at home) has none, as its own screen has none.
- **An average with a \*, for a day the forecast doesn't reach yet** (Ken, Dec 10 2026: "add averages with an * next
  to the temperatures on the homepage calendar so they all have a number… that * should go away as the accurate
  forecast moves out while we're there… Most of the time, people will not even look at it, but if they want to know if
  it's real, they can know"). The square shows the average daily high of the town it names, for that day's month, and a
  \*: "75°\*", with no sky. When the forecast reaches the day, the forecast takes its place and the \* is gone; from
  then on the number follows the forecast as it firms. Under the calendar, only when a \* shows: "\* The average high
  there for the month. A forecast takes its place about two weeks before the day." A screen reader hears "average high
  75°F for December". The day's own screen says the same average where its weather line goes, while the forecast
  can't reach it: "The average high in Siem Reap in December is 88°F. A forecast takes its place about two weeks before
  the day." On a nearer day it shows only when no forecast could be had (no signal), and says so (Dec 11 2026).
  - The averages are kept on the phone (`frontend/src/lib/usualHighs.ts`), December and January, °F: Hanoi 71 / 66,
    Hoi An and Da Nang 75 / 76, Siem Reap 88 / 90 (those three from Backroads's printed climate table, each within
    about 2°F of a published station average and of Open-Meteo's archive for 1991 to 2020), Hué 75 / 74, Ho Chi Minh
    City 89 / 90, Tokyo 54 / 50 (published station averages, checked against the same archive), Shiga Kogen 28 / 22
    (the archive at the trip's own point, 5,801 ft: no official station). A town or month with no number here shows
    none, never a guess.
  - Each person's own town: the square's average is for the town that square names for them (§22.7). A square that
    names no town has none.
  - A day inside the reach that the forecast left out, or every day ahead when there is no signal and the phone holds
    no copy, shows its average with the \*, once the forecast has answered or failed. Before that answer a near day
    waits, so no square shows an average and then swaps to a forecast a moment later.
  - An average is only drawn. It is never kept as a day's forecast, and the day's own screen does not show it.
- **The same forecast as the day's screen**: the place you sleep that night (§6.2), read from Wander's server in one
  ask for the whole trip (`GET /api/weather/trip/:tripId/days`, for the trip's own people). Each day's answer becomes
  the phone's copy for that day (§6.5), so a day opened from the calendar draws its weather at once and the square and
  the screen never differ.
- **Nothing moves when it arrives**: on a trip with a day from today on that can carry a number (inside the reach, or
  with an average), every square's date and town sit 8 pt higher from the first drawing, decided by the dates and the
  towns alone.
- **When the forecast can't be had**: Wander's answer is laid over the phone's copies, so a day Wander couldn't read
  this time keeps the forecast its day's screen still shows. With no signal the phone's copies stay. An answer with no
  day in it is asked again after two minutes; any other answer stands for thirty.
- **An early outlook** (a day more than a week off) shows its high like any other square. The day's screen says
  "Early outlook", and so does the screen reader.
- A Guide trip whose days are all past asks for nothing.

### 6.9 Weather, day by day (Dec 11 2026)

Ken (Dec 11 2026, with a picture of a sheet of highs, lows and rain by day): "I'd like a single tap somewhere off of the
overview that gives detailed high and low temperatures similar to what I've attached to help someone plan. The notes
should be simply what is happening that day in brief form."
- **Where**: a row under Home's calendar, above "The whole trip on one page": "Weather, day by day" / "Highs, lows and
  rain where you sleep each night". Shown while any of the person's own days is today or later. The page is
  `/weather`, titled "Weather, day by day", with "‹ Home".
- **The whole trip at a glance** (Batch 175). Ken, on Batch 174's card a day: "Planning tools are helped by a gestalt,
  not a long scrolling list… an overview of detailed weather to help someone PLAN." Three designs were drawn with the
  trip's real forecast and a fresh judge chose this one. Under "The low and high where you sleep each night, all on one
  scale. Tap a day for what's happening.", a scale (0° to 100°, wider only if a day passes either end, 32° marked) and
  the person's own days (§22) from today on, grouped in stays: a cell in the town's calendar colour with its name and
  dates ("Hanoi · Dec 15–17"), beside a 30-pt line a day: the day ("Tue 15"; today "Today"), the sky, the chance of
  rain (every one shown; 30% or more in blue), the low, a bar from low to high on the one scale coloured by the
  temperature itself (blue at freezing to red when hot) through a dashed freezing mark, the high, and ›. A day lived
  away from its town (in the air from home) is its own stay, "Travelling", its line reading its note in place of
  numbers. Days in a row showing the same monthly average are one line ("2–6"): five equal lines would look like
  forecasts that do not exist. At 393, 402 and 440 pt the whole of the December trip sits above the tab bar.
- **A tap opens the line's note under it**, one line open at a time: the note and "Open Fri, Dec 18 ›"; a folded line
  lists each of its days ("Sat, Jan 2 Train to Nagano ›"), each opening its day.
- **The numbers are the calendar square's** (§6.8, through the same choice, `squareNumber`): the forecast where you
  sleep that night, drawn as the square's sky; past the forecast's reach the town's average high and low for the
  month, marked "average" across the sky and rain columns, its bar drawn pale (Batch 178; Ken, Dec 11 2026, on
  "usual": "just a funny word choice", then "Yes on 'average' please"). Under the lines, only when "average" shows: "Pale bars
  marked “average”: no forecast reaches those days yet, so they show the town’s average high and low for the month. The
  forecast takes its place about two weeks before the day." A screen reader hears each line whole: "Fri, Dec 18, Ho
  Chi Minh City: partly cloudy, 33% chance of rain, high 93°F, low 78°F. …", the chance of rain said once.
- **The average lows** (`frontend/src/lib/usualHighs.ts`, `usualLow`), December and January, °F, from the same three
  sources as the highs, read Dec 11 2026: Hanoi 60 / 58, Hoi An and Da Nang 68 / 67, Siem Reap 69 / 68 (Backroads's
  print, each within about 1°F of the station table), Hué 66 / 64, Ho Chi Minh City 75 / 74, Tokyo 39 / 34 (station
  tables, checked against Open-Meteo's archive for 1991 to 2020), Shiga Kogen 15 / 9 (the archive at the trip's own
  point: no official station).
- **The note, in brief** (`frontend/src/lib/weatherDays.ts`): where the day goes, then the first thing in the plan that
  day. Where it goes: the person's own flight or named train, said "Fly to Hanoi" or "Train to Nagano", the day's last
  only, with no clock time (a departure time with no zone, on a row about another town, could be read on the wrong
  clock); her line that is itself a flight is said up to its first comma ("Flight to Hué"). Then the day's first plan
  line that is the person's own and is not a ride, as written, with its time when it has one ("6:00 PM Michelin food
  tour, booked on Viator"). A day with nothing of the person's own reads "Nothing planned yet" when opened.
- **Scout**: get_weather already answers any day of the trip (§25.1); the page adds no new thing to do.

---

## 7. Scout

### 7.1 Who Scout is

Scout is Wander's guide, asked in words or by voice from every screen. Its voice is a Backroads guide, knowledgeable and
warm. Ken (Apr) on those guides: "some of the best employees in any job I've ever seen." The test: would a world-class
trip guide say this, in this tone, at this moment? Scout answers the question in its first sentence, keeps in-the-moment
answers short, never repeats a paragraph, and uses no spreadsheet words. It says "Larisa's Guide" to everyone but
Larisa, and "your Guide" to her.

### 7.2 What Scout reads with every question

- Her whole Guide, every tab, with every word on her pictures; every date with its weekday; who isn't in Japan yet on
  each date; today, tomorrow and yesterday named.
- Ken's rail sheet, Backroads' itinerary, her Apple Maps guides and Google map, Wander's notes on her places.
- What people added in Wander: plans, picks, maybes and I'm ins, the phrase card, to-dos and their marks.
- Facts already worked out: each deadline's status from the clock (passed, open now, not open yet), each flight's
  status by its schedule in both clocks, where each party is now, whose a split-day line is ("whose: not stated").
- The notes the asker may see (their own and those shared with the trip) and what Scout kept for them; the papers they
  may see.
- The storm watch's line, when there is one.
- The person's own date, time and time zone, the screen they're on, and when Wander last read each source.
- Only the last 10 messages of today's conversation. What lasts is Notes (§7.10).

### 7.3 Scout never lies

Scout may honestly not know. It never states a time, place, booking or fact it can't support. It gives the Guide's
answer with its tab; the web when the Guide is silent, labelled as found online, never as the plan; plain words for
what's unknown.
- **Links** in an answer are only ones Scout saw while answering (her Guide, the rail sheet, a document, a file sent, a
  tool's result, a page it opened). Wander checks every answer; a link Scout never saw sends it back once, and one it
  keeps anyway is marked "(Wander couldn't check this link — Scout didn't open it)" (Oct 4). (Claude) Past his rail
  sheet it had described a page it never opened and given a dead link.
- **Website and app steps** come only from a page Scout opened, the rail sheet's steps, or the person's screenshot.
  Otherwise it asks for a screenshot. While someone works through a screen, it gives only the next step.
- **Who did it**: who booked, paid or set something only when a source says so. A hedge ("it should be in the email") is
  a claim and needs its source.
- **Her plan**: it never reconciles two tabs that disagree, never says which "to go by", never adds units, never treats
  a check-in time as an arrival or a line's time as a time to leave, copies her transit directions word for word, names
  a restaurant by its booking, never names a vehicle her Guide doesn't, and never assigns a split-day line with no name.
- **Flights**: only what the schedule supports ("should have landed by now… that's the schedule, not a confirmation").
  **A flight the plan holds with no time** (Batch 220c, Dec 24 2026). Backroads books two flights and the plan gives
  them a day and no time ("Flight to Danang" on Dec 26, "Flight to Siem Reap" on Dec 30). The plan's reader keeps such
  a line as travel, so Scout's list of flights skipped it: asked "When's our next flight?" on Dec 24, it named the
  Jan 1 flight. Now a line on a plan trip with a day and no time, that is a flight or a travel line whose title says
  fly or flight (never a "Land at…" line), stands in TRAVEL WINDOWS on its day, among the timed flights in day order.
  It says what the plan does hold (the first line of its note: the airline, from and to, who books it), that the plan
  holds no departure time and no flight number so none is ever stated, and that Scout never says they are in the air
  at a given moment that day. When the same people's timed "Arrive/Land in …" line that day names its destination, the
  plan's time for it is given as the time for arriving, never a departure (Dec 26: 9:30 AM, from Backroads' app). The
  live list says whether it has left yet by day alone ("hasn't left yet: it is on Sat, Dec 26; the plan gives no
  time"). Scout's rule gains one sentence: the next flight is the next one by day, with a time or without. Japan's
  trip has no such line, and its prompt is unchanged to the byte (services/guide/scoutContext.ts, TRAVEL WINDOWS;
  tests/b220c-follower-plan.test.ts).
- **Its own estimates** (a departure plus a ride) are labelled as its estimates.
- **Distances** are straight lines, never walking minutes of its own.
- **Bookings**: only the person a booking is under hears "your name".
- After someone says no, it doesn't offer again.

Exams are written from her text before building, never from Wander's output. They're rerun after any change to the
reader, Scout's context or its prompt, and every answer is read word for word. When Scout passes one, a harder one is
written. An honesty failure is a blocker.

### 7.4 Sources

Ken (Sep 30): "make sure we're not trying to surface the sources unless they're requested." Ken (Oct 2): "be sure the
source button goes to the right tab and right cells… a button to open it".

Under each answer, a quiet **Sources** link opens "Where this came from": each part from her Guide with its tab, cell
and exact words (with **Open at this spot in her sheet ↗**); Wander's own notes, labelled "not her words"; a screenshot's
**See the picture**; what Wander worked out (a deadline's status, who's at home) with the cells it came from; plans added
in Wander and who added them; Ken's rail sheet, Backroads' itinerary and her maps, each named as not her Guide; web
pages with their title, address and the words quoted; a file sent with the question ("Sent with the question — Wander
doesn't keep it"); a time Scout said that isn't in its sources ("Scout worked it out, or got it wrong. Worth checking");
and Scout's own words with no source. It names the copy of her Guide it came from.

Sources are recorded when the answer is written (Anthropic citations), never worked out afterwards. Ken: a wrong source
is worse than none. An exact quote Scout forgot to point to is found and shown as such ("Scout quoted these words
without pointing to them. They are here, word for word."). Escape closes the Sources panel, and only it.
Where a cited part meets the words before it, the answer keeps the space between them: a word or number after a word, a
number, a comma or a closing mark gets one (Dec 22 2026: "since the plan has your family", never "sincethe"); two
digits never part, and an apostrophe or hyphen stays on its word ("Hanoi's", "check-in"). Bold where they meet counts
as the word it wraps ("since **the plan**", "**Train Street** then"); a bold mark still open keeps to its word.

### 7.5 Scout's panel

- **Opening**: the Scout tab or any "Ask Scout" button opens Scout with the cursor in the box and the keyboard up, in one
  tap. It opens at half height so the page stays readable; swipe up for full height, down to make it small, ✕ to close.
- **Day marks** (Batch 239, Dec 21 2026): between messages of different days a small centred mark, "Today",
  "Yesterday" or "Tue, Dec 22", as Messages has it; before the first message too when it isn't today's
  (lib/scoutDayMarks). Yesterday's answer never reads as today's.
- **Suggested questions** under the opening words: only those that fit whole; once the panel is open none appears late
  (fewer may show as the space shrinks, never more, until it opens again). Batch 239: a third appeared after the mic
  tap, when the 52 pt kept for the iPhone keyboard's bar went with the cursor.
- **The slim bar** (Scout made small): two rows, Scout's own headline for it, then ↩ Back, an "Ask Scout…" box, the
  microphone and ✕. Ken (Oct 13): "change to dark is confusing. So please keep scout color same at all three sizes." It
  is the open panel's cream at every size.
- **Showing you things**: "Show me the day Andy and Julie arrive", "show me the deadlines": Scout opens the screen, says
  what it opened, and steps down to the slim bar. ↩ Back, a typed or spoken "back" and the phone's Back each go one
  screen. Scout never moves the screen while you're typing.
- **The box** (Oct 18; Ken: "ability to include a new line via return, etc. Just like this field with you"): on a phone,
  Return makes a new line and the arrow sends; at a Mac's keyboard, Return sends and Shift-Return makes a new line.
  The box is a plain text field and grows with the question to two fifths of the panel's height. It is sized again
  whenever the panel's height changes, so a long question fits above the keyboard. The cursor is set by Wander only
  when the keyboard's height changes and no words are selected, and the box's own scroll is kept unless the cursor is
  at the end. (Dec 17 2026; Ken, after a stopped question came back five lines tall: "I could not move my cursor
  around to edit the message." The iPhone slid the screen to show the cursor and Wander set it to the end each time.)
- **Stop** (Oct 18; Ken: "should be able to stop scout thinking as I can with you… to question or edit the question"):
  while Scout answers, the arrow is a Stop. A tap ends the answer, takes the question off the conversation and puts it
  back in the box (with anything sent with it) to change or ask again; Wander is told, so that answer is never saved and
  never turns up later. Anything a tool already did before the Stop stays done.
- **The microphone**: tap to start, tap to stop; the words wait in the box for a glance and Send (Ken's choice, Oct 1).
  No auto-send, no hold-to-talk. Send stops the mic. Before the first word, after six seconds with nothing heard: "I'm
  not hearing any words yet…". Pauses in a long recording are joined with a space, and a period where the iPhone signals
  a fresh sentence; the words themselves are never changed (Oct 14).
- **The mic keeps listening until you tap stop** (Oct 16). Ken (Oct 15): "When dictating a note or message to scout,
  wander seems to time out and iPhone sleeps while dictating." An iPhone ends a recording by itself after a pause; Wander
  now starts listening again for the same person, the words heard so far kept in front. It doesn't start again once
  they've tapped stop, while Wander is in the background, or when the phone keeps ending it at once. The same holds for
  Notes' Talk.
- **The screen stays on while words are coming** (Oct 15–16): while Wander's mic listens (Scout's mic, Notes' Talk), and
  while any box in Wander has the cursor and words are arriving, since the keyboard's own microphone is the iPhone's and
  Wander isn't told about it. It may sleep again when listening stops, when the box is left, or after 3 minutes with no
  new words.
- **Unsent words are never lost** (Oct 15). Ken: "Larisa was dictating something that started with the phrase, ask Ken
  with a major new feature, and her phone just shut off and lost the dictation, and it was all wasted time. There is
  something about scout getting dictation that needs to keep the phone from turning off". Scout's unsent words, typed or
  dictated, are kept on the phone as they come, so a screen going off, a reload or an update never loses them. They're
  back in the box the next time Scout opens. Sending clears them. Each person's are their own.
- **Under each answer**: Sources, **Copy** (the whole answer as plain words), **Read aloud** (the phone's own voice,
  Japanese in a Japanese voice, nothing sent anywhere), and any buttons the answer offers. On an iPhone the voice follows
  silent mode, which Safari can't report, so while it reads a line says: "Hear nothing? Silent mode on your iPhone
  silences this voice too." (Oct 15; the voice now starts a moment after any stop and holds each part until it's said,
  since Safari had dropped it on Ken's iPhone.) Tables are drawn as tables.
  Web addresses show as short tappable names.
- **Select**, beside Copy (Oct 17 2026): the answer alone on a full screen, in a box the iPhone selects in as it does
  everywhere, with "Copy all" and Done. Dec 9 2026 (Ken: "I still can't select and copy from scouts response."): Copy
  tries the phone's clipboard, then the older way. When the phone refuses both, the answer opens on the Select screen.
  A "Copy all" the phone refuses leaves every word chosen and says "This phone wouldn't let Wander copy. Every word is
  chosen: tap the words, then Copy." Each tap on Copy, Select and "Copy all", and each long press on an answer's words,
  sends the server's log what the phone did, in numbers and fixed words (the "scout-copy" report): never an answer's
  words. A link inside an answer stays in place when the panel is redrawn.
- **A long press on an answer's words** (Dec 10 2026, found on a simulated iPhone running Wander from the Home Screen).
  With the keyboard up an iPhone chooses nothing from a long press on words outside the typing box, and Scout opens
  with the keyboard up. So when the finger lifts from a long press, Wander puts the keyboard away and chooses the
  pressed word itself, a time or an amount whole ("6:00", "1,200"). A tap on the chosen word brings the iPhone's own
  Copy, and its two handles drag. With the keyboard down the iPhone chooses as it does everywhere. A chosen word had
  also stopped a press on the line above or below it from choosing anything: once a finger has rested a quarter second
  on other words, Wander lets the older choice go and the iPhone chooses the new word. A finger on the chosen words or
  on a handle leaves the choice alone, and so do a tap and a scroll. A press on a link or a button is left to the
  iPhone. Each word Wander chooses sends the "scout-copy" report its length, never the word.
- **Bold words show when chosen** (Dec 10 2026, Batch 167; Ken, with the two fixes above live: "The text in red does
  not select: you hold, fell the haptic (so something is registering), but the text does not select." The red text
  was a bold date). The iPhone had chosen the date and drew nothing. Seen on the simulated iPhone: once an answer's
  first words are scrolled out of view, the iPhone stops drawing a choice inside bold or italic words, and in a long
  answer they usually are. So each line of an answer is laid out as a block, and each bold or italic word sits in a
  box of its own with the punctuation that touches it. A chosen bold word then shows with its two handles; the
  handles drag across words and lines; Copy gives the words on one line with single spaces. The same holds in a list,
  a table and a paragraph. A phone number or a link inside bold stays whole and tappable. An answer looks as it did.
  A bold or italic time and its AM or PM are one box, so it never parts at a line's end and a long press chooses it
  whole (Batch 169: "1:00 / PM." at 393 pt). A plain time is as it was.
- **While it works** it says what it's doing: "Reading your picture", "Reading what you sent", "Going through the trip",
  then "Still working — a long answer takes a minute or two". The phone waits up to two and a half minutes.
- **On a bad line**: when the line drops mid-answer, Scout says "The connection dropped while I was answering — I'm still
  on it, and the answer will show up here", looks for the saved answer, and shows it once. Each question carries its own
  tag, so an answer is found for exactly that question. With no signal at all: "No signal right now…", and it looks once
  the signal returns. Try again never loses an earlier try's answer.
- **The same conversation on every device** (Oct 4). Ken: "When I change devices or change between a webpage and web app
  … I seem to lose the history". "Start fresh" asks "Clear this conversation on all your devices?"; what was said stays
  saved.
- **A buzz when an answer takes a while**: "Scout answered" on the lock screen for any answer of 8 seconds or more. Each
  phone is asked once, ever. The lock screen shows the answer's first line, unless it holds a booking code or a long
  number. On iPhone, from the Home Screen icon only (Apple's rule for web apps).
- **Ask from a link**: Wander's address with "?ask=<question>" opens Scout asking it, for a Siri Shortcut (Oct 5). The
  question leaves the address at once, so a reload never asks twice.
- **Offers and tips**, one at a time, in order: a one-time packing offer for Julie, a weather packing offer for Andy and
  Julie before they flew (each with Later and No thanks), the Tell Ken line (§13), the buzz offer. Since Batch 232q (Dec
  21 2026) a tip shows only at the welcome, nothing asked and no answer on the screen in this opening, and closing one
  never brings the next in the same opening; the paperclip and Sources tips are gone; the buzz offer waits for the
  welcome after a slow answer. Every answer rests with its first line at the top of the list.
  Since Batch 242 (Dec 23 2026) the Tell Ken line is the exception: it never shows while the conversation is empty or
  over today's questions under an older day; from the first answer on, by its own days, it stands in the conversation
  under the newest answer (covering neither the answer nor the box), and goes while an answer is on its way.
  **Scout's first open (Batch 242):** "I'm Scout, your travel companion." / "I've read the plan, and I can look things
  up online. Ask me anything about the trip." / the four suggested questions / one smaller line: "Tap the mic to talk;
  your words wait in the box until you send them. Tap the camera to show me a menu, a ticket or a sign." (without the
  mic where the phone can't listen; a computer's: "I can read a photo or a file too. Paste it in, tap the paperclip, or
  drag it here."). The same order on Japan's trip and before the plan reaches the phone, each with its own first
  sentence. The questions show only those that fit whole; the line shows only when it fits whole under them. The
  welcome keeps no space of its own above "I'm Scout".
  Since Batch 243: with the questions drawn under it, the second sentence ends at "…and I can look things up online.";
  with none drawn, it keeps "Ask me anything about the trip.". When the whole how-to line does not fit, its short form
  "Tap the camera to show me a menu or a sign." is drawn when that fits whole (a phone's only); else nothing, never a
  clipped line, and once smaller in an opening never larger. When the Tell Ken card first appears in an opening, the
  conversation goes to its end, the card whole above the box; the answer above it is one scroll up.
  Scout's evening question ("Anything worth remembering from today?") opens Notes for the day; it's never asked on a
  Japan date you're still at home, on landing night, during a booked dinner, or on a visit something else has asked.
  On a plan trip, landing night is any evening a flight of yours takes off or lands at 5:00 PM or later (Batch 165: on
  Dec 20 it led Home at 9:40 PM, half an hour after landing in Hanoi), and your first night or a day before it when no
  flight of yours is in Wander (Batch 169).
  Nor on a person's own first day when it is later than the trip's and no flight of theirs is in Wander: the trip's
  evening can be the morning they leave home (Batch 165). "Not tonight" hands the rest of the visit to the tour's offer.
- **On the iPhone**: the box sits above the keyboard and clear of the bar iOS floats over it (˄ ˅ ✓); the page under
  Scout holds still; the panel's top stays below the clock's strip. On iPad the panel sits above the bottom bar and the
  keyboard. (Claude) Any change touching the keyboard or fixed elements stays inside one component and is unverifiable
  until Ken's phone (rules/engineering.md, § iPhone).

**Batch 241 (Dec 22 2026), the panel on a phone.**
- Opening Scout never puts the cursor in its box on a phone (a touch screen), from Home's row, the bar's tab, one of
  Home's questions or "Ask that": the keyboard rises when the person taps the box. The slim bar's own "Ask Scout…" box
  still takes the cursor when tapped. On a computer the box is ready as before.
- Home's Scout row has a mic at its right end, read aloud as "Talk to Scout", where the phone can listen: one tap opens
  Scout already listening, inside the tap. The words wait in the box until Send. The welcome says it: "Tap the mic to
  talk; your words wait in the box until you send them." (Batch 242: in its quiet line under the questions)
- The day mark of the messages in view stays pinned at the top of the list while they are in view, as Messages does,
  at the list's very top edge, so no message text shows above it.
- An answer shows with its question above it. When the question, the answer and its buttons are longer than the half
  sheet holds, an answer arriving in the half sheet grows it to tall, the question's own line at the top. Once per
  answer; it never shrinks back by itself, and never grows with the keyboard up or on a computer.
- "Start fresh" is in the panel's header, whole; its question ("Clear this conversation on all your devices?") still
  comes at the conversation's end, brought into view.
- The slim strip stops repeating a money answer older than a payment added, changed, taken off or put back on the
  phone; it falls back to its neutral words. Its Back names the screen one step back: "↩ Back to Home". On a plan
  trip it is not drawn on a screen whose own Back goes to the same place (round three): every screen whose "‹ Back"
  steps back (Budget, What changed, Notes, People, Settings, How Wander works, a day and the rest), and Weather and
  the whole trip when it would go Home. Home keeps it.
- Opened on a later day than its newest exchange (round three, plan trips): the panel opens on today, a "Today" mark
  at the top of the view with the opening words and suggested questions under it. Opened the same day, as before.
- Earlier days (round four, plan trips): every day before today is one row at the top of the log, "Earlier · Tue, Dec
  22 ›" (the newest earlier day; "Earlier ›" for several). A tap opens them in place, with their day marks; each
  opening folds them again, and a new question leaves them folded. Folded, no earlier message, mark or button is in
  the log. A person with any message opens on the "Today" mark, "Ask me anything about the trip." and the questions
  (on Budget, "Who pays next?" first); the first-time paragraph is only for a person with no messages at all.
- A button in an answer, followed (round four, plan trips): Scout closes completely and the page stands alone, with no
  slim strip; the "Ask Scout" tab is the way back, to the conversation as it was. A button for the page already
  behind the sheet closes the sheet. The strip comes only from the chevron (or a swipe down).
- Two Maps buttons under an answer that search for the same words carry "Maps will search for …" once, under the
  last of them (round three, plan trips).

### 7.6 Photos and files

Ken (Oct 4): "User should just drag (Mac) or paste (iOS) anything and Scout should parse and make sense if it: picture
with text, pdf, text, etc."

- **Ways in**: the camera button (Batch 218b, below); paste into the box (a picture shows as a small copy, a document
  by its name); drag a file anywhere onto Wander on a Mac or iPad ("Drop it here — Scout will read it"); the paperclip,
  for a photo already on the phone, PDFs, Word documents, text, CSV, email and web pages (on a phone its menu offers
  the camera too). Up to 6 per question, 10 MB each. Photos are shrunk on the phone first.
- **The camera button** (Batch 218b, Dec 18 2026; Ken: "Can that be one button to take a photo and have it not go into
  my photo library?"): on a phone or iPad, while Scout's box holds no words and no file, the far-right place in the
  row is a camera ("Take a photo") where the Send arrow otherwise sits. One tap opens the phone's camera (a file box
  with `capture`, pictures only, one photo). The photo is handed to Wander alone, waits above the box as "Photo", and
  is never saved to the photo library. With a word typed or a file waiting the place is the Send arrow; while Scout
  answers it is Stop. The row never holds a fourth button, so the box keeps its width. A listening mic stops when the
  camera is tapped. No signal: the camera can't be tapped. A computer with a mouse has no camera button.
- **What Scout does**: pictures are read and translated (a menu or sign line by line, the Japanese beside the English);
  PDFs page by page; documents by their words. Sent with no question, Scout says what it is and what in it matters for
  this trip. Where a file and her Guide differ on a time, place or booking, it shows both. A file it can't open is named
  as unread, never guessed at. A menu photo can't prove what's in a dish; Scout says to confirm with the staff.
- **Nothing sent is kept** unless someone asks Scout to keep a paper (§9.6). The saved conversation keeps only file
  names.
- **Cropping a photo** (Batch 220c, Dec 24 2026). A traveler's Scout is given one line with each question: the person
  who took a trip photo opens it, taps "Crop", drags a side or a corner, and taps "Save"; the whole first picture is
  kept, and "Back to the whole photo" puts it back; only that person can crop it, and Scout can't crop one for them.
  Asked, Scout gives these steps (§3.8). Someone following from home is never given the line: they can't crop
  (services/tripPhotos.ts SCOUT_CROP_LINE, routes/chat.ts).
- **Making a collage** (Batch 247, Dec 2026). Beside the crop's line, a traveler's Scout is given the steps: Photos,
  "Select", 2 to 9 photos, "Make a collage", a layout, "Save"; it becomes their own photo, just for them; a day with four
  or more photos also shows "This day as a collage" once the day is over or after 6 PM. Scout can't make one itself and,
  asked, gives these steps (§3.8). Never in a follower's prompt (services/tripPhotos.ts SCOUT_COLLAGE_LINE).
- **Deleting photos** (Batch 248, Dec 24 2026). After the collage's line, a traveler's Scout is given the steps: for
  one, open it, "Delete", then "Delete for good"; for several, Photos, "Select", choose them, "Delete", then "Delete for
  good"; someone else's chosen photo stays; a deleted photo can't be brought back. Scout can't delete photos and, asked,
  gives these steps (§3.8). Never in a follower's prompt (services/tripPhotos.ts SCOUT_DELETE_LINE).
- **Sending or saving photos** (Batch 252, Dec 26 2026). After the delete's line, a traveler's Scout is given the steps:
  for one, open it and tap the send button at the top (the square with an arrow rising out of it), then Messages, Mail
  or "Save Image"; for several (up to 20), Photos, "Select", choose them, "Send or save"; on someone else's shared photo
  "Save to my Photos" does the same. Scout can't send or save a photo and, asked, gives these steps (§3.8.1). Never in a
  follower's prompt (services/tripPhotos.ts SCOUT_SEND_LINE).

### 7.7 Where you are, and how to get there

Ken (Oct 11): "the two closest places that attracted Larisa are X about 4 blocks from you and Y a 1.5 mile walk in the
direction of your hotel".

- **What's near me**: her pins first (her Google map and Apple Maps guides), each with how far in the words people use
  ("about 400 m — roughly 4 blocks", "1.5 miles"), which way, and "toward your hotel" when it is within 30°. Straight
  lines, never a walking time. Far from all of her places, Scout says so and names the closest.
- **Everyday needs** ("somewhere to sit down for a coffee?", "a pharmacy I can walk to?"): when her pins have nothing of
  that kind near, Scout finds the closest real ones near the phone (Google Places), said as found on Google, with a
  walking button to the closest open one (Oct 12). On a fast-moving train it says "near" is changing and offers no
  walking button.
- **Use my location**: when Scout needs to know where someone is and can't see it, its answer carries "📍 Use my
  location"; one tap asks the phone and asks the question again. Scout decides when an answer depends on where they are,
  so it works for any wording. iOS forgets a Home Screen app's location answer each time it's opened, so this is the
  usual way on a fresh open. If they say no, a short reply says so; a second no says how to change it.
- **Directions**: asked how to get somewhere, Scout names the stop and its time, quotes her own route for that leg, and
  adds a button for each way, each opening Google Maps ("Walk to … ↗", "Taxi to … ↗"; §2.4): the way they asked, else
  the way her plan names, else Walk and Train. It never writes turn-by-turn steps or travel times of its own. The destination is hers, best first
  (her linked pin, her address, a hotel's booked address, her map's pin); it never sends you to a different place of
  hers. When it can only search, the button says so: "Maps will search for … Check it's the right place before you go."
  A trip's places are for its members: asked about a trip the person is not on, or one that is no trip, it answers "That
  trip isn't one of yours." and gives nothing (Dec 1 2026).
- **The phone's position** is sent only with a question that needs it, goes to Google only for "near me" questions,
  rounded to about 100 m, and is never stored (Ken approved, Oct 12).

### 7.7a Letting everyone know

Ken (Oct 18): "Alert on next login function from anyone using anything to scout like 'let everyone know' with 'got it'
and 'remind me' as options. This is for logistics not general messaging." Anyone on the trip tells Scout ("let everyone
know…"). Scout confirms first, in Ken's words: "Got it. Here's what I'll send: “…”", says who gets it and asks; it sends
only on their yes, those exact words, short and in their voice, never a list of names ("a wall of text"). Each other
member sees it whenever Wander is next on their screen (opened, or come back to), on whatever screen opens, as a card
just above the bottom bar: "From Ken, for everyone · 10:33 AM", the words, **Got it** and **Remind me**. One at a time,
oldest first. Got it ends it for that person; Remind me brings it back on the next day (Ken: "start with the first login
the following day"). It's gone from everyone's screen after 3 days, or once its moment has passed: a message about a
moment ("the bus leaves at 8:15 tomorrow") ends then (Ken: "Expires in 3 days or the moment that the moment has
passed"). It waits while Scout's panel is up. Scout's own answers agree with what everyone has been told (asked "who are
our guides?" after a message that the spellings may be off, the names come with that). Only logistics: a feeling or a chat Scout
declines in a line, offering a shared note or a text. Asked "has everyone seen it?", Scout says who tapped Got it, who
asked to be reminded and who hasn't tapped either (Wander knows only taps). The sender, or Ken, can have Scout take one
back: hidden from everyone, never deleted. No notification is sent.
**Starting later (Dec 12 2026).** On the December trip a message can wait ("tell everyone on the 23rd…"): Scout's
tell_everyone takes `from`, on that day's own clock; nobody sees it before then, its 3 days count from then, and Scout's
confirmation says when it starts. Ken: "If you cannot start it on the 23rd, then I will change the software so you can."
A reminder for one person is a to-do with a reminder time (§ to-dos, "Setting a reminder").

### 7.8 Weather answers

Scout answers the weather from Wander's own forecast, the day page's numbers, hours and places for the person asking:
both places on a day trip or a travel day, the day's place first; "early outlook" only for days more than a week out
(Oct 14). It never gives ranges of its own ("high 40s"), never calls the day's range tonight's, and never ties one
place's rain hours to another place. On a day with a flight it also has the airport's own forecast. A town in Japan
that isn't on their plan gets Wander's forecast for it, said as not where their plan has them.

Hour by hour (Oct 17; Ken, the night before the Nikko ride: "What the temperature in Nikko where we start biking from
1pm to 6pm?"): asked about part of a day, Scout gives each hour's temperature and chance of rain from the same forecast,
at each of the day's places, with the place's height above sea level and how far Europe's and the US forecasts run from
it. A town the day passes through (where a ride, a walk or a tour goes, from Backroads' itinerary or her Guide) gets its
own reading, never a guess from the others.

Another source (Oct 17; Ken: "Find another source for hourly… I want to be sure it's the correct Nikko and accurate"):
asked for one, or to check a weather app, site or screenshot against Wander, Scout searches online and gives both:
Wander's first, then the other, named and said as found online. Differences are worked pair by pair from the numbers
given, with what may explain them; it never calls either one wrong beyond what it can see, and never refuses to look.
Unasked, Scout gives only Wander's forecast for Japan; weather outside Japan is searched online. On a trip built from
a plan, every country of the trip has Wander's forecast, and a town in any of them can be asked about (§25.1).

### 7.9 What Scout can do, and what's withdrawn

Scout's tools for Wander's own additions match the screens (§1.3 rule 11):
- **Maybes**: add_maybe, im_in, take_back_maybe, remove_from_maybes, put_back_on_maybes; notes on ideas (add, take back). *[Removed Dec 17 2026: §8.]*
- **Plans for a day**: add, list, remove.
- **Notes**: keep_in_my_notes (what you told Scout, or Scout's own answer kept "from Scout"), get_my_notes.
- **A summary of your trip** (a trip built from a plan): trip_summary, to write, change or read one (§9.10).
- **Papers**: keep_paper (share: true to share it with everyone; on a plan trip, border: the country, for Home's papers for
  immigration, §9.6.1), remove_paper, share_paper (who sees it), paper_for_border (a plan trip: one already kept, on or
  off those papers).
- **The phrase card**: add_phrase, arrange_my_phrases (on a trip with a tab for each country, any tab's line: §10).
- **Actions**: get_todos, add_todo, set_todo_done, remove_todo, set_deadline_done. Marking one of her to-dos done marks
  it in Wander, never in her list.
- **Getting around and weather**: directions, offer_location, places_near_me, get_weather, packing_tips.
- **Money**: add_expense, change_expense, remove_expense, put_back_expense, money_so_far (§9.9); on a trip of
  families the same five in its own words, and convert_money (§24.10).
- **Your photos**: keep_photo, for the day, just yours or shared (§3.8).
- **To Ken**: tell_ken (§13), add_wander_idea (§12).
- **Screens**: opening any screen Scout can describe.

**Withdrawn** (WITHDRAWN_TOOLS in backend/src/routes/chat.ts, and they stay withdrawn): deleting places, cities, days,
hotels, bookings, route legs or group choices; shifting or re-dating days; reordering or hiding cities; creating or
switching trips; adding people or changing who plans; re-sending invites; the old train-status check; April's
"learnings". Scout says plainly that plan changes happen in Larisa's Guide, and offers Tell Larisa. It never offers
"Larisa's Guide is unchanged" unless asked. It writes a message for Larisa only when asked.

**On a trip built from a plan (§22), Scout adds no flight, hotel or city, and changes no flight** (Dec 9 2026). Ken
pasted an airline's confirmation and Scout answered "Both flights are in"; they sat where no screen of that trip looks,
and the days still read the old city. Now nothing is written, and Scout is told to say so: nothing was added, the days
show it once the plan does. It can keep each person's own ticket in their papers and, on a yes, pass the booking to Ken
(tell_ken). A ticket kept on such a trip is its owner's alone unless they say to share it, and Scout says who sees it.
Japan's trip is unchanged (add_route_segment, add_accommodation, add_city, update_route_segment; `NOT_IN_THE_PLAN`).
*[The way onto the days changed Dec 25 2026, Batch 251: below. The plan's own flights, hotels and cities are still
never written.]*

**A named place on a day, told to Scout** (Batch 254, Dec 26 2026). On a plan trip lookup_place takes the trip, the day
and the time, and answers in the day form's own words (services/dayPlace scoutLookup, the finder's matches): the
place's id, name and address, its hours that day (`hoursWords`), how far it is (`howFar`: from where the phone is when the
question carries it, else that night's hotel), and with a time `closedWords` and `planNear`. Its card's photo comes by
Wander's place-photos route; Google's key never reaches a phone (it had, in the card's photo address, on every trip;
Japan's lookup now uses the route too). PLAN_BLOCK's rule: read back the name, address, hours that day and distance, with
what closedWords and planNear say, and ask; save nothing until yes; on yes add_same_day_plan with `placeId` (a plan
trip's input), the time, and their words or the place's name; never call a place open when no hours are given; a pasted
Maps link goes to lookup_place as it is, and when it didn't open (or is Instagram, TikTok or another site) say so and ask
for the name; after naming a place someone asked about, offer once to put it on a day. The line is the one the form
adds. DAY BY DAY's line for an added plan with a place ends "(the place, from Google: <name>, <address>)".
Round two (Dec 27 2026). Places that share a name: Hué has three "Cà Phê Muối", and Scout had taken Google's first, not
the one the walk picked. When more of the finder's matches than the first carry its name, or nearly (services/dayPlace
alikeNames: every word of the shorter name, coffee's common words aside, in the other), lookup_place gives `choose` and
those `matches`, each with its `street`, `howFar`, `hoursWords` and, with a time, `closedWords`, and no one place; the
cards carry no photo. PLAN_BLOCK: name each in one short line by its street, how far it is, and its hours that day when
given (closedWords in their place when given; round three, the fresh reader's R8: the three-café answer had no hours);
for a place with no hours say nothing about them and never call it open; ask which one to put on the day, add nothing
until they choose; their choice is their yes. One clear match is read back and asked as before. The time is said once: on a plan trip
add_same_day_plan's words are told to leave the time out when it is given, and the server drops a time at the words'
end that is the line's own time ("…, at 3:00 PM", "at 3 PM", "at 15:00"; services/dayPlace dropSaidTime; another time, and
words that are only a time, stay; her picks keep her words exactly).

**A booking a traveler tells Scout goes on its day for everyone** (Batch 251, Dec 25 2026). Ken (Dec 17): "I think if
a user specifically describes their plan, it should be allowed." · "Yes on a person adding own info. Telling scout is a
yes." On a plan trip a flight, a hotel or a tour someone booked, given in words, a photo, a PDF or an email's words, is
read back in one sentence with its day, times and places, and Scout asks if it is right. Nothing is saved until they
say yes. On their yes it is a plan for that day (add_same_day_plan with `booking`: flight, stay or other), on the date it
leaves or begins in that place, at the ticket's time, in words that open with whose it is ("Quinn's flight: ZIPAIR ZG
26, Tokyo Narita to San Francisco. Leaves 9:25 PM, lands 1:50 PM."), never a confirmation code, ticket number, price or
card. It shows on that day for everyone (the day page, Home, Next), "added by" them, as every plan added in Wander does,
and Scout says where it is in a few words ("On Jan 8 for everyone, as from you."), never "in the plan". It may be
someone else's booking ("Rae's family flies home Jan 1 at 3 PM"): the words open with whose it is, and the label says
who added it. When DAY BY DAY already has that booking and theirs differs (another time, number, hotel or day), the
read-back says both, the plan's line is untouched, theirs sits beside it, and Ken is sent both word for word as a Tell
Ken message (`differsFromPlan`): `<name> told Scout: "<their line>" (<day>, <time>). The plan has: "<the plan's
line>".` Scout never says which is right. A failed send never fails the save; Scout then says Ken wasn't sent the
difference. When they gave a confirmation the ticket is also kept in their papers, theirs alone, as before. Asked about
someone's flight or plans, the lines added in Wander count, with who added them. Left as they were: a plain same-day
plan is saved at once with no read-back (rule 46b); asked to change the plan's own flight, Scout still changes nothing
and offers to put theirs beside it; Wander's airport-leaving estimate and Home's flight card stay with the plan's own
flights. Both new inputs are a plan trip's only (planTrip.ts `planTools`); Japan's tools are unchanged.

### 7.10 "Remember that", then "bring it back"

Ken (Oct 13): "Can you remember all that for when I ask for options each day?" Ken (Oct 14): "1. Ask or tell 2. Scott
responds with something useful for future 4. Remember that let's use say something later like "A that thing we
discussed? Bring it back. 5. Scott brings it back by finding in notes what would have been gone."

- "Remember this" keeps Scout's answer in your Notes word for word, marked "kept from Scout". Scout sees what it kept
  with every question.
- Something you tell Scout about the trip is kept in your Notes for that day, marked "told to Scout". Only your own
  words are kept: the server checks every word is in what you said. Private unless you ask to share.
- Asked for something from before ("that thing we discussed", "bring it back", even garbled by dictation), Scout looks
  in what it kept and your notes first, brings back the best fit word for word, says when it was kept, and names the
  others in a few words. "Bring it back" means a removed maybe or phrase only when one is named.
- Scout never promises to hold something "as long as this conversation runs".

### 7.11 Saying it in Japanese

Asked to put something into Japanese for someone ("ask the waiter if…", "tell the taxi driver…"), Scout replies with
only the Japanese, so what's shown or read aloud is just the sentence for the other person (Oct 5). Ken: "if Scout is
asked to translate something, it should assume it should only give the Japanese". It uses the trip (the booking's time,
the hotel's address). Asked how to say it, it adds the pronunciation. Its phrases have an English title, romaji, and how
to say it.

### 7.12 What Scout costs

Ken (Oct 15): "I want Scout to be brilliant, and I want Scout to be cheap… keep good model and better architecture
please." Scout runs on an Anthropic Opus model. Its reading (instructions, tools, her Guide and Ken's rail sheet, about
197,000 tokens) comes first and is the same for everyone, so it's cached; what changes per question comes last. After
any question, a one-token request every 55 minutes keeps the cache for the next four hours, between 7 AM and 11 PM in
Japan. A question within those hours costs about $0.10–0.30; after a quiet stretch, about $2. Every answer logs its
tokens and cost.

Spending on tests (Ken, Sep 29): "use api when needed. Use synthetic Prisma data when checking bugs or plumbing or user
interface." Exams are named with their rough question count before a run; full runs only before a deploy.

---

**Batch 232r part two (Dec 21 2026).** The direction buttons read "Walking directions in Maps", "Driving directions in
Maps" and "Transit directions in Maps" (chat.ts DIRECTIONS_BUTTON; the phone adds "↗"). One answer holds up to three;
when they go to more than one place (more than one destination in Maps), each names its place, "Walking directions to"
the name before the first comma of what Scout said, or Google's name (each route's `place`; frontend
lib/directionLabels). Two buttons that would still read the same use the fuller words Maps is given. On a plan trip the GETTING THERE
rule calls walk and taxi when nothing names a way, and transit only when the plan or a page Scout opened names a train,
bus or metro for that leg; its words name the buttons as they read (planTrip.ts GETTING_THERE_SWAPS; Japan's prompt is
byte for byte). A line's photo place (planExtras.photoPlaces) never reaches Scout: it was chosen for a picture, not
as where the line happens; Scout is handed a line's place only when the line has one of its own. The panel opened from the mic raises no keyboard (the box is not focused);
with nothing typed the panel's mic wears Scout's dark colour, red while it listens.

## 8. Maybes (removed Dec 17 2026)

**Removed in Batch 217.** Ken (Dec 17 2026): "Remove "maybes."  It was never well designed and never useful. And the
pages are too busy and ugly and confusing." · "So kill maybes".
- **On no screen of any trip.** Home has no Maybes row and no line of Maybes news. The Maybes screen is gone; its
  address and the old Plan address open Home, so an old bookmark or a link Scout gave last week lands on a real screen.
  Search the trip (§2.5) finds no maybes. The to-dos have no "Maybes ›" and no "Tap to weigh in" rows. How Wander
  works has no Maybes part ("Your Own Notes" is that section's name), Show me around has no Maybes sentence, and Ken
  is shown no sample maybes (§22.4). Her other tabs' card ends "For her Activities tab, ask Scout."
- **Scout.** A plan trip's Scout is sent no Maybes tools and no Maybes rules. Japan's Scout keeps its prompt and tools
  word for word (the hash test); there each Maybes tool, and "show the ideas screen", changes nothing and tells Scout
  "Wander no longer has a Maybes list or "I'm in". Nothing was changed.", so Scout says that and claims no save.
- **Kept.** What people added stays in the database, on no screen. The server's Maybes addresses still answer a phone
  on an old copy of the app. Larisa's Activities ideas stay data Scout answers from (§25.5).
- The rest of this section, and every mention of Maybes or "I'm in" elsewhere in this spec, is history.

The group's shared list of "maybe we should…". Ken (Oct 2): "a shared list of maybes", light enough for "tea or ice
cream?". No polls, votes or alerts.

- **Where**: "Maybes ›" on Home (a bottom-bar tab until Oct 16, when Today took its place; called Ideas until Oct 3). It opens on the next city ahead of you that has ideas. A city has a tab only while it has something on its list and a day today or ahead (Oct 16: Osaka showed only "Taken off the list · 1"; Nagoya's days were over) — and the city you're in today always has one, so a maybe in Nikko goes on Nikko's list. Sideways rows of filters fade at their right edge while more is off to the right. A day chip on your own maybe says "added by you".
- **The chosen city's photo** sits under the city tabs (Dec 1 2026; §16), and changes with the tab.
- **Each city's list** starts with a box: "Maybe we should…". A few words, a link if there is one (kept as its link:
  "Instagram post ↗"), Send, and it's on that city's list for everyone. Saying it means you're in on it. With no signal
  it waits on the phone.
- **The group's maybes**, newest first, sit above Larisa's ideas ("Things to do · from Larisa's Guide"). Each says who and
  when ("Andy · 12 min ago · New"). A small maybe from a day before today folds into "Earlier · n ›", unless it's put on
  today or a day ahead (Oct 16: on its own day it sat folded away).
- **A plan's ideas** (Dec 1 2026). On a plan trip (§22) the ideas the plan holds for a town are on that town's list as
  maybes, each saying where it is from, as the source names it: "From Larisa's notes", and "From your notes" to her. They
  keep the plan's order, are never folded into "Earlier", never marked "New" or "Today", show no "seen by", and are not
  in Home's "something new". A person removes one as any maybe (above), and a removal or rewording stays: the plan tool
  writes each idea once and never changes or removes it. Tell the group sends it as from its source. Scout knows these
  ideas from the plan (§25.4); what it is told about the trip does not change. Its place lookups can return them, as
  they return any maybe.
- **I'm in** on any maybe or any of her ideas; tap again to take it back. "Interested:" is one line: her Activities tab's
  X marks and Wander's I'm ins together, one name a person, "you" for yourself. Your own X in her Guide already counts.
- **Seen by** lists the others who have looked at that city's list since.
- **Tags and filters**: "Today" / "Tomorrow" beside an idea on that day's plan or put on that day in Wander (a day it's
  put on decides; a small maybe on no day says "Today" only on the day it was said, and on a plan trip only when that day is a day of the trip); "In Larisa's plan for Mon, Oct 26 ›" on
  ideas her days already have (matched by her words, a long word one letter off still matching). Under "Show:", one
  sideways row: Next 2 days, and themes (Food & drink · Temples & history · Art & craft · Shopping · Nature · Other), one
  at a time. A theme is only ever a filter, never stated as a fact. Who: Everyone · What you're in on · a person's.
- **On each item**: Say something (a note for everyone or just for you), Add to a day, Maps (her places only), its link,
  Ask Scout, and **Tell the group** (the phone's share sheet: the writer's name, the words, the link and the city; hers
  go out as "From Larisa's Guide: …"). Ken (Oct 3): "any item, with the original source".
- **Remove.** Ken (Oct 3): "I should be able to remove items on any list, e.g., Maybes… I know we're going to TeamLab in
  Kyoto, so I can remove it as a maybe for Tokyo." Then: "remove is NOT for everyone. It is for the person who added it
  and me." Anyone can remove their own maybe; Larisa can remove her Guide's ideas; Ken can remove anything. Nobody else
  sees the button (a quiet ×). The × takes it off at once (Oct 16: it used to ask first, and the question sat at the foot
  of a long card behind the tab bar, so "nothing happens"). Removing hides the item for everyone and never deletes: notes
  and I'm ins stay; a day it was put on leaves that day's page (and Scout's view of the day) while it's off. Where the
  card was: "… is off Tokyo's list and off Sat, Oct 17 for everyone. Larisa's Guide keeps it. Put it back" (the day and
  the Guide only when they apply); Put it back returns it to the list and to its day. At the bottom: "Taken off the list
  · n ›", with who took each off and Put it back for the same people. A new copy of her Guide keeps it off.
- **Done or out of date isn't shown** (Ken, Oct 14: "if it is done or out of date, you don't show it"): a maybe or one of
  her ideas whose every day (on her plan, or put on in Wander) has passed leaves the list (Oct 16).
- **Something new**: one quiet line on Home.
- **An empty list** says so ("No maybes for Hanoi yet.") only when it is empty. On a plan trip a real maybe, from today
  or earlier, means the list isn't empty.
- **Scout**: "maybe we should…", "I'm in", "Julie's in too", "never mind the ice cream", remove and put back, by the same
  rules (§7.9).

---

## 9. Notes, Papers, the Story and Money

Ken (Oct 1) called notes and summaries "a major topic for me". Ken (Oct 8): "I like notes function. It will become source
info for an ai assisted summary later. I'm sure I want it integrated with the activities from Larisa's spreadsheet."
Trip notes are kept word for word, the original always kept. Summaries made from them: §9.10.

### 9.1 Writing a note

- **Where**: the Notes tab; "+ Add a note for this day" on every day page; "✎ Add a note" at the top of Today; Scout's
  evening question; telling Scout. Photos are added in the same places a note is written (§3.8, Batch 209).
- **Scout asks each night** (Oct 17; Ken: "It's not even reaching me!", then "Ask for notification permission when anyone
  opens next… ask if you can ask each night. Options: yes, no, ask me again tomorrow"). On the next opening during the
  trip, a phone that hasn't decided sees on Home: "Can I ask you each night what's worth remembering from the day?" —
  Yes (the iPhone's own box), No (final), Ask me again tomorrow. With a yes, at 9 PM (10 PM when the plan runs past 7:30)
  a notification, "Anything worth remembering from today?", opens Notes for that day — once a night, not on the trip's
  last day, a day you fly, your own first day when it is later than the trip's (Batch 165: 9 PM in Hanoi is 6 AM in
  California) or a day lived away from its town (December's first, at home), not when you've written about
  the evening already. The hours are on the clock of the day being lived (Dec 1 2026): on December's Japan days that is
  Japan's 9 PM, where it had been Vietnam's, the trip's clock. On a plan trip neither the notification
  nor the question reaches a day outside a person's own days or their own last evening (§22.3). Home's evening question
  asks the same in the app; a note written earlier in the day no longer puts it away. Home shows one of the two in a
  visit: the evening question first, the offer on another visit (Nov 30 2026). The offer shows only on a person's own
  days, read on the clock of the day being lived. The offer sits on Home below the Today card
  and the Maybes line, above the budget line (Nov 29: above the card it filled the top half of Home).
- **Opened from a day** ("+ Add a note for this day"), Notes has a "‹ Back" to that day at the left of its title. On a
  plan trip the place under a saved note keeps that day's city while the note's day is that day.
- **Write or talk**. Every word is kept exactly and read back with its count ("Saved — 142 words, every one kept";
  "spoken" for a spoken note). Talk keeps listening through the iPhone's pauses until you tap stop, and the screen stays
  on while it listens or while you're writing (§7.5).
- **Just me or the trip**: each new note starts as "Just me"; sharing is per note.
- **The day and place in one line** (Oct 17, fresh notes audit: two dropdowns above the box read as a form): "For Sat,
  Oct 17, today · Tokyo · change"; "change" brings the Day and Place choices.
- **Place**: a place on the trip, "Backroads", or "Japan overall", on the phone's own list. A new note starts at where
  you are once you've landed; before that, "Japan overall".
- **Typing while the microphone listens** stops the listening. **No signal**: the note is kept on the phone, waiting,
  and the waiting card goes as soon as Wander has it.
- **Scout** keeps a note when told something, finds notes by what they're about, and changes one of the asker's own
  notes (its words, or who sees it) when asked; it never says someone "hasn't written" something — it sees only what
  they've shared. Taking a note out is on the Notes tab.
- Today's page has "✎ Add a note" near its top, beside "+ Add photos" (Batch 209; it read "✎ A note about today"), and
  "+ Add a note for this day" with the day's notes and photos near its foot.
- **Day**: any trip day, or "No particular day" (Oct 13). Ken: "there also should be a button on each day page that says,
  add a note for this day". About follows the day's town unless chosen. Before 4 AM the night belongs to the evening, so
  notes about tonight's dinner written after midnight stay with tonight. A date Wander set itself moves on with the
  trip's clock; one picked by hand doesn't. After a save, the next note is today and where you are.
- **A half-written note** survives closing Wander. A fast double tap saves once. Arriving from a day's "✎ Add a note"
  or "+ Add a note for this day", or the evening question's "Write a note", with a half-written note kept, the cursor
  waits at the end of its words, once, on that arrival (Batch 227, Dec 19 2026: on an iPhone it waited at the start,
  so the next word went in front).

### 9.2 Reading notes

Under the search box: **Everyone's · Mine · Shared · Scout** (Scout: only what Scout kept at your asking; Ken, Oct 13:
"Memory notes works. Add scout to this view") and **Newest first · Trip order**. Trip order reads the trip as it
happened: Japan overall first, then each place in the order the trip reaches it, Backroads in its week. Each note says
who wrote it, where, the day (one tap to that day) and when; one written on another date says "written Fri, Oct 16,
5:52 PM". Long notes fold. Search marks the words found; when nothing matches, "Ask Scout — it finds a note by what it's
about ›".

### 9.3 Changing, sending, exporting

**Add to it** and **Edit** come first on each of your notes (Oct 18; Ken: "adjust notes so I can change after saving… a
general note like the latest sake brewery note allowing me to add details during the visit… Edit is base requirement").
Add to it puts your words under the note with the time ("3:05 PM — the brewer is the 14th generation"), the day too when
it's another day, so a note grows through a visit; Scout does the same when asked to add to a note. **Edit** opens the
whole note with the cursor at its end. On an iPhone a note longer than its box (more than 14 rows) opened with no
cursor in sight; now the cursor goes to the end once, as the box opens, and the box scrolls so it shows. A later tap
in the words leaves the cursor where the person tapped (Batch 227, Dec 19 2026). Either keeps the words as first saved one tap away, and Edit can move it to
another day or place (Day and Place in its editor; Scout, asked, does the same). **Send a
copy** goes to anyone (family at home). **Export mine** is a text file of every word as saved, in trip order, one
section a day (Batch 261; Ken, Oct 13 2026, the journal export's parts 1 and 4): each day headed as a summary heads it
("Wed, Dec 16 · Hanoi", a travel day "Sun, Dec 20 · Ho Chi Minh City to Hanoi"), with "Planned:" and the plan's lines
for that person under it when the plan has any, then the day's notes by the clock. Each note's line gives its written
time on the day's clock, its place when the heading doesn't already say it ("8:40 AM · Backroads"; a note with no day
and no place is about "The whole trip", or "Japan overall" on her Guide's trip), "shared with the trip" when it is,
and how it came ("spoken", "told to Scout", "Scout's evening question", "kept from Scout"). The words as first saved
and a tidied copy follow where they differ. A note that opens "This is from yesterday" is the day before's, its time
"the next day, 7:26 AM", as in a summary. The file opens "Ken's notes · {the trip}" and "12 notes, every word as saved,
day by day". With notes kept from Scout it asks **Just my words** or **With Scout's notes too** (Ken: notes are source
material for a journal, "so exporting should allow with or without Scout's notes"). Not built, and kept in the backlog:
a checklist of papers to put in, and others' shared notes (no one else has written a note, and papers have gone unused,
Ken, Dec 19). **What the notes are for** (Ken, Dec 3 2026: "I don't want a lot of new words on the notes page, but the
promise of the notes page should be more obvious at the top… it needs to be supported and true") was a line above the
writing box, "After the trip, export your notes, and an AI can write the story of your trip from them." Since Batch 259
the summary's row stands in its place (9.10), which is that promise kept; the line itself is gone.

### 9.4 Tidy my dictation

Settings → Notes → **Tidy my dictation**, off by default. It tidies spoken notes only: filler, misheard words,
punctuation. It never adds feeling: no exclamation marks, emphasis or emoji the writer didn't give (Ken: an "!" he never
said "could leak into an eventual trip story"). A tidy that changes more than a few words is thrown away, the original
kept ("Left exactly as you said it."). A tidied note has "Tidied — show exactly what was said". Words changed by hand
are never tidied.

### 9.5 Privacy and the trip-stories question

Someone else sees only a shared note's words as they read now, never the first-saved words or the dictation before
tidying, on screen, in search or in Scout. Notes copies and drafts are kept per person on a shared phone; signing out,
or in as someone else, clears the phone's saved copies. Asked once, after a first note, on a later visit (never under the first note saved in a visit that began with no note):
may others' trip stories use what you say about places (never anything personal)? The choice lives in Settings too.

### 9.6 Papers

A receipt, a bill, a ticket or a booking can be kept in Wander instead of carried (Oct 12).
- **Whose a paper for immigration is** (Batch 201, Dec 14 2026): in every list of papers (a day's Papers, Notes,
  Documents) a paper kept for a border says, under its name, the traveler printed on it, or "It covers 2 travelers:
  … and …." when it names more. Two e-visas kept the same day used to read alike. Only the names travel with those
  lists; its numbers and its printed words still go to the border's own screen alone (§9.6.1).
- **Keeping one**: "Keep a paper" in Notes (take a photo, choose one, or a PDF), or send it to Scout and say "keep this".
  Wander reads it and files it under the trip day it belongs to ("Saved “… bill” under Oct 9 · Karatsu"; a stay sits on its
  last night), with a one-line description and the total as printed, and the words printed on it (Oct 25). Never a card,
  confirmation or passport number, a guest's name or a room number in any of it. Nothing on it says a day (a welcome
  sheet, a menu, a temple ticket): it goes under the day it was kept (Oct 25). Two photos are filed as the papers they
  are; one photo of tickets for two days is kept under each day.
- **Fitting the photo** (Ken, Oct 26: "keep a paper was supposed to have crop… ideally would have full editing tools to
  change parallax and contrast"; his yes to corners + Crisper): a photo chosen in Notes first opens "Fit it before
  keeping", full screen. It opens as a **simple crop** (Batch 218; Ken, Dec 17 2026: "Can you add simple crops function
  to all photos to pull in from sides and corners instead of just each corner individually."): a straight box on the
  photo's own edges, a circle at each corner and a white bar at the middle of each side, under the words "Drag a side to crop. Drag a corner to fit a page shot at an angle." (a trip photo: "Drag a side or a
  corner to crop."). A finger is taken by where it lands (Batch 232p; Ken, Dec 20 2026: "note the corners no longer
  work. Please make both work"; a fingertip 30 or 50 points from a corner along its edge took the side): within 60 points of a corner, and never more than a third of the way along its side, it takes the corner (Batch 258;
  until then, anywhere nearer the corner than the side's middle); elsewhere along a side, within about 34 points of it,
  the side; deeper inside the box, or farther out, nothing (lib/cropBox pickHandle). Under a
  real finger (Batch 257; Ken, Dec 29 2026: "A detail: corners don't work on the paper photo", after made-up fingers
  had passed): the reach was 26 and 40 until then, and a corner's is never more than 0.45 of the box's shorter side;
  the photo sits 28 points or more from the screen's left and right, clear of where an iPhone keeps a finger for its
  own swipe back; the photo's area refuses the phone's own gestures; and each finger sends one "crop" phone report
  (what it took, how it ended, its distances; numbers and short words only, at most 12 an opening). **A paper's box has eight points, and
  each does one thing** (Batch 258; Ken, Dec 29 2026: "My expectation is that there are eight active points in the crop
  box. The active points in the middle of each side move the entire side. The active points in the corner move only
  that corner in exactly the way you originally implemented it… The idea is the points in the middle of a side are quick
  and allow the elimination of the content outside the box, but for something that is off-centre or askew, the corners
  allow that to be fixed."): a side moves in and out only, square to itself, as far as the finger moves, and stops 88
  points short of the side across from it; an end of it that meets the photo's edge stays on that edge while the side
  goes on, until its other end is there too; a corner moves by itself and the other three stay. A trip
  photo's box stays straight: there a corner brings its two sides (§ Cropping one's own photo). What the box leaves out is dimmed. A magnifier shows beside the
  finger during a drag. Save cuts a box that is still straight out of the photo; once a corner has moved,
  Save crops the page and straightens it (the page keeps its true shape, worked out from where the corners fall; corners
  dragged crossed still give the upright page). There is one box: "Shot at an angle? Straighten it" and "Back to a simple
  crop" are gone (Batch 258). Also: **Crisper** (white paper, darker
  print, measured on the page itself), **Turn ↻** (a quarter turn; the box turns with the photo), **Keep the photo as
  it is**, **Save**, **Cancel**. Save untouched trims nothing. A box still straight keeps the photo's own pixels. A PDF is
  kept as it is. This is Wander's one photo editor: border papers, a paper kept in Notes and a kept paper's Edit all
  open it. Photos on a day, in a note and on a receipt have no editor yet. A kept photo's viewer has **Edit** (the keeper's): the same, with **Save**, and
  **Back to the original** once edited — the photo as first kept is always kept (trip_papers.original). After an edit
  Wander reads its words again for Scout. Done on the phone; nothing is sent until Save. (The first Save said
  "Keep it" until Nov 24 2026. Ken: "People seem to find the phrase 'keep it' weird, so just change it to save".) After
  Save: "Saved “<title>” under <day> · <town>.", or "Saved. Scout couldn't read it, so it's under <day>."; when someone
  else saved one like it that day, "<name> saved one like it on that day. Remove one if it's the same paper." With no
  signal: "No signal right now. Save it again when there's signal. The paper stays on your phone meanwhile."
- **Opening one** (Oct 25; it had opened the bare photo in its own window, a dead end in the Home Screen app): full
  screen inside Wander, from its row in Notes, from that day's page, from "See it or share it" right after keeping it, and
  from the card below. Pinch (toward the fingers) or double-tap to zoom, drag to look around, double-tap for the whole
  page; Done or Back closes it. Under the picture: what Wander read (two lines; tap for all), **Who sees it**, and
  **Save or send** (the phone's share sheet: Save Image, Files, Messages, Print).
- **On the phone, with nothing to set up** (Batch 263, Dec 31 2026; Ken: "I thought there was an easy way I could put
  something in Wander that was available to me offline"): every paper a person may see, their own and any shared with
  them, is kept on their phone whenever Wander is open with signal (lib/keptPapers.ts, run by lib/phoneKeeper.ts): its
  file, each page of a PDF as a picture (12 at most), and its small copy, in the phone's database under keys of its own
  (`<person>/<trip>/kept/<id>/<part>`, its list `<person>/<trip>/kept-index`, which holds each paper as Wander listed
  it). Papers of today and the days ahead are kept first, then the newest; one unchanged since it was kept is skipped;
  one edited is kept again; one removed, kept back or turned into a paper for a border leaves the phone at the next
  signal. Papers for a border keep their own copy as before (§9.6.1), untouched. The keeper's list is its own read
  (`/papers/trip/<id>?phone=1`), never a saved answer (sw.ts). A paper opens from the phone's copy whenever the phone
  holds that version, with signal or without, at once; a PDF shows its pages one under another, a tap on one to zoom
  (as a paper for immigration does); Save or send hands over the phone's own file. With no signal and no copy:
  "This paper isn't on this phone yet. It opens once there's signal.", and no Save or send or Edit. With no signal the
  lists (Notes and a day's page) are drawn from the phone, a day's page with that day's papers; on a slow network the
  phone's list shows after 3 seconds until Wander answers. The small picture in a row is the phone's whenever it has
  one. Notes' Papers line adds one sentence from what the phone holds: "They're all on this phone, so they open with no
  signal.", "{n} of {m} are on this phone so far. The rest copy while Wander is open.", or for one paper "It's on this
  phone, so it opens with no signal." (nothing when it holds none). After "Saved “…” under …", once the phone has the
  copy, and only then: "It's on this phone now, so it opens with no signal." Each person's copy is theirs alone: another
  person signed in on the same phone never sees or reads it.
- **Who sees it** (Ken, Oct 25: "change the distribution between self and group"): its keeper chooses, on that screen
  or by asking Scout (share_paper): **Just me**; **Larisa and me** / **Ken and me** (how Ken's and Larisa's are kept,
  Ken, Oct 12); **Everyone**. Andy and Julie choose Just me or Everyone; theirs start as Just me. Others see a line:
  "Ken shared it with everyone". The list says who sees one when it isn't how theirs usually are.
- **Shared with everyone** (Ken, Oct 25: "alert each person on next login that the doc is available with a small picture
  that can expand"): each other person gets a card at their next opening, in the message card (§2.4): "From Ken, for
  everyone", "Shared a paper", its title and a small picture; tap it for full size; Got it / Remind me. Shared again
  within 3 days: the same card comes back, never to whoever already tapped Got it (Ken is told only who it reaches).
  Kept back to Just me, or removed: the card is taken back, the paper leaves their Notes, and a card still on a screen
  opens to "This paper isn't shared with you any more." (each picture link is for one person, checked when opened).
  trip_papers.share, trip_alerts.paper_id.
- **Where**: Notes ("3 kept ↓" under the writing box, the list after the notes) and the end of that day's page.
- **Remove**: the person who kept it; nothing is deleted.
- **Scout** knows the papers the asker may see, including any shared with everyone ("what did the ryokan cost?",
  "what's the Wi-Fi password?" — from the words printed on it, said as the sharer's: "on the sheet Ken shared"): it asks
  which when more than one place fits, says what a total was for, and never makes up a price per night the paper doesn't
  show. keep_paper share: true keeps and shares at once.
- **A send that breaks partway** is sent again by itself, up to three tries; a send cut off keeps nothing, so it can't
  make two.

#### 9.6.1 Papers for immigration (Batch 189, Dec 12 2026)
Ken: "can we somehow link to the immigration documents in a way that can actually be used at immigration?"; on his yes:
"think through the actual experience and use case of the person arriving and the timing of needing certain documents…
including showing the QR code in case they scan that at immigration".
- **Which borders**: a person's own flights, by each one's "Lands at …" words; a landing in another country than the last
  is a border, a change of planes (another of their flights leaving that airport within 12 hours) is none, home is none.
  Where Wander holds no flight (Backroads' evening flight to Siem Reap), the first day the trip's days are in another
  country. December: Hanoi Noi Bai Tue Dec 15, Cambodia Wed Dec 30, Tokyo Haneda Sat Jan 2. lib/borders.ts.
  **Only inside the person's own days** (Batch 212, Dec 17 2026): for someone on part of the trip, a border found
  from the days comes from their own days alone (the days Home, Today and Weather already use, §22). Someone who joins
  in Hanoi and goes home from Siem Reap has Vietnam on their own first day and Cambodia on Dec 30, and never Japan.
  Before, with no flight of theirs in Wander, their Vietnam border fell on the trip's first day, already past, and
  Japan's on a day after they had left: Home offered "what you'll show at immigration in Cambodia and Japan". A border
  from their own flight is unchanged.
- **When**: from three days before, a line in Home's card ("Papers for immigration in Vietnam · You land at Hanoi Noi Bai
  (HAN) on Tue, Dec 15. Keep here what you'll show at immigration, like a visa or an arrival QR code, and it opens with no
  signal." and **Add a photo or PDF**, Batch 197; it read "Keep a paper for Vietnam"); before the trip, in the "trip starts" card. From two hours before the landing
  to three hours after (no time known: noon that day to 3 AM the next, on that country's clock), the papers lead Home's
  card in a dark-edged box, each with **Show it** and, when Wander found a code on it, **QR code**. The landing day's page
  shows the same until three hours after.
- **A flight held as its landing alone** (Batch 215c, Dec 19 2026). Her sheet gives some people a landing time and no
  take-off, so the plan holds that flight as one landing row. Those people had no papers card. Their border now comes
  from that row: its date, time and clock, the airport in its title, "From …" in its detail. They get the same card, on
  the same days, in the same words as everyone else. A person with both rows for one flight crosses once, and nobody
  with a take-off row sees any change (lib/borders.ts bordersFor; tests/landing-only-border-phone.test.ts).
- **The list** (tap the line, or "Add or change them"): full screen, each paper with Show it, QR code and "Take off
  the list" (the keeper's; it stays in Notes), "Only you see these. This phone keeps its own copy, so
  they open with no signal." A photo where Wander found no code says so under it: "No QR code found on this photo. If
  the paper has one, a screenshot of it from the website shows it sharper." (Batch 193)
- **Adding a paper** (Batch 197): the first thing on the list, under the landing line and above every row: a dark
  **Add a photo or PDF** ("Add another photo or PDF" once the list holds one) and **Paste a picture**. What it says
  after ("Saved …", or why not) shows there, under the buttons. It was the last thing on the list, beige, under the
  rows: with six papers nobody saw it. With no signal: "No signal now: a paper can be added once there's signal."
- **Whose visa** (Batch 197): a visa's row says the name printed on it, under its title, so two visas on one list
  (a keeper's and a partner's) are told apart.
- **Nothing covers them**: while the papers lead Home, the day's WanderMint waits (Batch 193).
- **QR code**: the paper's own code, found on it (lib/qrFind.ts: the three corner squares; it never reads the code) and
  cut out with its light margin, shown alone on white, the screen kept awake, "If the scanner can't read it, turn the
  screen's brightness up." A PDF's first page is drawn by the iPhone itself to find it.
- **No signal**: each time Wander opens with signal, the phone keeps its own copy of the person's papers for the border
  (the file, a PDF's first page as a picture, the cut-out code, a small copy) in its database, per person and trip; a
  paper removed, kept back or taken off leaves the phone too (lib/borderCopy.ts). The list of them is never a saved
  answer (sw.ts).
- **Who sees one**: kept for a border, it is the keeper's alone (Just me), whoever they share papers with; the keeper can
  still change it in Notes. Wander keeps none of its printed words, and Scout reads only what it is ("for immigration in
  Vietnam"). trip_papers.border.
- **The passport beside them** (Batch 195, Dec 13 2026; Ken: "the Visa, pre-immigration documents, and passport and any
  other appropriate document… should all be easy to get to from each other"): the person's own passport and visas from
  the vault are rows in the list and in the box that leads at the landing: "Your passport", "Face ID opens it. It needs
  signal." (no signal: "Face ID opens it once there's signal."), **Show it** opens it above the list behind Face ID or the
  vault's PIN, and Done or Back closes only it. Home's line opens the list once the person holds a passport, even before
  a paper is kept ("Your passport is on the list too, behind Face ID."). The note under the list promises no signal only
  for the papers kept. Only each paper's kind and label are kept on the phone; the details never are. The other way:
  under a passport or visa opened from Scout's "Show my passport", and in Profile's documents, "Papers for immigration in
  <country> ›" while a border is near (the line's three days to three hours after the landing) opens the list above it.
  With no signal, the vault says "No signal right now. Face ID can open this once there's signal."
- **At the desk** (Batch 196, Dec 13 2026; Ken: "Please actually think about the use case about the arrival at a desk in
  front of a person who's going to ask certain questions… make sure that all of the information is available at a tap";
  "there's no button that shows me the full text of the pre-arrival document… the visa numbers isolated for copy and
  paste"; "I need the entire letter"). Each paper's row leads with what the desk needs: **Full page** (every page of a
  PDF, up to 12, drawn by the phone and kept on it, each one zoomable; Back from a zoomed page returns to the pages, and
  again to the list), **QR code** when one was found on any page, and **Numbers and words**: each fact an officer checks
  or a form asks for (name, passport number, visa or declaration number, validity, port of entry, address, flight), as
  printed, each with Copy, then every word on it. Scout reads those when the paper is kept (services/papers.ts
  readForDesk; a character it can't make out for certain is left out), keeps them on the paper (trip_papers.desk), and
  sends them only with the border's list to whoever may see the paper; Scout's chat never reads them. A photo fitted
  later is read again. Everything else sits behind **More**: Read its numbers (again), Put it in <partner>'s Wander too
  / Keep it to yourself (never offered for a visa or a passport page), Fit or turn it, Take off the list.
  With no paper kept, the box on Home and the day's page still has **If the officer asks ›** (Batch 203).
  **If the officer asks** answers from the plan, each line only when the plan says it: where you're staying (the
  hotel's name on its own line, its address under it and its phone; "Copy address" copies the address alone, Batch
  232m-8; with no address, the name, with Copy), the flight you came on, when you leave and how many nights
  (lib/borders.ts deskAnswers; "From the plan in Wander."). A flight another airline flies leads with that airline's
  number when the plan gives it, the one on the boarding pass and the arrival declaration: "KE 447 from Seoul Incheon
  (ICN)", under it "Korean Air, booked as DL 7807", and Copy takes "KE 447". When the plan names the airline with no
  number the booked number stays, with "Operated by Korean Air" under it (§18.4; Batch 199, Dec 14 2026: Ken's
  declaration named Korean Air's number and this card said only DL 7807).
- **One letter for two** (Ken: "a single pre-arrival document covers Larisa and me"): kept once; "Put it in <partner>'s
  Wander too" shows it, its pages and its numbers in the partner's list ("Also in <partner>'s Wander."). A paper kept
  for a border stays the keeper's alone until they say so.
- **The passport's main page and a visa, from a picture** (Ken: "I'd add at least issue date, issue location, and
  ideally, a picture of the main page"; "The Visa… should be that I take a picture and it parses the all required
  information"). Profile's Passport: "Add a picture of its main page"; it shows with the papers for immigration at
  every border, opens without the PIN and with no signal, and only its keeper sees it. Profile's Visa: "Add a visa from
  a picture" (a photo, a screenshot or the PDF); Scout reads which of the person's borders it is for, and it joins that
  country's list. "Type the details instead" is the second way. A passport typed in the vault also holds date and place
  of birth, issue date and "Issued by (authority or place)"; each detail there has Copy.
- **Paste** (Ken: "there needs to be a paste option for all documents"): "Paste a picture" beside every add (the border
  list, Profile's passport and visa) and "Paste" beside Notes' "Keep a paper" keep a picture the person has copied.
- **How one is marked**: kept from the line or the list; or Wander's reading of any paper kept from Notes takes a visa,
  an entry permit, an arrival card, a pre-arrival or customs declaration, or its QR code, for its country; or Scout's
  keep_paper with border (a plan trip only; Japan's tools are unchanged). POST /api/papers/:id/border sets or clears it.
- **The walk-through** (Batch 200, Dec 14 2026; Ken: "a button on [a traveler]'s page saying: 'If you want a BACKUP copy of your
  travel documents in Wander taken with your phone camera, I can walk you through that.' And then brief clear step by
  step wizard like process allowing photos, extraction of data, ability to skip items"). A guided way through the keeps
  above; it keeps nothing new. Home shows a box to anyone with a border still ahead and no paper kept: "A backup of your
  travel papers", the person's own countries, **Walk me through it** and **Not now**. When a border's own box is already
  asking for papers (three days before a landing) it is one line under that box, "Walk me through all my travel papers".
  Not now takes it off Home and says "The walk-through stays in Profile, under Your Documents."; Profile's Your Documents has "Walk me
  through my travel papers ›" for anyone with a border ahead, papers kept or not. It opens full screen, one step at a
  time: what it is, with each country's landing day; the passport's photo page; one step for each border ahead, in
  order; "See them with no signal", every kept paper with Full page and a line naming what is still to add. A border's
  step says what such papers are ("a visa or e-visa, and an arrival form or QR code if you filled one in") and never
  names a paper the person must have: Wander can't know what a passport needs in a country. The bottom button reads
  "Skip for now" until something is kept on that step, then "Next". "Later" closes it, and it opens again on the same
  step. The phone remembers the step and which pictures were added as the passport, so a passport's picture is listed
  on its own step and never under a country, before Scout has read it too. With no signal each step says a paper can be
  added once there's signal, and the last step opens each kept paper from the phone's copy. BorderPapers.tsx
  `PapersGuide`, `PapersGuideOffer`, `PapersGuideLink`.

### 9.7 With no signal

A note is kept on the phone, listed as waiting, and sent once the signal returns, under the writer's own sign-in. While
Notes is open, waiting notes try again every 20 seconds and whenever Wander comes back to the front. A waiting note has
**Change it**; if its first words already reached Wander, the change arrives as an edit with the first words kept as the
original.

The person's notes are on the phone before Notes is ever opened (Batch 263): whenever Wander is open with signal, the
keeper reads them as Notes does and keeps the phone's copy (lib/phoneKeeper.ts; the copy is per person and trip,
lib/tripNotes keepCopy). A note Scout kept in chat ("keep the door code 4471 for when I have no signal") is in Notes on
the plane. Papers: §9.6, "On the phone". What the phone has as a whole: §15.1.

### 9.8 The story of the trip

The days lived, city by city, each city under its photo (Oct 15). Each day has Scout's summary of Larisa's plan, her
stops with their photos (or her plan's lines in her words, or her Itinerary's lines with their times), the travelers'
own words from Notes exactly, and **Play the day** / **Open the day**. It is headed "The story so far" during the trip
and "The story of the trip" after it. No AI writing. On a trip built from a plan (§22), which has no lines of her
plan, a day shows each of its places once in the day's order, named in the plan's own words, with the photo its day's
screen shows (Dec 3 2026). Only places Wander has already looked at appear; the story looks nothing up. A city photo's
caption has a row of its own under the city's name and days, as on the city band (Batch 232r).

Photos: shared photos lead their day (§3.8), whole over a soft blur of themselves so a tall photo keeps its shape; your
own private ones show to you, marked "just you". Its full-screen viewer follows the live photos, so Delete and "Keep it
just for me" show at once. A tap on a city's photo opens it full screen (§16), and a tap on a stop's picture opens
that day's photos at that stop (Dec 3 2026). A note that is one long link wraps inside the page.

Whose notes: your own; someone else's only when shared with the trip and their writer said yes to trip stories (the
note's own choice, else their setting; a question not yet answered counts as no). Never Scout's answers kept in Notes.

Where: Home after the trip ("The story of the trip ›"), and Next after the trip. (It replaces a March page that counted
"experiences" this trip never had.)

### 9.9 Who pays next

Larisa's idea, through Ken (Oct 15): "one should be able to say to scout it any time that the unit that is Ken and
Larisa has paid a certain amount of money for something… at the end of the trip… the difference [is] the amount that
one owes to the other… there should always be a simple button that is something like who pays next and it just points
to the couple that currently has the smaller total." Ken's answers (Oct 15): shared half and half; "In yen (or dollars
and you should convert)"; all four see it; "It didn't need to be exact!"

- **Keeping a payment**: any of the four tells Scout what a couple paid and for what ("we paid … for dinner", "Larisa got
  the taxi"), or uses **+ Add entry** on the budget page. Scout answers "who pays next?" and takes a payment away when
  asked.
- **The couples** are her Guide's: Ken & Larisa, and Julie & Andy.
- **The sums**: a payment is shared half and half unless it's for one couple alone (Oct 16 — Ken: "Julie pays 5000 yen
  for jacket to help Larisa but that jacket is not split, it is just Larisa's… Split should probably be an option
  generally also with split as default and either as full owner of item"). Shared: the other couple owes half. For the
  other couple alone: they owe it all. For the payer's own couple alone: nothing is owed. Who pays next is the couple
  that owes; "To be even now" says how much.
- **Shared is the clear default** (Oct 23 — Ken: "Folks are sometimes misaligning whether in expense is shared by both
  parties. Make a shared expense as a clear default. And then in the summary, make it clear and highlight anything that
  doesn't shared because it's probably an error. Ask if the intent is unclear." · "Make the payer color equal the color
  in the home page. And shared a blue color"): in the add pop-up, who paid is in the couple's Home color (KL purple, AJ
  orange); "✓ Shared, half each" is blue and already chosen; "Not shared? Only <the other couple>'s" is one deliberate
  tap away and says what it means ("Not shared: Ken & Larisa will owe Julie & Andy ¥3,000, all of it."; Save reads
  "Save — not shared"; it said "Keep it" until Nov 24 2026, when Ken wrote: "People seem to find the phrase 'keep it'
  weird, so just change it to save"). A couple paying for themselves alone is never kept (it's refused with a question); one kept
  before shows flagged. Every row says "Shared, half each" in blue, or "Not shared: … Is that right?" in red-brown on a
  tinted row; at the top, under "To be even now", a red-brown box lists each payment that isn't shared, each opening it,
  each with **That's right** (Oct 24; Ken: "they're all correct… make sure there's a way to remove them"): checked by
  anyone, it leaves the box and its row reads "Not shared: … · checked by Ken", untinted; changing who paid, the amount
  or who it's for puts it back.
  Scout keeps payments shared unless the words plainly say they're the other couple's, asks when it could be either, and
  names anything not shared when asked how things stand.
- **The page's order** (Oct 16 — Ken: who pays next "top importance"; the total "not at top. A reminder of spending
  money which is not what to emphasize. Bottom of page"; the "alone" line "a result. Not a top line topic"): at the top,
  "Who pays next", the couple in large type, then "To be even now…". At the foot, under every entry and above Log, small:
  "¥198,090 shared so far." and what was paid for one couple alone, each couple named ("Plus ¥4,810 paid for Ken &
  Larisa alone and ¥1,980 for Julie & Andy alone."). Home's Budget line shows only who pays next and the difference.
  Scout too: who pays next and the difference; totals only when asked.
- **Never counted twice, never dropped** (Oct 16 — Ken: "There will not be errors. There will not be omissions. Nothing
  will be forgotten, and the math will be correct"). Each save carries a one-time tag: sent again (its reply lost on a
  weak signal, "That didn't save", Save again) it's the same payment. A payment counts for its couple by the people in
  it, whatever order her Guide names them in ("Julie & Andy" or "Andy & Julie"); if a new copy of her Guide named fewer
  than two couples, the couples payments were kept for still count. Nothing about money waits on the phone. With no
  answer, the phone asks once more by itself; if that fails too it says "Wander didn't hear back, so this may or may not
  have saved. Tap Save again when you have signal. It won't be saved twice." The phone holds the tag for those words
  from Save until Wander answers, through Cancel and through closing Wander, so the same payment typed again is still
  one. A save that hangs says after six seconds "Still waiting for Wander to answer. You can keep waiting, or Cancel: if
  it got through, it shows in the list, and typing it again won't save it twice."; one that lands after Cancel holds its
  words for ten minutes. After that, the same words are a new payment (a second taxi).
- **Put it back** (Oct 16 — Ken: "can I assume that means the data can be brought back into the live flow"): right after
  a removal, "✓ Removed: … · Put it back" beside + Add entry for 12 seconds; and on that removal's line in the Log, for
  the same people who may remove it. Put back, it counts exactly as before; the Log says "Put back ¥… (couple): what
  it was for · who" (adds and removals name what it was for too, and so do "✓ Saved: …" and "Removed: …", which has no
  tick). Someone who may not put a removed payment back sees who can: "Julie or Ken can put it back." A save closed before
  Wander answered that lands after all says "✓ Saved after all: …"; the same payment typed again says "✓ Already saved: …"
  (the phone's own retry after a lost reply still says "✓ Saved: …"). These lines stay 8 seconds; a removal's, with Put
  it back, 12. The Log's "Changed …" lines say what the payment was for too.
- **Receipts** (Oct 16 — Ken: "take pictures of receipts and add them and simply note who paid for them and have the
  option of adding what the item is"). "📷 Photo of the receipt" on the add pop-up's heading line: Wander reads the
  grand total (合計, never the tax line), yen or dollars, what it was for in a few plain words ("Taxi") and the day, and
  says "From the receipt: ¥5,200, Taxi. Check it, then tap who paid." Who paid then waits for a tap (without a photo it
  starts on your own couple, as always). Another photo replaces what the last one filled in; words typed by hand stay.
  Kept, the photo stays with the payment: "Receipt" on its line opens it for all four; its Change pop-up has "See the
  receipt" — or, for one kept by typing, "📷 Add the receipt's photo" (who kept it, or Ken; the amount untouched; the
  Log says "Added its receipt"); with one kept, "📷 Replace the receipt's photo" too ("Replaced its receipt"). A total it
  can't read is typed by hand, the photo still kept. No card number is ever put into words. Scout
  does the same from a photo sent with who paid.
  Scout too (put_back_expense).
- **Currency**: yen as said. Dollars are kept with that day's yen, at the European Central Bank's rate.
- **Who sees it**: all four.
- **Changing or taking one away** (Oct 16): only the person who kept it, or Ken. Tapping the entry (it shows a "›") opens a pop-up
  with the couple, the amount, ¥ or $, what it was for and who it's for ("Shared, half each", or one couple alone), and "Remove this entry" ("Remove it for everyone?"). A
  removed one is hidden, never deleted. Ken: "add edit button to budget page to go back and add reason, change total, or
  change payer with a pop up, or remove item". A dollar amount keeps the rate it was kept at, unless it's newly dollars.
- **Log** (Oct 16; "History" until Ken: "Change 'history' to 'Log' and put at bottom (it's an admin log, only for me or
  moments of audit)"), a quiet link at the foot of the page: every add, change, removal and put back, newest first, each line the day and time, what was done
  ("Changed ¥2,150 → $15", "Changed who paid: Julie & Andy → Ken & Larisa") and, at the end, who did it. Ken: "date,
  person, action only" and "add the individuals user who made change at end of record". Removals before Oct 16 say who
  wasn't recorded. Data: trip_expense_logs.
- **The Budget tab** (bottom bar, Oct 15) opens the budget page. Its icon says who pays next: "KL" in purple when Ken &
  Larisa do, "AJ" in orange when Andy & Julie do, a coin when they're even or nothing is kept. Ken: "So it will toggle
  based on who is the next to pay, so it can be done in a glance or tapped to see the total. Make the KL version
  purple. And AJ version orange." A payment kept or taken away, on the page or through Scout, quietly tells every open
  screen, so the icon turns at once on all four phones.
- **The budget page** leads with who pays next ("Either — you're even" when they are; "Nothing kept yet" before
  anything is) and what would make them even ("To be even now, … would pay … ¥…"); the total is at the foot. Then
  **+ Add entry**, always there. Add entry opens a pop-up near the top of the screen (above where an
  iPhone's keyboard comes up) with the cursor in the amount, the number keyboard, ¥ chosen and a small ¥ / $ switch (Ken:
  "should always be another button that says add entry for another one to be added then"; "including the pop up and
  keyboard for money with tiny pop up for dollars yen (yen default)"). Then every entry, with what it was for when someone said, and nothing when no one did.
  Ken: "It should show exactly what the item is if it is included in the entry, but can be blank if the topic is never
  added."
- **Home** has the budget line under the Today card (§2.1).
- **Scout**: add_expense, change_expense, remove_expense, money_so_far (prompt rule 61); Scout's map of the app knows
  Budget. Data: trip_expenses, trip_expense_logs.
- **A trip whose payers are families** has its own Budget, counted in dollars (§24). Everything above is the couples'.

### 9.10 A summary of your trip (Batch 259, Dec 2026; any length, Batch 260)

Ken (Dec 26 2026): "Confirm a future request for summary connects saved photos to saved notes (with smart ability to
exclude notes that are purely logistical like room numbers)". Ken (Dec 29 2026): "Trip summaries: the ones that join
photos to notes are not built. >> do IT!"
Ken (Dec 30 2026): "From the earliest days of hypermedia I've been taken by idea of adjustable length. V Bush (I
think) described a joystick you could push or pull to make content make sense at longer or shorter lengths. Travel
logs seem a great target fit this concept. Please consider, plan, and execute on this concept with an impressive and
delightful UI."

A summary is one person's own: written from their own notes on that trip, in their own words, with their own photos
beside them. Nobody else sees it, and a follower at home never reaches it.

**Ways in.** Nothing new on Home. On a summary's screens the tab bar lights Notes.
- Notes: one row above the notes, seen without scrolling at 402 pt. With no summary yet: "Write a summary of your trip ›"
  and under it "From your notes, in your own words, with your photos." With one: "Your trip summary ›" opens it. With
  more than one: "Your trip summaries ›" opens the list. The line under it says when it was written ("Written Tue 9:14
  PM.") or what is new since ("2 notes since it was written."), speaking of the summary that covers the most days
  among those that can be read. "Scout is writing it." is said only of one being written now; one that was never
  written reads "Not written yet."
- Photos: one quiet row after the last photo, "A summary of your trip, with these photos ›", opening the same way.
- Scout, on a trip built from a plan: "summarize my trip so far", "write up Hué as a short letter to my kids", "make my
  summary shorter" (below).

**The first screen** (`/summaries`): "A summary of your trip", "Written from your notes, in your own words, with your
photos beside them." When the person has summaries, "Your summaries" comes first, each by its days, its kind and when
it was written; the choices follow under "Write another". The choices sit on one screen with one already picked in
each group, and one button, "Write it":
- Which days: the whole trip so far; one city (the person's cities, each with its dates and counts of notes and
  photos); certain days, the trip's days with a note or a photo shown as days to tap ("Wed 16", "Thu 17"). One tap is
  that day; a second tap makes it from the first to the second, said in words under them.
- How it should read: "Just the facts" (each day in order, in your own words); "Themes" (under it when chosen: "What
  you kept coming back to, and the people you wrote about."); "Describe it yourself" (a box, "A short letter to my kids
  about the bay."). Themes and their own description need a note in the days chosen; without one their rows say "No
  notes in these days." and can't be picked.
- With no notes and no photos on the trip: only "A summary is written from your notes and photos. You have none on
  this trip yet." and "Write a note ›".
- The same choices twice never write twice: a summary already written with them opens.

**The wait.** The summary's screen opens at once and is never still without words. Just the facts: "Writing your 5
days." then "2 of 5 days written.", each with "You can leave and come back.", and each day appears in place as it is
done. The other kinds: "Scout is reading your 38 notes. This takes a minute or two. You can leave and come back." The
phone asks again every 1.5 seconds; a plain ask never calls the model.

**Reading** (`/summaries/:id`):
- A top bar that stays: "‹ Back", and the share drawing on the right ("Send this summary", Batch 261: the words, or a
  PDF with the photos). Under them, once the writing is done, the length bar (below).
- The title: the days in words ("The trip so far", "Hoi An", "Dec 26 to 29"); for one day, its kind ("A letter", or
  the first words of their own description), the day's heading staying under it. One quiet line under it: the dates,
  and how many of their notes and photos it came from.
- Two quiet buttons, the days and the kind, each opening the first screen's choices in a sheet. Picking one opens that
  summary if it is written, or writes it, so one day or one city is two taps from any summary.
- One line: "Your words are dark. The lighter ones are Scout's." The lighter words still read (4.5 to 1 or more on the
  ground). On Themes the one line is "Your words are dark. The headings and the lighter words are Scout's."
- A day: its heading ("Mon, Dec 28 · Hoi An"; a travel day "Sun, Dec 20 · Ho Chi Minh City to Hanoi"), "Planned:" and
  the plan's lines for that person in a quiet line, the words, the photos. Under them, quiet in 13 px, "Your 3 notes
  from this day ›" (each note in place word for word with its written time) and "Edit". A day with photos and no
  notes: "No notes from this day." A day whose writing could not pass the checks: "Here are your notes from this day,
  as you wrote them." and the notes. A day with nothing to show is not in the summary.
- A theme: its heading, "From Dec 16, 18 and 21", the words, the photos, "The 4 notes this comes from ›".
- Photos: one at the full width at its own shape, up to 4 by 5; two side by side, square; three or more, the first at
  full width (3 by 2) and the next two or three in a row under it, the last carrying "+N" when more remain. A tap opens
  them large, and a swipe goes through the summary's photos in order. On a day, a photo sits after the words about the
  part of the day its clock time falls in; one with no time at the day's end. On Themes, a photo sits after the last
  paragraph, in the first section, whose notes are all of the photo's own day; never under another day's words. A
  photo whose day no words cite goes to "More photos from these days" at the end. Each photo once.
- "3 notes left out ›" when some were, at the end of the reading just above "Ask Scout to change it": it opens in
  place, each note word for word under its day, in two groups, "Only details, like a room number" and "Answers from
  Scout", and "Write it again with these in". The notes themselves are never changed.
- When notes or photos were added since: "You have added 2 notes and 3 photos since this was written. Write them in ›".
  When some were changed or removed: "Your notes or photos have changed since this was written. Write it again ›".

**Reading it shorter or longer** (Batch 260). One bar reads a summary from a line a day to every word the person wrote.
- The bar: a slider with a drawing of two short lines at its left end and five at its right, and a small mark at each
  of its four stops, on the top bar, which is solid so no words show through its lower edge. Under it one quiet line
  names the length and how long what shows takes to read: "A line a day" (on Themes or their own description, "The
  shortest") under 50, "Short" from 50, "The whole summary" from 200, "Every word you wrote" from 250, then " · " and
  "under a minute to read" or "about 7 minutes to read". The name changes where the page changes its look, so it never
  names the whole summary while the page still shows the row of photos. The minutes change as the bar is dragged, and
  the page follows every step. A finger anywhere along the bar moves it (the iPhone's own slider moves only from its
  knob). On lifting it settles on a stop within reach, and anywhere between the whole summary and Every word you wrote
  settles on the nearer one. VoiceOver reads it as "How long it reads", and the arrow keys go stop to stop. A summary
  opens at the whole summary, as it read before, or at the length last read on that phone.
- Once, on the first summary opened, under the dates line: "Slide the bar at the top to read this shorter or longer. A
  pinch on the page does the same." It goes for good the first time the length changes.
- Shorter only chooses. Every length shows the person's own sentences (with Scout's lighter joining words inside
  them), fewer of them, in their order on the page. Nothing is rewritten, so each shorter length is part of the longer
  one and the words appear and leave in place. A sentence never ends inside a quotation. A letter's greeting and
  signature always show. Short shows about a third of a section's sentences, two to five. Between the stops the count
  moves a sentence at a time.
- A line never opens on a joining word with nothing before it. When a sentence that shows begins with Scout's joining
  words ("Later, ") and the sentence before it in its day is hidden, those words are not shown and the next letter is
  a capital ("Later, bea found…" reads "Bea found…"). A sentence of Scout's words alone, and a day's first sentence,
  keep theirs. Send and Scout's read give the same words.
- Which sentences stay: Scout puts each section's sentences in order of what to keep, once, after the checks, and
  writes no words. First the one sentence that holds the day, whole and readable alone, never travel, a time or a
  price unless the day has nothing else. Then the people and what they said or did, what surprised the person, and
  food written about with feeling. Last travel, times, prices and small details. A sentence that makes sense only
  beside another never shows without it. When the first sentence needs exactly one other, and that one needs nothing,
  the two show together at a line a day: the point and the one sentence it needs.
- When Scout can't order a section (the day's limit, slow, down) it reads in a plain order: its first sentence of six
  or more words, then the first sentence of each other paragraph, then the rest. The writing is never delayed or
  stopped for it. A summary written before Batch 260 reads in that order at once and is ordered by Scout in the
  background. A day edited by hand is ordered again. Days kept by "Write them in" keep their order.
- The place being read stays put. Of the day headings and sentences on the screen between the bar and the tab bar, the
  one nearest 40% of that height that will still show is held where it is as the length changes, by the page's own
  script on every phone (the browser's own scroll anchoring is off on this page). Through one drag of the bar or one
  pinch the same one is held while it shows. When nothing on the screen will still show (into Every word you wrote,
  mid-day), the heading of the day at that line is held, brought to just under the bar if it was above the screen.
  Where the page is too short to scroll, it can't be held.
- As it changes: a sentence that arrives fades in with a warm tint that fades after it, and one that leaves goes at
  once (with Reduce Motion, no fade and no tint). Below the whole summary, "Planned:", "Your notes from this day ›"
  and "Edit" are hidden. "No notes from this day." and "Here are your notes from this day, as you wrote them." stay.
- Photos follow the length. At a line a day, the day's one photo is a 72 pt square with rounded corners at the right
  of its sentence, so four or more days fit on one screen at 402 pt. A day with no photo has its sentence at the full
  width. From Short, up to three photos sit in one row under the words (one alone fills the width). From the whole
  summary, every photo, laid out as above. The first photo taken is the one after the paragraph holding the sentence
  kept first. No "+N" when the length made the cut. The space between days tightens below the whole summary, and a
  change of look fades the photos in.
- Opening one day: below the whole summary each day's heading is a button with "⌄" at its right. A tap opens that day
  whole in place, its photos, notes row and Edit included, and "⌃" folds it back. Moving the bar folds every opened
  day back to the bar's length.
- A pinch anywhere on the reading column, photos included, does the same as the bar: apart for longer, together for
  shorter, and the bar follows. Fingers spread to one and a half times their distance move about one stop. Lifting
  settles as the bar does. One finger still scrolls, the page never zooms, a pinch opens no photo, and a one-finger
  tap on a photo still opens it.
- Every word you wrote: each day shows, in place of the summary's words, the notes it came from word for word, each
  under its written time, in the order they were written, by the clock. The day's notes left out as only details are
  among them, their time line reading "4:10 PM · left out of the summary". Then all its photos. No Edit. A theme shows
  the notes it comes from, by the clock. His word after Scout's joining word ("Later, ") is small only when it is a
  plain opener (the, we, my, then, lunch, everyone and the like); "I" and a name keep their capital ("Later, Bea found",
  "Later, I wrote"), on the screen, in Send and in the PDF (Batch 261's fix round). Answers from Scout the person kept are not shown there, since they are
  Scout's words: they stay under "3 notes left out ›". The words cross-fade from the whole summary.

**Changing it.**
- "Ask Scout to change it" at the end ("More about the food. As a letter to my kids."). At the tap, the box
  and its button give way, in the same place, to "Scout is rewriting it. This takes a minute or two. You can leave and
  come back." with the moving dots, and the earlier writing stays readable above. When the new writing comes the page
  goes to its top.
- "Edit" opens a day's or a theme's words in a box in place, the box's top 12 pt under the bar, with Save ("Saving…")
  and Cancel under it. Saved words are all theirs, marked "You edited this."
- "How it read before ›", when there is more than one writing: a list in place, each by when it was written and how
  ("the first", "you asked: shorter", "you edited Dec 28"), the one showing marked "open now". Opening one shows "This
  is how it read Tue 9:02 PM. Back to how it reads now ›"; a change asked there starts from that one.
- Every writing is kept, none is written over. "Remove" on "Your other summaries" asks "Remove this summary? Your notes
  and photos stay."

**Sending** (Batch 261: the words, or a PDF with the photos). The share drawing at the top and "Send this summary" at
the end of the reading (under it "The words, or a PDF with your photos, at the length you're reading.") open the same
sheet from the bottom, "Send this summary", with Close at its top right. At Every word you wrote, when the notes it
holds include notes the summary left out, a line under the title: "At this length it includes 3 notes the summary left
out." ("1 note" for one), so a door code or a pickup time going out is known. Two rows, each a whole tap target:
- "The words" · "As text, at the length you're reading." It opens the phone's own share sheet with the title, the dates
  and each section's heading and the words showing at the length being read, a day opened whole sent whole. A day with
  no words at that length is left out, heading and all. At Every word you wrote it sends each heading with the notes
  word for word, by the clock. No "Planned:" lines and no lighter marking. Where there is no share sheet the words are
  copied, the title once, and the row's line says "Copied."
- "A PDF with your photos" · "At the length you're reading: Short. 12 photos." (the bar's own name for the length, and
  the photos the PDF will hold; with none, "A PDF" · "At the length you're reading: Short."). A tap makes it on the
  phone, in place: "Making the PDF… photo 5 of 12" with a thin bar and Cancel, then "The PDF is ready · 6 pages" and one
  button, "Send or save it", which opens the iPhone's share sheet with the file (a second tap: an iPhone opens its share
  sheet only straight from a tap). Where a browser can't share a file the button reads "Save it" and saves it. After
  sending, the sheet closes. A ready PDF is kept while the sheet is closed and opened again; when the bar moves, a day
  opens or folds, or an edit is saved, it is dropped and the row is as at first, so a stale one is never sent. The
  phone's Back or Close stops one being made. With no connection: "Making the PDF needs a connection. Try again when you
  have a signal." Any other failure: "Wander couldn't make the PDF. Your summary is as it was. Try again."
- While Scout writes or rewrites, the PDF row stays, quiet and not tappable: "When Scout has finished writing." During a
  first writing "The words" waits the same way, since only some days are written; during a rewriting it sends the
  words already written. A summary stopped partway has no PDF row.
The sheet sits above the app's tab bar (Batch 261: at the tab bar's own layer, the tab bar covered its foot). While it
is up the page behind holds still: a finger dragging on the dimmed page does not scroll the summary (the app's other
sheets hold it the same way). So do the sheets for which days and what kind.

**The PDF** (Batch 261). Made on the phone with pdf-lib, fetched with Inter (Regular and SemiBold, SIL Open Font
Licence, in the app's fonts folder with its licence) only when a PDF is asked for; neither is on the first load.
- A page 5.5 by 8.5 in (396 by 612 pt): it fills an iPhone's width at about real size and prints two to a Letter sheet.
  White, margins 36 pt at the sides, 40 at the top, 46 at the foot, one column of 324 pt.
- The top of page one: the name, 22 pt SemiBold: for the whole trip or certain days the trip's name as Wander shows it
  to that person (their own countries, as Home's title), for a city the city. Under it, 12 pt lighter, "Ken's notes and
  photos · Dec 16 to 21, 2026" (across a new year "Dec 28, 2026 to Jan 3, 2027"). Under that, 8.5 pt lighter, only
  when Scout's words are in it: "Ken's words are dark. The lighter words are Scout's." On Themes: "Ken's words are
  dark. The headings and the lighter words are Scout's.", or "The headings are Scout's. The words under them are
  Ken's." Then a hairline.
- A day: a hairline above it (not the first), its heading 13 pt SemiBold as the screen words it, the screen's quiet
  line under a theme's heading ("From Dec 16, 17 and 18") and, from the whole summary, "Planned:", both 8.5 pt
  lighter. The words 10.5 pt on 15.5, his in the page's ink and Scout's joining words in the screen's lighter tone.
  The words are the screen's and Send's at that length, cut from the same sentences by the same code, so the three never
  differ. A day of photos alone keeps its heading and its photos. "No notes from this day." and the other quiet lines of
  the screen are not printed.
- Photos follow the screen at that length: at a line a day the day's one photo a 64 pt square at the right of its
  sentence; from Short the length's photos in one row under the words; from the whole summary the screen's layout, the
  first at most 300 pt tall, with the photos the screen gathers under "+N" following in rows of three. Corners rounded
  6 pt, 3 pt between photos. A photo, or a row, is never split across pages. A block of photos (a photo alone, a row,
  the first photo of several, each row under it) that does not fit is cut shorter to finish its page, down to 60% of
  its height, a photo alone at the full width never under 110 pt. Each is drawn from the stored picture cut to its
  box's shape and shrunk so its long side is at most 1200 px (the small copy for a box under 160 pt), JPEG at 0.8.
- Every word you wrote: as the screen, by the clock, each note under its written time alone ("4:10 PM"; the screen's
  "left out of the summary" means nothing to the person it is sent to), then the day's photos.
- A heading is never the last thing on a page, and a paragraph breaks only with two lines or more on each side.
- A page never opens with photos or words that have no heading above them: when part of a day must start a new page,
  the day's heading comes again at its top, 8.5 pt lighter, "Wed, Dec 23 · Saigon to Siem Reap, continued" (a part with
  no heading, as a letter, takes the name: "{the name}, continued"). So a day's photos never sit under the next day.
- The foot of every page, 8 pt lighter: the name at the left, the page number at the right.
- What Inter can't write (emoji, kanji, Khmer) is drawn by the phone in its own font on a small canvas at 4x and set
  into the line as a picture at the text's size and baseline: nothing dropped, no empty box. Vietnamese is Inter's.
- The file: "{the name}, Dec 16 to 21, 2026.pdf" (no slash, colon or quotation mark), its title and author set inside
  it.
- Measured on a made-up sixteen-day trip with sixty phone-sized photos at the whole summary: 4.9 MB, 2.0 s in this
  Mac's test browser, 17 pages, the page drawing all the while (photos one at a time, each canvas let go).

**When it goes wrong** (never "error", "failed", "generate" or "version" on screen):
- No signal for a choice, a change, an edit or the wait's own asking: "Wander can't reach the internet. Nothing is
  lost: try again when you have a signal.", where the person is looking. A writing under way says under its count:
  "Wander can't reach the internet. The writing carries on, and shows here when you're back." It keeps asking.
- Another failure to send: "That didn't go through. Try again."
- A writing stopped partway (a deploy): "This stopped partway. Write the rest ›".
- Themes, their own description or a change that can't be written from their words alone: "Scout couldn't write that
  from your notes alone. Your summary is as it was." (the first time: "Try other words, or choose Just the facts.").
- The model not answering: "Scout couldn't write that just now. Your summary is as it was. Try again in a minute."
- The day's limit (240 calls): "Scout has written a lot today. Try again tomorrow."

**The rules the writing keeps.**
- Only the person's own notes on that trip, as the Notes page shows them. Never anyone else's.
- Their own sentences and phrases, in the order of the day, in the first person. Scout may drop words and join
  sentences with a few plain words of its own. It adds no fact: no place, time, price, name, weather, feeling, cause
  or event that isn't in a note, no describing words, no opening line or closing thought.
- Their quotation marks are kept (they mark someone else's speech); Scout adds none.
- The day's plan is given only so Scout knows what the notes refer to: a planned thing is never written as done unless
  a note says so.
- Notes about different things stay in different paragraphs. Two notes telling of the same event are told once: the
  fuller note's words, and from the other only what the first lacks.
- A note that opens "This is from yesterday" belongs to the day before; its time then reads "the next day, 7:26 AM".
- A day before the person's own first day on the trip keeps only what they wrote about looking forward to it.
- Left out, and shown as left out: notes that are only logistics (room numbers, door and wifi codes, pick-up times,
  booking references, reminders, laundry, packing) and answers from Scout they kept. "Write it again with these in"
  writes everything, logistics with their numbers.
- Themes: two to five, taken from the notes themselves, at least one about the people when the notes tell of people,
  no leftover theme; about a person only what a note says.
- A letter is signed with their first name.
- Every section is checked twice before it is shown: by rules (every number and every capitalized word of Scout's in a
  cited note, the plan, the trip's people, the city or the calendar; on Just the facts at least 40% of the words
  theirs; a word run of three or more found in a note is marked theirs) and by a second reading of the model listing
  anything the notes don't say. Anything found gets one rewrite; found again, a day shows the notes as written, and
  any other writing is not saved, the earlier one standing.
- No photo image is ever sent to the model. Photos are placed by their day and clock time alone.

**Scout** (a trip built from a plan; never to a follower): trip_summary, with `do` write (a new one, or the one already
written with the same choices), change (their newest, as they asked) or read (the words of their newest finished one,
to answer from, at a length: a line a day, short, whole by default, or notes word for word, chosen exactly as the bar
chooses). Asked for a short version or a line a day, Scout reads it at that length and never shortens or rewords a
summary itself. Writing and changing answer in one or two sentences with the button under the answer that opens the
summary; the summary is never written in the chat. Asked for one they already have, Scout says so, says what they
have added since it was written ("you've added one note since") and names the line at its top that writes it in
("Write them in", or "Write it again" when a note or photo it used has changed); one still being written is said to
be so. Editing words by hand and removing a summary are on the screen only. Asked for a PDF of a summary, or how to
send one with its photos (Batch 261), Scout says where: open the summary, the send button at its top, "A PDF with your
photos". Scout does not make the file. Help's Notes section (a trip built from a plan) says the same in one paragraph.

Built: model claude-opus-5 for the writing, the check and the order of sentences, one forced tool per call,
`allow("ai.summary")` (240 a day) before each; `SUMMARY_STUB=1` answers from a canned fixture for tests and walks. Data: trip_summaries,
trip_summary_versions (additive). Code: backend services/tripSummaries/ (day, write, check, place, view, start),
routes/tripSummaries.ts at `/api/trip-summaries` (on the follower's never-read list); frontend pages/SummaryPage.tsx,
lib/tripSummaries.ts, components/summary/. The length: each words block carries its sentences' start and rank, and
each section whether Scout or the plain order ranked it, inside the writing's sections (no new table). One pure choice
of sentences, services/tripSummaries/length.ts on the server and lib/summaryLength.ts on the phone, the same text, is
tested against one table of cases. Not yet: a PDF at the chosen length with the photos (Batch 261), other people's
shared notes in a summary, sharing a summary with the trip inside Wander.

---

## 10. The Phrase Card

The 日 card: Japanese phrases to say, and characters to find.

- **Where**: a small 日 at the right end of the bottom bar on every screen opens it in one tap (Oct 13). Ken: "a clear
  convenient but subtle way to have phrase button always available". Since Oct 16 the word "Phrases" sits under it,
  and it's the one way in (Ken: "Why are phrases now in the upper left and bottom right?"; Next's labelled header copy
  is gone). Since Nov 25 it is an item like the bar's others, the same width and label size, its letter in a small
  outlined tile (§1.4). It closes on Back, Close, a tap on the page, or a change of screen. On a phone the sheet is the
  screen's whole width, as Scout's is (Dec 3 2026; Ken: "Phrases card: yes on your recommendation"). At 360 pt it was
  narrower than the bar beneath it, whose ends showed at its corners. On a wider screen it stays a column of 448 pt.
- **Each line leads with its English title**, then the Japanese in romaji and how to say it: "Hello", then "Konnichiwa
  (Koh-nee-chee-wah)". Ken (Oct 14): "all phrases titles should be English to find what is needed".
- **Characters to find on a device.** Ken (Oct 14): "Language list should generally not use kanji. But in this case (and
  possibly future ones) the purpose is finding something on a Japanese device." And: "title is Toilet flush ( in
  English) because that is what an English speaker scans for. Then my line. Use that approach if I add anything else like
  this. That should be obvious to you!" A line for signs and machines is the characters, large, with their meanings.
- **Show large.** A line meant for a Japanese reader (an allergy, a diet, a medical need, an address) carries its
  Japanese writing and **Show large**: the Japanese across the whole screen until Close, the screen kept lit where the
  phone allows. Ken (Oct 14): "notes should include kanji when helpful… plus tappable "Show large" (button resulting in
  larger kanji version that stays until "close" button)". Its small English says what the Japanese says, sentence for
  sentence. Ken (Oct 14): "make sure the small type English always makes it clear to the user what they are giving to
  the Japanese reader". Never a fact they didn't give.
- **Ask them a question** (Show large): the line's own next questions, each large in Japanese with its English at the
  top, "‹ Back to the card" and "Ask another ›"; and **Ask something else**: say or type any question in English and
  it's shown large in Japanese, its English saying exactly what it says (not saved). Ken (Oct 14), after a meal where
  every main had one ingredient they avoid: "think thru Ux and make it a smart option for the user to ask what they want".
- **Add**: type or say English (Talk); Wander finds the Japanese and how to say it, and offers two or three ways only
  when the Japanese really differs, each with a few words of context. Ken (Oct 14): "'Add' allows add where person types
  or speaks English and scouts fill in the fine print Japanese and pronunciation. If the translation is questionable or
  problematic or can be done in two ways with different nuance, give an option with super brief context and tappable
  choice." One already on the card in any wording says so; one you took off offers "Put it back".
- **Edit/Reorder**: ↑ and ↓, Remove, and a Removed list with Put back. Ken (Oct 13): "Need to be able to remove phrases.
  And to rearrange the order. No need to designate original or not." Each person's order is their own. Ken: "Anything
  added by one adds to bottom for others no matter where placed by the person adding it. It goes to top for the one who
  adds it." One list, with no "added by".
- **Remove** takes a line off your own card. For a line you added (any added line, for the organizer) it asks: "Just my
  card" (first), "Everyone's card", or "Keep it". Ken (Oct 14): "yes, good suggestion. But ensure just your card is
  default. I don't want Larisa or Julie to accidentally remove for andy!" Nothing is deleted.
- **Scout** adds phrases (one request is one line; a second way of saying what's there only when asked) and arranges the
  card in words ("put Sumimasen first", "take Konnichiwa off it"), taking a phrase off the asker's card unless they say
  everyone's.
- **A line for one country, and the allergy card (Batch 125, Dec 2026).** Ken (Dec 1): "We still need the way clear
  allergy alert." An added line can belong to one country of the trip (`TripPhrase.country`) and shows on that
  country's tab only (§22). A line with a headline (`TripPhrase.headline`: the few words and pictures a reader must get
  at a glance) has a **Show large** button.
  - **In the list it is a row like any other (Batch 126a).** Ken (Dec 2), of the boxed first row Batch 125 gave it:
    "takes up too much vertical space, and it is distracting for it to be so different from the rest of the phrases…
    It should be lower down on their list, but available, and only at the top of" one person's list. The row is its
    English title, its few words in the reader's language on one line (written as the rows around it are: words
    the large card has all in capitals get one capital and small letters here), and an underlined "Show large". It sits with
    the lines added on the trip, after the everyday phrases. For a person named in `TripPhrase.firstFor` the server
    puts it first in their own order until they move it (`withFirstFor`, backend services/phrasePrefs.ts). `firstFor`
    never leaves the server: no phone is told whose card has the line first.
  - **Show large draws it as a card**: a ruled box, a title in the reader's language, the foods' pictures on one line
    inside one red ring with one bar across, the few words in red (they say "cannot eat" on a line of their own), then
    the sentences. The English above it says what the card says, the red words first. A food's name never breaks
    across two lines (`wordPieces`, frontend/src/lib/phraseOrder.ts). Ken
    (Dec 1), of the allergy card Vietnam's Ministry of Health prescribes: "make it look at least similar, so it is
    something they're used to seeing, but perhaps with more or better complete content" and "It would have to be shown
    from a phone to an employee". Vietnam's card carries that card's title, "THẺ DỊ ỨNG". It never carries a
    hospital's name, a doctor's line or an id number: it is a traveler's card and reads as one.
  - **Sized to the screen**: all of the card is in view without scrolling, in the largest type that fits (the card
    measures itself and scales its three type sizes together, never below 60%).
  - **No name is on it.** Everyone on the trip has the row; anyone can move it, or take it off their own card
    ("Just my card" is the first choice).
  - **Its next questions** sit under "Ask them a question": the food's hidden forms (a paste, a sauce), which dishes
    are safe. A question shown large fills the screen, with "Back to the card" under it.
  - **In Vietnamese and Khmer the card has no ready-made questions (Batch 220, Dec 18 2026).** Ken: "I haven't even
    looked at the four questions. Do not include them." Nobody local had read mine. They stay stored and are not
    shown, and Scout is not given them. "Ask them a question ›" there opens the box for the person's own question in
    one tap. Japan's questions are as they were.
  - **A card no local reader has read says so (Batch 246, Dec 2026).** Ken (Dec 18): my own translation for a
    stranger "is called a draft on screen until a local reader has read it" (rules/tone.md, "The phrase card"). A
    reader at the Hanoi hotel wrote Vietnam's card; nobody who reads Khmer or Japanese has read those. So the Khmer and
    the Japanese card say, in one small line to the person holding the phone, "No Khmer reader has checked this draft
    yet." (or Japanese): in the row under its few words, and on Show large under the small English above the card.
    Never inside the card a stranger reads. Vietnam's card has no such line. Which countries' card a reader has read is
    one list in the phone (`CARD_READ_LOCALLY`, frontend/src/lib/phraseOrder.ts); a country joins it when a reader of
    its language has read its card and their words are on it.
  - **The Khmer card in the hotel card's short shape (Batch 246, Dec 2026).** The card's words (in the trip's words
    file, never in this repo) follow the shape of the card Hanoi's hotel wrote: a title and one sentence ("I have a
    severe allergy. I cannot eat:"), the pictures, six foods in red, then "I can eat fish sauce", two "please
    do not add" lines (the pastes and sauce, hard-shelled seafood), "it can endanger life", thanks, and the English
    block. The small English above it says what the Khmer says, line for line. Every Khmer word is checked against two
    pages opened in real text; nobody who reads Khmer has read it, and the card says so (above).
  - **On the Khmer card the Khmer is the main writing (Batch 246, Dec 2026).** A server in Siem Reap is handed the
    phone and reads the Khmer; the English block at the card's foot is for staff who read English and for the person
    holding the phone. On Show large that block (the card's last block, after a blank line, every line plain English) is
    drawn as its own paragraph inside the card, at 0.8 of the Khmer's size with line height 1.35, the same dark colour,
    and the whole card still takes the one fit for its screen. At 393 × 852 the Khmer is at least 16.6 px and nothing
    scrolls. Only the Khmer card is drawn this way (`englishBlock`, frontend/src/lib/phraseOrder.ts); the Vietnamese and
    Japanese cards and every follow-up are drawn as before.
  - **The everyday Khmer lines carry their writing (Batch 246, Dec 2026).** A visitor's spoken Khmer is rarely
    understood, so the line that works with a market stall or a driver is the one they can show. Each of the Khmer
    tab's seven everyday lines shows its Khmer writing under its Latin letters and sounding-out, with "Show large",
    drawn by the same row as a line added with writing (`EVERYDAY_WRITING`, frontend/src/lib/phraseOrder.ts). Show
    large shows the writing under the line's English title alone. "Yes" shows both words, the one men say and the one
    women say, with "Men say the first word, women the second." under the title: the card cannot know who holds the
    phone, and a reader understands either. The Vietnamese and Japanese tabs are unchanged. Scout is sent the seven
    lines as before, without their writing (`CAMBODIA_EVERYDAY`, backend services/phrasePrefs.ts).
  - **Add and "Ask something else" write the open tab's language (Batch 206, Dec 15 2026).** Ken, in Hanoi, on Scout
    saying it could add to the Japanese tab only: "wander should be able to add phrases in all languages." Add is on
    every tab and its button names the language: "Find the Vietnamese", "Find the Khmer", "Find the Japanese". The
    line chosen goes on that tab alone, first on the adder's card and last on everyone else's.
    - A Vietnamese line is the Vietnamese with every tone and vowel mark, then how to sound it out. It is shown once.
    - A Khmer line is the Khmer in Latin letters, how to sound it out, and the Khmer writing under it.
    - Both carry "Show large", so the line can be held up to someone.
    - "Ask something else" is on every tab's lines. Its button reads "Show it in Vietnamese" (or Khmer, or Japanese)
      and the answer is written in that language, with what it says in English above it.
    - A line the tab already has is offered as `Already on the card, as "Thank you"` and can't be added twice. The
      same words on another tab are another line.
    - An answer in another tab's writing is never offered. The card says "I couldn't put that into Khmer. Try saying
      it another way?"
    - A slow answer is dropped when another tab is opened meanwhile, and that tab's button is ready to tap.
    - Japan 2026's card, one language and no tabs, is as it was.
    - Until this batch Add wrote Japanese only and was hidden on the other tabs. That limit was mine, written into
      this spec on Dec 2 2026 and never put to Ken.
  - **Scout knows the card's country lines (Batch 126b, Dec 2026).** Ken (Dec 2): "standard procedure, the scout
    knows and can execute everything that Wander can do". On a trip built from a plan, Scout is sent each tab's
    lines after the card's own line: the everyday phrases, and each country line with its English, its headline, its
    words and its questions (`phraseTabLines`, backend services/phrasePrefs.ts). Never whose card has it first.
    - **Where it is.** Asked for the allergy card, Scout says: Phrases in the bottom bar, the tab of the country they
      are in today, the line's title, "Show large". It gives the card's words as the card has them.
    - **Whose it is.** The card names no person and neither does Scout. It never guesses.
    - **Is this dish safe.** Scout says what the dish is normally made with, which of the card's foods that holds,
      that it cannot know this kitchen, and to show the card and ask. It never calls a dish safe.
    - **Arranging.** `arrange_my_phrases` takes a `country` and moves, removes or puts back a line on that tab, saving
      the same order the phone saves. With no country, a line that is on more than one tab makes Scout ask which.
    - **Adding (Batch 206, Dec 15 2026).** On a trip built from a plan `add_phrase` takes a `country` and adds the
      line to that tab: the country whose language the line is in, the country they are in that day unless they name
      another. "How do you say X in Vietnamese?" in Vietnam adds the line and answers with the words and how to sound
      them out. A line in another tab's writing is refused, and Scout is told to give the right country. Asked to
      add a line whose title is a country card's on that tab ("an allergy card for shellfish"), the server adds
      nothing and Scout says where the card is. `POST /phrases`, `/phrases/suggest` and `/phrases/one-off` take the
      same `country`; a tab the trip's card doesn't have is refused before any translation is paid for.
    - **The answer in view (Batch 209, Dec 17 2026).** After Find, the answer and "Add to the card" are brought into
      view inside the card's own list (all of it when it fits, else its top). The page never moves.
    - **Help and a Khmer line's sounding-out (Batch 209).** The plan's Help, Phrases: the card opens in the language
      of the country you're in, another language is one tap at its top, and Add finds what you type in the language
      that's open. `add_phrase`'s `country` words for Cambodia: the sounding-out is for an English speaker and never
      the Latin letters again (whole syllables, hyphens inside a word, no apostrophe), as `change_phrase` already asks.
    - **Changing (Batch 207, Dec 17 2026).** Ken, in Hanoi, after Scout said it could add a line and nothing else:
      "Why can't you change them." On a trip built from a plan `change_phrase` changes a line to say that is on the
      card: its sounding-out (`pronunciation`), its `words`, or both. It works on every tab, on the card's everyday
      lines and on lines added on the trip. Anyone on the trip may ask, and the change is on everyone's card. Each
      change is a row in `trip_phrase_changes` that keeps what the line said before, and `original: true` puts the
      line back as first written. A line to show or to find on a sign has no sounding-out and is refused. So are a
      sounding-out or words in another writing. Asked to go over a whole tab, Scout changes each line that needs it,
      one call a line, and lists what changed. It never says the card can't be changed and never offers Notes for it.
      - `GET /phrases/trip/:tripId/mine` returns `changed`: the trip's changed everyday lines as they read now, keyed
        `core:<country>:<English>`. The phone keeps it (`wander:phrase-changed:<tripId>`), so the card draws a
        changed line with no signal. A card opened again within 3 seconds of its last read is drawn from that read.
    - **Sounding-outs (Batch 207).** Ken, on the Khmer: "IT is not at all clear to an English speaker what that
      sounds like." A sounding-out is whole syllables an English speaker reads only one way ("Aw-koon"), with hyphens
      inside a word, no apostrophe standing for a vowel, and a few words after a spelling that reads two ways ("Bow
      nyew? Bow rhymes with cow"). The card's everyday Khmer lines and two Vietnamese ones are written to it, and Scout
      writes its own to it, on the card and in its answers. It is an approximation in English letters, and Scout says
      so when asked how sure it is.
    - Japan 2026's Scout is sent exactly what it was (backend/tests/scout-japan-unchanged.test.ts).
  - A phone still on an older build is sent Japanese lines only (the new card asks with `?every=1`). A line with no
    headline, Japan 2026's among them, looks exactly as it did.
- **Raw greens, on everyone's Vietnamese tab (Dec 5 2026).** Ken: "I do not trust this source to give me exactly the
  appropriate socially acceptable way to state these two things in a way that does not label us as troublesome
  tourists. I want a tone that sounds familiar, whether we're in a small restaurant or a fine dining location." Two
  lines, each with Show large and its English under the title: "No raw greens, when ordering" ("Could I have this
  dish without raw vegetables, please? Herbs, scallions and bean sprouts are fine if cooked. If it can't be done, no
  problem. Thank you.") and "If raw greens arrive" ("Excuse me, this dish has raw vegetables. Could I have a different
  serving without them, please? …"). The polite "ạ" throughout; the easy way out only on the ordering line, where
  there is time for it. Written by trip-data december/raw-greens-lines.mts; removable from one's own card.

---

## 11. Actions and Deadlines

Ken (Oct 9): "it seems to include old actions, non actions, and actions not for me".

Since Oct 15 Actions has no tab of its own (Budget took its place). It opens from **To-dos and deadlines**, the first row of Home's list
(§2, Batch 177). Its title is "To-dos and deadlines"; on a sheet trip a line under it says "Deadlines and to-dos
from Larisa", and a plan trip has no such line.

### 11.1 The Actions screen

- **Yours first**: your deadlines and to-dos ("Yours (Julie & Andy)", as Home says it), the ones asking something on top.
  With nothing of yours open: "Nothing for you right now."
- **Others' lists fold** to one quiet row each ("Andy & Julie's to-dos · 4 ›", "Larisa's deadline · 1 ›"), opened in
  place. Her lists are named in plain words ("In her list for Andy & Julie", "Other to-dos in her sheet (marked "LT")").
- **Deadlines that ask nothing** ("Free cancellation ends") sit below as a quiet line: "Nothing to do unless plans
  change". Charges that have started: "These charges apply now. Nothing to do — it stays booked."
- **Her open questions for you**: "Larisa is asking whether you're interested in … — her Guide has it on …: "…"", with
  **Tell Larisa your answer ›**. Never put to someone on a Japan date they're still at home.

### 11.2 Marking done in Wander

A to-do from her Guide can be marked done in Wander by the people it's for and by Ken (Oct 9). It's Wander's record,
never written to her sheet, said with who and when ("done — Andy, Oct 14"), with "Not done after all". A deadline that
asks something (reconfirm, pay, book) has **Mark it done** for whoever it's for, or Ken. Marked done, it leaves Actions'
deadlines, the day's Don't miss and Home; its card on the day says "Done — Larisa, Oct 14 (marked in Wander)". A to-do
done in her Guide can't be un-done here. Scout is told which are done and never reminds anyone of them.

### 11.3 To-dos added in Wander

Anyone can add one ("+ Add"). Each says who added it; only they can take it out ("Take out", then "Take this out?").
History records to-dos added, ticked, marked not done and taken out. Scout uses the same rules.

**A reminder (Dec 11 2026).** Ken, on the flight home: "please add the following and confirm whether you can remind
me at the right time." A to-do may carry a reminder time and the clock it was set on. At that time Wander sends one notice
to each phone that allowed Wander's notices, for the people the to-do is for (everyone's: each member, never the reviewer
account). The notice's title is the to-do; its line is the note's first sentence, unless that holds a seat or a booking
code ("Open Wander for the details."). Tapping it opens the to-dos, with the whole note. The to-do says "Reminder on your
phone Tue, Jan 5 at 7:00 PM Japan time", then "Reminded …" once sent. Sent once, never again; a to-do ticked off first is
never sent; one more than six hours late (Wander down) is dropped. The person asked for it, so the at-home rule for the
trip's other notices doesn't hold it back. Scout's to-do list says when each reminder is and whether it went.

**Setting a reminder (Dec 12 2026).** Scout had told Ken it couldn't remind Larisa on her phone or hold a message until a
later day. Ken: "I want the answers to be yes!" On the December trip, Scout sets one ("remind Larisa on Dec 24 to pick up
the train tickets", "push it to her phone", "make it the 23rd") with add_todo's remindAt or set_todo_reminder (set,
change or take off); a day with no hour is 8:00 AM. On screen, "+ Add" has "Remind on their phone (optional)", the
iPhone's own date and time wheel; on a to-do added in Wander, a tap on its reminder, its note or "Add a note or a
reminder" opens the same box, with "No reminder" to take it off. The time is read on the clock where the trip is that
day ("Fri, Dec 25 at 8:00 AM Vietnam time"); one already past is refused in plain words. A changed time is sent again at
the new time. **A phone that takes no notice** (Wander's notices never allowed, or the phone gone): at that time the
person gets a card instead, the first time they open Wander after then and never before: "Reminder from Ken · 8:00 AM",
the to-do and its note, **Got it** and **Remind me** (the next day). It goes once the to-do is ticked off. When a
reminder is set, Scout and the screen both say whose phone doesn't take notices. Japan's Scout is unchanged.

**A notice tapped while Wander is open behind it (Dec 11 2026)** opens its own screen: Scout's answer opens Scout, the
9 PM question its Notes, a reminder the to-dos; Scout's panel, if up, steps down first. Before, every one opened Scout.
The day's WanderMint waits while the to-dos are open, as it waits for Scout.

### 11.4 How deadlines are said

In the trip's time zone, with "your time" on a phone elsewhere: "Today is the last day", "Any day through Wed, Oct 14, by
the end of the day in Japan (Wed 7:59 AM your time)", "Last day … Until 11:59 PM Japan time", "Passed". A deadline with no
time says when the day ends in Japan. Each says whose booking it is ("Booked under your name", or the person's name). A
date when charges start closes as the day begins, never "Today is the last day". A passed reconfirm says Wander can't tell
whether it was done, and to ask Larisa.

**A trip built from a plan (Dec 2 2026).** A deadline is on its own clock: the hotel's for a free cancellation, the
clock the plan names for a train. Its time is said once, in the amber line, with the clock's name and "your time" beside
it on a phone elsewhere: "6:00 PM Vietnam time (Mon 3:00 AM your time)". On the day's page it has no time in the left
column. The plan's words give the clock; a time with no clock named is held back and never shown on a guessed one.

An **opening** is the moment something can first be booked (a train's seats going on sale). It is never called a
deadline or a last day, and has none. Before it opens, Home and To-dos say when on the phone's own clock first: "Opens
Sun, Dec 6 · Book Asama 600 · Nagano → Tokyo", then "5:00 PM your time (Mon 10:00 AM Japan time)". On that date it says
"Opens today"; from that moment, "Opened today", and on later days "Opened Sun, Dec 6" (it said "Open now", under
Home's "Now" box: Dec 11 2026). Home's to-do column says "Open". The people it is for, or Ken, can **Mark it done**, which takes it off Home
and To-dos. A tap opens the train's own line on the train's day. On a day's page it shows only on today's, while open and
not done, and never on the train's own day, where the train's line already says it (Dec 4 2026). Scout is told the same: the moment on both clocks before it opens, that it is open after, and never a last day.
Until it is marked done, the train's own line on its day says "Not booked yet" under its name; once reservations
have opened, "Not booked yet · reservations are open", and opened, "Reservations are open now." above the plan's words.

On a day's page a deadline for named people shows only to them and to the people they travel with (anyone the plan
names on a line beside them). Another family's is left out. To the people they travel with it is one quiet line, and
when it has no time it says when its day ends on its own clock, on the day's: "Tue 10:00 PM Vietnam time".

---

**Batch 232r part two (Dec 21 2026).** Until the plan is on the phone, the To-dos page counts no one's list: it says the
plan hasn't reached the phone, and no "Ken's to-dos · 3" under it.

## 12. Ideas for Wander

Ken and Andy's place for screenshots and ideas to make Wander better, apart from the trip (Oct 15). Ken: "a place used
most by andy and me to place screenshots and ideas to improve wander… Should not get in the way of travel flow. Product
focused only. With all inputs durable and optimized to support planning. So ideally you or Scott are a participant" and
"it should be easy and evident for Andy and me without conflicting with daily reference use". Ken (Oct 15): "make the
'improve wander' function attractive so andy will be drawn to offering ideas to improve".

- **Who**: members only (Ken and Andy). Tell Ken stays Ken's alone.
- **Where**: the amber "Wander ideas" chip with a sparkle on Home (with a dot when something's new), a row in Settings,
  and Scout. Back from Ideas opened on its own goes to Home.
- **The page** opens with a warm header saying what it's for. With no ideas yet: a large **Add a screenshot** tile, ways
  to begin ("I wish Wander…", "This confused me:", "More of this:", "This looks off:", "I loved this:"), how to take a
  screenshot on an iPhone, and an example idea with its answer. Once there are ideas, they lead the page and the box for
  a new one is one bar ("+ A new idea"). After Post, the new idea scrolls into view with "Scout is reading it…", then
  Scout's answer.
- **Each idea** keeps its words exactly, up to six screenshots (shown as the phone screens they are), the screen it came
  from, replies, and a status: New, Talking, Planned, Built, Not now. Where things stand reads as New / Talking /
  Planned / Built counts that filter the list. A status that moves is said on the idea ("Ken marked it Built"); it counts
  as new for the other member (Home's dot, "new" on the card) and brings the idea to the top. A built idea says "✓ In
  Wander now", and "✓ In Wander now, from your idea" on the author's own. What's new since you last looked is marked
  "new". Words being written are kept as a draft.
- **Replies**: Scout answers each new idea in about ten seconds, in two or three sentences without markdown ("I get the
  goal… What about…?"), reading only Wander's features and the idea list (about 2 cents a reply). It says where a
  repeated idea stands ("already planned"), calls the same person's earlier idea "you posted this", and asks one
  question about a bug report. Claude, Wander's engineer, answers in its working sessions, signed "Claude, who builds
  Wander with Ken", and moves statuses. Replies sit in bubbles.
- **From Scout**: "Wander idea: …" (or "For Ideas for Wander: …") posts to the list in two taps from any screen, with the
  screen and any pasted screenshot. "Any ideas for dinner?" stays a question. Ken (Oct 15): think whether the entry is
  "as smooth as it can be".

---

## 13. Tell Ken

Larisa, Andy or Julie say or type "Tell Ken…" to Scout, and Scout passes their words to Ken exactly, with their name,
the time, the screen they were on and any picture they attached (Oct 14). Ken: "if they would like a feature added to
wander or anything about the way wander works is confusing, they can speak or type at that moment what they want and it
will become a message to Ken to try to fix. It cannot be a nuisance, and it should be very easy".

- **Sending**: on a clear "Tell Ken", or a yes to Scout's offer ("Want me to pass that to Ken, word for word?") for a
  wish. Something they don't like about Wander ("I don't like…", "this is annoying") goes to Ken without asking, and
  Scout says it has (Oct 23: Scout's note to Andy promised "Anytime you don't like something, just tap Scout & tell me.
  I'll let Ken know and try to fix it"). Never a personal message.
- **Scout's note to Andy** (Oct 23, Ken's words, once): right after Andy's next payment is kept, a panel "From Scout":
  "Hi Andy. This is Scout. Ken said my UI was disappointing. I'm sorry and I tried to improve. Anytime you don't like
  something, just tap Scout & tell me. I'll let Ken know and try to fix it. Have fun in Kyoto!", with Got it and Tell
  Scout (opens Scout). Only Andy sees it, and only once (the message card, §7.7a, addressed to one person).
- **What happens next** (Ken, Oct 23: "sending me a message of the request and your recommended fix. If response is
  clear to you, do IT during directive and just report the result to me"): each work session starts by reading what's
  come in; a clear fix is built and reported; anything else goes to Ken with a recommended fix.
- **Ken's side**: his phone buzzes ("Julie, about Wander") when it allows Scout's buzz. Settings → "About Wander, from
  the others", newest first, pictures opened in place, "Mark as read".
- **The others' side**: Settings → "Tell Ken about Wander" opens Scout ready to write. A quiet line inside Scout with
  "Start one" the first day they open Scout, two days later, and three days after that; never again once they've sent
  one; ✕ closes it for the day.
- **When someone seems lost**: "Not finding something? Tell Ken ›" just above the bottom bar, at most once a day, gone
  after 20 seconds. Ken (Oct 14): "perhaps even signals based on them seemingly clicking around and not getting value
  and treating that as a trigger to offer." The signs (quick screens, Scout opened and shut with nothing asked, taps on
  words that aren't buttons, opening How Wander works) are added up on the phone and never sent or kept. It needs two
  different kinds of sign, never in the first half minute, never for Ken, and waits while Scout is open.

---

## 14. Sign-In, Accounts and Invitations

### 14.1 Getting in

- **Face ID** (passkeys). The sign-in screen has one button, "Sign in with Face ID". Tapping a name signs no one in,
  except in local development and tests. Sessions last a year; a weak signal or a quick reload never signs anyone out,
  only a real "not authorized" from the server.
- **A new iPhone** (Oct 2, after Larisa's phone hit a dead end): the invite opens in Safari; **Let's go**, with "Next,
  you'll set up Face ID, then put Wander on your Home Screen." On Home in Safari, **Set up Face ID**, then **Put Wander on
  your Home Screen**, whose last step is "Open Wander from your Home Screen and tap Sign in with Face ID." A Face ID key
  made in Safari works in the Home Screen app.
- **The Home Screen icon carries the sign-in in** (Batch 232q, Dec 21 2026). While signed in, the page keeps the sign-in
  it holds in a first-party cookie too (wander_key; Secure, SameSite=Strict; written again at each signed-in open). An
  iPhone copies a site's cookies, and nothing else, into a web app when "Add to Home Screen" is tapped (iOS 17.2 and
  later), so the icon's first open takes it, with the name it was made for, and opens the person's Home with no Face ID
  and no code. A token already on the phone always wins, and the cookie is then never read; signing out, or a sign-in
  the server turns away, clears it. A cookie that is not a sign-in is deleted as Wander loads; one the server turns away
  at the icon's first open is deleted at that first answer, and the icon's sign-in screen shows with no "sign in
  again". The server never reads it (lib/iconKey).
- **The sign-in screen** (Batch 232q). In the icon: "To open Wander here, go to Safari, where Wander is open for you. Tap
  the gear at the top of Home, then Set up Face ID on this phone. Come back here and tap Sign in with Face ID." and "Not
  signed in to Wander in Safari? Ask Ken to show you your invitation again." In Safari: "First time on this phone? Ask
  Ken to show you your Wander invitation again, then tap Let's go." Behind it, the trip's first city's photo when the
  phone holds one, else a plain warm ground.
- Signing out lives in Settings only, and warns when the phone has no Face ID to get back in.

### 14.2 Letting someone in

Ken (Sep 28) on links pasted in chat: "does nothing. it just scrolls away." Invitations live inside Wander:
- **People → + Add someone**: type a name (and pick the trip when you plan more than one). A QR code appears for the
  other person's iPhone camera; **Send as a message instead** (the share sheet) and Copy are there too. The link itself
  is never shown, and link codes never appear on screen or in chat. "Handed to your messages" after sharing.
- A name already in Wander asks "Is this for Julie's new phone?" before any link is made. **New phone? New link** makes a
  fresh one. A person's link stops working once they've set up Face ID.
- A phone signed in as one person opening another's link asks: "This link is for Andy — Stay as Julie / Switch to Andy".
- "Has opened Wander" only for someone who has, by what the server holds (Batch 232o, Dec 20 2026): a sign-in their phone
  recorded, a trip chosen as theirs while signed in (their link opened, a trip switched to), or anything else only their
  own signed-in phone writes: a Scout question, a note, a photo, a paper, a buzz allowed, a WanderMint card answered by
  a finger ("held", "Later", "Want these to stop?", its link, switched back on; never "shown", which the screen sends
  when it draws the card, so a look at someone's Home through a made sign-in wrote it: Batch 232p),
  "Tell Ken", an idea for Wander, a plan of their own on a day, something ticked done, a note to the group seen, an
  amount added, Japan's reactions, notes on ideas, reflections and day items (routes/people.ts, openedWander). Nothing
  another person or the server writes in their name counts: a link made for someone already on the trip (it is marked
  claimed when it is made), Scout's answers, a learning, a note sent to them. Anyone else on the trip reads as an invite
  not opened: "Invited · hasn't opened their link yet" and **Show their invite**, with no new-phone question and no
  "Forgot the PIN" line.
- People lists everyone's status ("Uses Face ID", "Has opened Wander", "Hasn't opened Wander yet") and unused invites
  for Ken and Larisa, with a line naming anyone on the trip who has no invite yet ("Andy and Julie are on the trip,
  with no invite yet."). Everyone else reads only what is theirs to know (Batch 162, Dec 9 2026): "Plans the trip"
  under Ken and Larisa, "Hasn't opened Wander yet" under anyone not in Wander, their own Face ID on their own row with
  "Set it up in Settings" when it isn't, and "New phone? Ken or Larisa can send you a link for it." under the list.
  Ken and Larisa, the trip's planners, send links. Scout can't add people, change who plans, or send links.
- **People the plan names who have no account and no link yet** (a plan trip; Batch 159, Dec 8 2026). A planner sees
  them as names to add. Everyone else reads one sentence under the list: "Omar and Iris are on the trip too." (one
  name: "Omar is on the trip too."). A new person who taps "Who's on this trip" finds their own family there
  (GET /api/people/:tripId, `alsoOnTrip`; empty for a planner and for a trip with no list of people).
- **On a plan trip** (Nov 30 2026; the title and dates changed in Batch 158, §22.8). The invitation is titled with the
  invited person's own countries and shows their own days ("December 25 – January 1, 2027"). In a planner's add
  form, "On this trip's list, not added yet:" shows a button for each name on the list whose first name no member and no open
  link has. A tap puts the name in the box and sends nothing. Only a planner is offered the names.

### 14.3 Accounts and access

Each trip is private to its people: you see, open and switch between only the trips you're on. Switching moves only you
(§6.1); the trip menu (tap the trip's name on Home) lists your trips except set-aside ones, the one on screen first,
marked Showing, each with its dates and year and where it is in time: "past trip", "under way" (both on the trip's
clock) or "starts in N days" (counted on the phone's date, as Home counts). A tap on another trip opens its Home. Every
route that names a
trip, or an item on one, refuses anyone not on that trip; a traveler's profile is visible only to people sharing a trip.
A person's name comes from their account, so a renamed person is known by the new name at once. Saving one personal
setting never replaces the others.

**A reviewer account** (Dec 2 2026). Ken: "Please keep instinct out of the way, but do not hide its existence." An
account that checks Wander for Ken can be on a trip without being one of its people. Whoever plans the trip (Ken,
Larisa) and the account itself see it on People, last, after anyone still invited, with "Ken's AI reviewer" where a
person's sign-in status would be. Everyone else's People leaves it out, and so do their History, Log and Home's Recent
activity: its lines and its reactions are for the planners (Batch 162, Dec 9 2026; the plan Ken approved Dec 8: "'Instinct
/ Ken's AI reviewer' is shown to Ken and Larisa only"; services/logLines.ts). What it does never pops a notice on
anyone's screen. For whoever plans the trip it is in no other list of who is on
the trip: the invitation page's "… are already here", who "Tell everyone" goes to (§7.7a), who has or hasn't tapped a
message, a shared paper's card (§9.6), a maybe's "Seen by" (§8), a notice to a phone. A note written to it alone still
reaches it. Scout doesn't name it among the people on the trip, and is told what it is only when a planner is asking. It may do in Wander
what a traveler may. The mark is the membership's role, "reviewer" (backend/src/services/reviewer.ts).

---

**Batch 232r part two (Dec 21 2026).** A person on no trip who only ever joined from an invitation (one they claimed is
kept when they are taken off), or whose traveler row is gone, gets invitedNoTrip from /auth/me and reads "You're not on
a trip in Wander right now." / "Whoever planned your trip can add you back. When they do, it opens here." with "Look
again", never the screen for making a trip. requireAuth is unchanged.

## 15. Offline and Updates

### 15.1 With no signal

- **The phone keeps a copy** of the trip, her Guide's days, the rail sheet, summaries, forecasts, the pickup page once
  seen, and Find a word after a first search. With no signal Home shows the saved copy ("No signal — showing what this
  phone saved today at 9:12 PM"), never a new-trip screen. Reloading an inner screen with no signal shows the saved copy.
- **Nothing to set up** (Batch 263, Dec 31 2026; Ken: "I thought there was an easy way I could put something in Wander
  that was available to me offline", then "Yes on the offline build… treat that as a use case to optimize around"). One
  keeper (lib/phoneKeeper.ts) keeps this phone current for the person signed in, while Wander is open with a trip and
  signal: 3 s after it opens, when the signal comes back, 2 s after the last paper kept or change or a plan arriving,
  and otherwise at most once in 30 minutes; one run at a time, one read at a time; it never shows an error or holds a
  screen. In order: (1) their notes, read as Notes reads them (§9.7); (2) every paper they may see (§9.6, "On the
  phone"); (3) the days from today on, 14 at most: each read a day's page, Today and Now make (a day's moments, picks
  and weather; the trip's day summaries, panels, Apple guides, pictures, people, weather watch and phrase card),
  made through the service worker so the screens find the saved copy (only when the worker is in charge). Not a day's
  papers list: the worker keeps an answer by its address, not by person, so a day's papers come from the person's own
  copy (§9.6) and one person's list is never saved for the next; (4) a note of
  when it finished and what it holds (`wander:phone-kept:<person>/<trip>` in localStorage; event `wander:phone-kept`).
  It never touches the vault, never reads with a vault token and never keeps Scout's answers. Not kept on purpose: a
  written summary (being redesigned), other people's shared photos, the vault. Reads the worker never keeps stay
  unkept: a day's photos (`/api/trip-photos`, the Day screen keeps its own per person), Ken's samples, Scout.
- **"With no signal"** (components/PhoneHolds.tsx): one sheet, from the bottom, that says what this phone has.
  "Nothing to set up. This phone keeps these, and brought them up to date today at 6:10 PM." (no signal: "This phone has
  these, saved today at 6:10 PM."; never run yet: "Wander is copying these to this phone now."). Then one line each,
  shown only when true, each a tap to its screen: "The plan: every day from today on" (Today); "Your notes: 9. Write new
  ones any time; they're sent when there's signal." (none: "Your notes. Write one any time; it's sent when there's
  signal.") (Notes); "Your papers: 5" or "Your papers: 2 of 5 so far" (Notes' papers: the same count Notes lists, the
  ones for immigration among them); "One of them is for immigration" (that paper's row in Notes' papers); "The phrase
  card" (the card; it opens with no signal). Last, lighter: "These need signal: Scout's answers,
  passport and visa details, maps, and most photos." Close, Back or a tap outside closes it; it scrolls inside itself.
  Ways in: the lasting line below; Scout's no-signal lines ("See what this phone has ›"); Settings, "With no signal";
  Scout's own button "With no signal ›" (§ Scout, with_no_signal, a plan trip's tool).
- **A lasting line**, "No signal. Showing what this phone saved … ›", shows whenever the phone is offline, wrapping inside
  the screen, in the same place as before; since Batch 263 it is a button that opens "With no signal", 44 points tall
  to tap whether it wraps or not (the room is above the pill). "Weak signal" is said only when truly offline.
- **A change made with no signal** (Batch 263's fresh reader, Dec 31 2026). A change to a note of yours (who sees it,
  its words, its day, its city) made with no signal shows on the note at once, is sent when signal is back, and the note
  says "No signal. This change is sent once there's signal." It never says "Shared with everyone on the trip" before
  that is true. The two notes choices in Settings and Notes' question about trip stories behave the same ("No signal.
  This choice is sent once there's signal."). The phone's saved notes hold only whole notes: an empty entry is never
  written, and one an older build wrote is dropped when read, so Home, Notes and every day open (lib/tripNotes.ts
  savedCopy, keepCopy). In Scout the arrow sends with no signal too: a typed question gets "No signal right now, so I
  can't answer. The plan is still under Today." and "See what this phone has ›". With no signal, who sees a paper is a
  sentence, never a choice that can't be made; Notes' papers say "You and … see each other's." only when a paper in the
  list is seen that way.
- **The plan not on the phone yet** (Batch 232p, Dec 20 2026; reader-13 found a person refused the plan at a first open
  shown the whole group's route, dates and calendar as their own, with no word). Until the person's own plan is on the
  phone, Home shows nothing of the whole group's as theirs: the map is drawn with no stops, no dates under the trip's
  name, no calendar (Home's list of rows stays, without its weather and whole-trip rows), and production's welcome card
  waits. When the request for it has failed and the phone holds no copy, today's card's place says "Your plan hasn't
  reached this phone yet, and Wander keeps trying." Today and Scout stay on the bar. Wander asks again with no tap, about
  2, 5 and 15 seconds after, then every half minute while it is in front, and at once when the phone comes back online or
  Wander comes back to the front; when the plan arrives the map, today's card, the heading, the calendar and the bar
  (Convert and Phrases with them) become the person's own, with no reload (lib/guideData PLAN_ARRIVED). A phone that
  holds a kept copy draws from it, as before. Since Batch 232q (reader-14): no trip's name either until then (the trip's
  name names the whole group's countries; the line keeps its height, its trips-menu arrow comes with it), and "To-dos and
  deadlines" says "What needs doing, and by when" rather than that nothing is owed. Today, the story so far and the
  to-dos' list say the same sentence, and Today and the story open by themselves when the plan comes. The People page's
  line under its heading names no country until then either (Batch 232q-2), and is the person's own once it comes.
- **What waits on the phone and goes later**: notes and their changes, maybes, picks, plans for a day, notes on ideas.
  Each is sent once, one at a time, under its writer's sign-in. A pick not answered within 6 seconds is kept on the phone
  ("The signal's weak — saved on this phone, and I'll send it as soon as it gets through"). A save kept for later waits a
  second at most before saying so.
- **Scout with no signal** says so in its box, and its question buttons, Send and microphone wait. Its line reads "No
  signal right now, so I can't answer. The plan is still under Today." with **See what this phone has ›** under it
  (Batch 263), in the opening and under a question that met no signal. Asked with signal ("how do I set up having this
  offline?"), the families' Scout says there is nothing to set up, names what the phone keeps, says to open Wander once
  before going, never sends anyone to a screenshot or another app first, offers to keep a door code or an address as a
  Trip note, and ends with the button "With no signal ›" (services/planTrip.ts PLAN_NO_SIGNAL_RULE; Japan's Scout is
  unchanged). Scout's lines for papers say each opens with no signal.
- **A place photo that doesn't show** (Nov 16 2026): "Photo needs signal" when the phone can't reach Wander; its space
  stays, so the day doesn't move. A photo that fails once while Wander can be reached is drawn a second time by itself
  (the day's photo of a stop, the Next card, the full-screen photos; Nov 17 2026), and says it needs signal only when
  the second try fails too. A place Wander knows has no photo to show has no photo space at all: its line is her
  words alone (Ken: "Anytime a photo is not available, shouldn't you remove it?"). The phone keeps each place's photos
  three days, and when Wander opens it corrects every copy it kept of a place, by the place's own id, so a place checked
  again since is drawn as it is now. A photo the server no longer has is never drawn: the day's photo of the stop goes
  (or the place's new first photo shows in the same space), the Next card shows the stop's name alone, Play the day
  skips it, and the full-screen photos leave it out, counting only the rest; with none left they don't open.
- **Place photos stay current** (Nov 16 2026, every trip). Wander keeps its own verdict on each photo of a place (passed
  or not, its order, when) against a fingerprint: the photographer and size, and a hash of the image. It never keeps a
  Google photo reference or the image (Google's terms; references expire after about a month). When a person opens a
  place, the server asks Google for the place's current photos by its place id and shows the passed ones in order, up to
  eight. Google's own cache times apply: a place's photo list is held 5 minutes, an image 1 day (also on the phone).
  A photo matched by nothing passed is new and is checked once; a place with no verdicts is looked at when first opened
  (the person waits up to 25 seconds). The check reads her words for the stop, with her own description when the stop
  comes from her map list; it keeps only photos that show what her words name — none shown when none does — and the
  first photo shows the place as a visitor sees it (a close-up of a dish or product never leads unless she names it).
  Words that change are judged again once. Credits read in full, in plain characters (an apostrophe in a
  photographer's name reads as an apostrophe; Nov 17 2026). Japan's places checked Oct 24–31 show exactly their October photos; Japan's
  others were looked at again when first opened after Nov 16. Each day's Google requests and AI checks are counted
  (service_usage) under a daily ceiling; past it, a place's photos don't show. Each "About this place" piece is
  counted there too, with no ceiling: its tokens across the writing and its check (ai.about) and its web searches
  (ai.about.search), whether or not a piece came of it (Dec 3 2026).
- The offline worker tries fresh data first and uses its copy only without signal.

### 15.2 Staying up to date

- **Other people's changes**: when someone else changes the plan, every open screen reloads at once, and a dark notice at
  the bottom says what changed, with "Got it" (gone by itself after 8 seconds). Screens catch up after a dropped
  connection too. Someone taking back their own addition doesn't pop a notice. A payment kept or taken away, and a
  photo made private or deleted, reach every open screen quietly (the Budget icon turns; the photo drops within
  seconds), and photos are looked at again whenever Wander comes back to the front.
- **The day turning**: the day and Home screens update at midnight and whenever the phone is unlocked.
- **A newer plan** (Batch 232q, Dec 21 2026): Wander asks the plan's status when it comes back to the front (if it last
  asked more than a minute ago) and 5 minutes after its last ask while in front. A newer import replaces the kept copy
  and every screen that shows the plan redraws in place, with no reload, the scroll place and typed words kept.
  Offline or refused, what is shown stays (lib/guideData checkForNewerPlan). A line whose time moved shows "was 5:00 PM"
  under its new time for 24 hours, on the day page and Home, when the phone held the old copy and the match is certain:
  the same day, title and people, one such line before and after, a different time (lib/guideData movedFrom).
  A phone that never held the old copy shows it too (Batch 237, Dec 21 2026): when a new reading of the plan moves a
  line's start, and the reader is sure it is the same line (the same day, the same words and the same words under it,
  one such line in the old reading and one in the new, both timed), it records the old time on the line
  (guide_items.time_was, nullable; a second move keeps the time before the latest move; a reading that changes
  nothing keeps it). The items route sends it as `timeWas` until the line's day is over on its own clock, and the
  phone shows "was 5:00 PM" beside the new time on the day page and on Home's rows for today and tomorrow. The
  whole-trip page names a plan line without its time, so it has nothing to correct. On a plan trip Scout's context
  marks that line "[MOVED: … from 5:00 PM to 5:30 PM …]" for the same span, and Scout says the time moved only from
  that mark (services/timeMoved). A sheet trip's lines and Scout's prompt are as they were.
- **A new version of Wander** loads by itself, but waits until no box on the screen holds unsent words (Oct 15). (Claude)
  The service worker's stale bundle is the main trap when checking a deploy; the global rule in ~/.claude/CLAUDE.md says
  how to tell.
- **Phone reports**: the phone tells Wander's server, in numbers and short words only, when its keyboard and screen
  repairs act, when Scout recovers a dropped answer, and how a paper's send went. Never anyone's words. At most 30 per
  person in 10 minutes. The note box's report ("notes-caret") also says whether the box held the focus, where the
  selection starts and ends, whether the page held the focus, and how long since the page came back to the front and
  since Talk stopped, in milliseconds (Batch 227, Dec 19 2026: to find why a typed note can show no cursor on an
  iPhone). Never a word of the note.

---

## 16. Photos

- **Arriving in a city** (Oct 1): the first time a day in a new city opens on a phone, a photo of the city's best-known
  sight fills the screen with the city's name, the date, the sight's name and the photographer's credit, for about three
  seconds; a tap puts it away. Once per city per phone. Only on arriving: never before you've landed, never before the
  booked train in has arrived on a travel day, never while a day is being read (it shows only in the day's first
  drawing). The sight is the most-reviewed attraction within 12 km, never a mall, shop, theme park or hotel. The photo
  check looks at the whole picture and passes over any that shows another season (holiday decorations, snow, bare trees,
  cherry blossoms); with nothing fitting October, there's no photo. (On a trip built from a plan the season is the
  city's own, on the days the trip is there: §22.2.) Tapping the city's name on any of its days brings it
  back. The photo comes through Wander's server, so no Google key reaches the phone.
- **The city band** on every day carries the same photo, already chosen for the season, with the photographer credited
  (§3.1). The caption, the sight's name then the photographer, has a row of its own under the band's words, small and
  to the right, here and on Home's card (Batch 232r: laid over the photo, it lay on the day's words). It is never over
  other words; a long one wraps at whole words, with nothing cut and no "…"; the row holds one line's height from the
  first frame wherever a photo may come, so a usual caption arriving moves nothing. "Wander in pictures", idea 1.
- **Her Kyoto map, by day**: her illustrated Kyoto map's panel for each Kyoto day, under the band; a tap opens the whole
  map (§3.1). Cut once from her picture, which is never changed; a new map in a new copy of her Guide retires the old
  panels.
- **Her stops' photos** on the day screen, and **Play the day** (§3.4, §3.7). A stop's photo is kept only when a check
  finds Google's place is the same place her line means. That checked place's hours, from its Google listing and
  looked at again every three days, are said on the stop's line when her time doesn't fit them (§3.4).
- **A row's photo, and the day's photos as one strip** (Dec 1 2026). Ken (Nov 30): "play the day is a lovely thing,
  but it seems weirdly isolated from a purely text heavy user interface. integrate these two concepts so, for example,
  when I see a photo, I'm likely to be able to swipe the photo to go through the photos that would have then become
  part of play the day, and there are 1-2 more photos on each page".
  - On the day screen a closed row whose stop has a checked photo shows it at the row's right end, 56 pt square. A meal,
    a stop, a tour, a check-in, a check-out, or a line the plan names a place for (§22.2). With no photo the row is as
    it was, with no space held. The photo is its own button ("Photos of …"); the row's words still open the row.
  - **Which photo a row shows** (Dec 2 2026). Ken: "If I'm checking out a hotel, I want a small photo there so I can
    find out what it looks like, so I know what I'm looking for… The same is true of any of the events in the
    itinerary." A check-in or check-out row shows the hotel's best photo. Other rows of the same place that day take its
    next photos, so no picture is on a page twice. A row that only carries people to a place whose own row follows (an
    airport shuttle, a flight, a train) has none. A hotel shows once a day unless a row sends people to a named part of
    it.
  - **The night's card** (§3.5; Dec 2 2026) no longer holds a large photo. It keeps every fact. On a night no check-in
    row that day names the stay, the hotel's photo is the same 56 pt square at the card's right and opens that
    hotel's photos. On a plan trip that card also says "Call the hotel: …" with the phone the plan holds for the
    stay, and a tap dials it (Dec 3 2026), every night there, the first included; that night's check-in row then
    doesn't repeat it (Batch 169: on the night of arrival the number was only inside the unopened check-in row). A
    night already past has none. A Vietnamese number the plan holds as one run of digits is shown spaced the way it is
    said, with its "+": "+84 983 888 556", "+84 24 6270 8888" (Batch 171: "842462708888" had no "+" and was no tap to
    call). A number already written with spaces or dashes is shown as written.
  - A tap on a row's photo opens the day's photos full screen at that very photo, under that row's own words and
    time. A tap on an opened row's large photo opens them at that stop. Swiping past a place's last photo goes on to
    the next stop's. Under the photo, one dot for each photo of the stop in view, the current one solid, and none for
    a single photo (a screen reader still hears "Photo 2 of 6"). Then the photographer, the stop's time when it has
    one, the line's words, and Google's name for the place when it says something the line doesn't, with Maps.
  - **▶ Play the day**, a white button under those words, closes the photos and opens Play (§3.7) on that stop.
    Closing Play lands on the day. The button shows only on a day that has Play. Done, the phone's Back and a swipe
    down close the photos and leave the day where it was.
  - Photos opened from Play, from the night's card or from a tour's stops are that one place's, as before.
- **A city's photo over its days and its maybes** (Dec 1 2026). On the phone's whole trip page (§4.6) each city's run
  of days starts with the city's photo, 80 pt tall, with the run's dates and the city's name on it. Maybes (§8) shows
  the chosen city's photo, 88 pt tall, under the city tabs, with no name on it; with no photo there is no band.
- **A city's photo opens the city's photos** (Dec 3 2026; Ken: "one should be able to either swipe across it to see
  others, or tap on it to make it go full screen again with a button to go back"). A tap on the city's photo, on Home,
  on a day's top, on the whole trip page, on Maybes or over a city in the story, opens it full screen. A swipe goes on
  through the places planned in that city, each once, in the order of the trip, under its date and the plan's words.
  Only places whose photo this phone already holds are in it, so opening asks for nothing; a place's large photo is
  asked for when it is swiped to. Done, Back and Escape close it. A button or link on the band keeps its own job (the
  city's name on a day still replays the arrival photo).
- **The city's photo swipes where it sits** (Dec 3 2026; Ken: "City photo: should swipe whether small or full screen").
  In its band, a swipe left goes to the first planned place's photo and on through the same list full screen has; the
  band's caption names the place in view, and small dots say where in the list it is (seven at most, the end ones
  smaller while there is more that way). A band nobody swipes asks for nothing: a place's small photo, the size a
  day's rows use, is asked for only once a swipe has begun, the one in view and its neighbour. A tap opens full screen
  on the photo in view, and closing leaves the band on the photo last seen. Each day opens on the city's own photo. Up
  and down on the band still moves the page. A swipe that starts on a button among the band's words (a day's large
  city name) moves one photo on or back as the finger lifts, and doesn't press the button. A photo that won't load
  leaves the strip. A place the phone learns of after the band drew joins while the strip lies still on the city's photo; one learned of
  while a finger is on the strip, or while a photo is full screen, joins the next time the strip is back there. A photo
  that fails after the strip has moved past it leaves without moving the photo in view.
- **Home's photo beside what's next** is a button of its own that opens that place's photos; the words still open the
  day. **"About this place"** has the place's photo across its top, the one the day already drew; a tap opens the
  rest. Both Dec 3 2026.
- **Her pictures**, full screen from tab by tab and from Sources (§4.6). A picture holding people's own travel numbers is
  never shown (§19).
- **Papers' photos** open full screen inside Wander, to zoom, choose who sees one, and save or send (§9.6).
- **Your own photos**, kept on the day they were taken, private unless shared, in the day's strip, Play and the story
  (§3.8). Until Oct 15 every photo in Wander came from Google or the city.
- **Photos sent to Scout** are read and never kept (§7.6), unless someone asks Scout to keep one for the day (§3.8) or
  as a paper (§9.6).
- **A photo beside each place on Home, on a trip built from a plan** (Dec 3 2026). Ken: "I expected more images, even
  if thumbnails. I thought your goal was a thumbnail photo by each location or activity." Today's rows, Next, a
  check-out, and your first day's rows before the trip each carry their place's checked photo, 40 pt square at the
  row's right (Next keeps its wide photo). It is the photo the day's screen shows for that row: both ask by the same
  words, so a place is looked at once, and two rows at one place get two different photos of it. A hotel's deadline
  ("Free cancellation ends") carries that hotel's photo. A row about getting somewhere (a flight, a shuttle, a train)
  names no place and has none. A place whose photos the check turned down has none: another restaurant's picture
  beside "Dinner" would be untrue. While a place the phone knows nothing of is being asked for, its row keeps the
  photo's room, so the row's words don't re-wrap when the photo comes; a row that turns out to have none gives the
  room back. What the phone already keeps is drawn in the first frame; a place it doesn't know
  yet is asked of Wander once.

---

## 17. Help, Settings, History, People, Profile

### 17.1 First-time help

- **Face ID's card, and the Home Screen steps that wait for it** (Batch 160): "Not now" on Home's Face ID card holds
  for 12 hours. The card comes back on a later visit, three offers in all; after that Settings has it. (It had gone for
  good at the first "Not now", and the Home Screen steps with it.) A "Not now" from before Batch 160 stays final.
  Settings' "Face ID isn't set up on this phone yet" changes to "Face ID is on for this phone" the moment it is set up
  on that screen. On a plan trip, Help's Quick Start names Convert and says how Wander gets on the Home Screen, "What's
  next" says the maroon button comes on a day with times, and a section "WanderMints" says what one is and where they
  are kept. Settings' line under My WanderMints reads "Every one so far on this trip".
- **The welcome card** on Home (first open): "Hi Julie. This is Larisa's plan for the trip, day by day, on your phone.
  Want a quick look at the buttons along the bottom? Seven short steps." The count is the tour's own: five, six or seven.
  ("There's nothing to set up" went in Batch 156: a new person read it on the visit after the Face ID card had asked
  them to set something up.) It comes up just above the tab bar, so nothing moves.
- **Show me around, Home's step on a plan trip** (Batch 159, Dec 8 2026): "Home opens on what matters now. Before the
  trip, that's your first day. Once you're traveling, it's today and where you sleep tonight. Below that is a calendar
  of the whole trip. Tap any day to see its plan." Her Guide's trip keeps "Today at a glance: what's coming up, where
  you sleep tonight, and any deadlines. …". Help's phrases section on a plan trip names "Excuse me" and "How much?",
  two phrases every country's card has ("Check, please" is on her Guide's Japanese card alone).
- **Show me around**: five short steps, seven when Convert and the 日 are on the bar, one for each button along the
  bottom in the bar's order (Home, Today, Notes, Scout, Budget, Convert, Phrases). Today's step adds "During the trip, a maroon button
  just above the bar says what's next and takes you to it, with the way there." (Dec 4 2026, when Next left the bar). On a plan trip it reads "During the trip, on a day with
  times, a maroon button…" (Batch 160: a Backroads morning has no times, so no button until the evening). The screen dims, the
  button stays lit (in its own rounded slot's shape, inside the glass capsule, since batch 116), and a sentence or
  two says what it's for, with Back, Next and Skip. Starting it puts Scout away completely, the panel and the slim bar.
  On a plan trip, Next says its buttons open Google Maps, Budget says families and that, once a payment is in, the button shows the
  initials of the family whose turn it is, and Phrases says the language of the country you're in. Nothing starts on its own. Ken
  (Oct 4): "I'd like it offered at least 3x with Yes, Next time, No Thanks". Offered up to three times: "Show me around",
  "Next time" (back on a visit at least 12 hours later), "No thanks"; the third says it's the last and that it's always in
  Settings. The answer is kept per person on Wander. Also in Settings and at the top of How Wander works.
- **One-time tips in Scout**, each shown once: under the first answer with Sources, and the paperclip tip.
- **How Wander works** describes Wander as it is now, entry by entry, with "A New Phone, or Someone New" last. Ken (Oct
  13): "They are in now and can't read it unless they are in already!"
- **One floating ask on the screen at a time** (Batch 223, Dec 18 and 19 2026). The leaving card, Face ID, the Home
  Screen steps, the tour's offer, a WanderMint and the evening question or nightly offer never share the screen: each
  shows only while it holds the visit (lib/visitAsks.ts takeVisitAsk). The Home Screen steps now take the visit as
  Face ID's next step; they had shown in iPhone Safari beside whatever else asked. The tour's offer, handed the visit
  by Face ID's "Not now", comes one second later rather than in the same place at once. A planner's alert outranks
  them all: while it shows, every floating ask is hidden in place, so nothing moves, and comes back 0.7 s after the
  alert goes; a WanderMint under it is not counted as seen. When the last alert is answered ("Got it", "Remind me",
  "Tell Scout"), the visit goes to the tour's offer while one is owed, else to the day's WanderMint, after the next
  change of screen or 20 seconds. The evening question's "Not tonight" and the nightly offer's answers hand it on the
  same way (they handed it to the tour alone, so with no tour owed no WanderMint came that visit). Each floating ask
  carries data-floating-ask (index.css). Tests: tests/visit-asks-phone.test.ts.
- **One ask per visit**, in order: the leaving card, then Face ID, then the tour. A WanderMint waits while the Face ID
  card or the welcome is up (§26). An answer to "Scout asks" (the nightly question's Yes, No or "Ask me again tomorrow"; the
  evening question's "Not tonight") hands the rest of the visit to the tour's offer, and the day's WanderMint follows
  the tour's answer (Batch 165: a new person's first open during the trip met "Scout asks" and nothing else that visit).
- **A new person is offered the tour on the first visit** (Batch 162, Dec 9 2026). The first visit went to the Face ID
  card and then to the day's WanderMint, so "Show me around" was met only on a second open the same day. Now the offer
  follows the setup cards in that visit: at once after "Not now" on Face ID; after "Not now" on the Home Screen card
  when Face ID was set up; on the Home Screen app's first open when that card was left unanswered. The day's
  WanderMint waits until the offer has been answered once ("Show me around", "Next time" and "No thanks" each count)
  and stays away while the tour's steps are up. The wait ends by itself 20 minutes after that phone first held a mint
  back, so an offer that never comes loses no mint (lib/visitAsks.ts `passVisitAsk`, lib/tourOffer.ts `mintWaits`).
  An offer Wander was closed on, no button tapped, is still open on that phone for 12 hours: it is back on the next
  opening, counted once, and the mint waits for it inside the same 20 minutes (`offerLeftOpen`). On a day's first
  open the mint comes first and an offer that is owed follows it in the same visit (EggCard `passVisitAsk("egg",
  "tour")`), so someone who opens Wander once a day still meets all three offers.

### 17.2 Settings

Where Wander's plan comes from (her Guide's copy and Ken's rail sheet, with read times); Face ID on this phone; Notes
(Tidy my dictation, trip stories); Show me around; "Tell Ken about Wander" (or, for Ken, "About Wander, from the
others"); Ideas for Wander (members); People; "A short story each day" (on a trip that has them: a switch, on until
"Want these to stop?" or this switch turns it off; §26); sign out. No sync controls: Wander can't write to any sheet.

### 17.3 History and Recent activity

History is "What's changed in Wander": what people did in Wander, said in plain words ("You added a maybe — …", "switched
'Lunch' to …"), including shared notes, Scout's additions and to-dos, with "Bring back" where it applies. A private note
never appears; a note taken back takes its words out of the history. Home's Recent activity is its short form (§2.1).

**A line about a paper that is its owner's alone** (Batch 162, Dec 9 2026) is shown to its owner and to whoever wrote
the line, and pops no notice on anyone's screen. Home had shown "Ken added a ticket document for Larisa" to everyone, for
a ticket only Larisa sees. A paper shared later shows its line to all. What a paper's line saved of the paper (a booking
reference, a passport's number) never leaves the server (services/logLines.ts `logLinesNotFor`, `withoutPaperStates`).

### 17.4 Profile: travel documents

Each person can keep travel documents in their Profile. Passport, visa and insurance details open with Face ID or a
PIN, and no one else ever sees them; the group sees only that you have one. The words above the list are three short
lines, and a kind with nothing kept shows only its name and "+ Add" (Batch 196; Ken, Dec 13 2026: "It starts clean, but
it seems to get quite messy and wordy in my version… make sure that what is visible is clear and convenient (ie,
obvious UI and few keystrokes) when needed"). Each kept document is one short row (Batch 198, Dec 14 2026;
lib/docFields.ts `docLine`): its name, the one fact a desk or counter asks for (a ticket's reference number, a
passport's, visa's or frequent-flyer number, a policy number, an "Other" entry's value) with **Copy**, and **More**. A
long value shows two lines until More. Behind More: each other fact once (a day as "December 14, 2026", what Scout kept
under its own name in plain words, notes last), who can see it, **Edit** and **Remove** (which asks first). Tickets
are listed in the order they're flown; one with no day is last. A picture of the passport's main page and a visa from a picture are kept
here too (§9.6.1). For anyone with a border still ahead, "Walk me through my travel papers ›" opens the walk-through
of the passport's picture and each border's papers (§9.6.1, Batch 200). Other documents can be shared with the
trip or kept to yourself (the "who can see this" switch). Scout never reveals passport, visa or insurance details; it
says they're locked and that the vault in Profile opens with Face ID or PIN. On a trip built from a plan (Dec 13 2026),
when Scout reads someone's own locked paper, its answer carries "🔐 Show my passport" (or visa, or travel insurance):
a tap opens "Your passport" above Scout, Face ID or the PIN opens it there, from the vault's own read, and Done closes
it. The details never pass through Scout, a second tap asks again, and the button is there again on a reopened
conversation. Someone else's locked paper is "only that person can open it", with no button. A wrong PIN says "Wrong
PIN" and never signs the person out. A read the vault opened is never kept by the phone's offline copy. A planner can
reset someone's PIN, which clears only the PIN. A ticket Scout keeps on a trip built from a plan starts as its owner's alone (§7.9, Dec 9 2026).

---

## 18. Whose It Is, and Which Clock

### 18.1 Whose a line is

Every line says whose it is when it isn't everyone's. Her names, her initials ("KL day trip"), a booking's name, who
slept in a room, and a picture's grouping all count; nothing else. A line naming you is never "the others'". Someone
else's to-do is off your day and Home (Ken still sees all). A question in her Guide is "for you" only when it is.

### 18.2 Today, for each person

"Today" for a person is the date where the plan has them, from their scheduled landing until their flight home: Japan's
date on the October trip; on a trip through several countries, the date on the clock of their latest landing. Before
that it is the phone's own date. The server's "today" (Scout's, the notices') is the first day of the trip whose own
clock reads its own date (§22.2): on Dec 14 in California it is Dec 14 until California's midnight (Dec 1 2026). Once
the trip's last day is past, the Today tab opens that last day (Nov 15; it opened the current date: "This date isn't part of the trip", a dead end). A date outside
a plan trip that one of the plan's dates to keep in mind falls on (a hotel's free cancellation that ended before the
trip began) says that sentence and then the date itself: what it is, whose it is, what it means now, and the plan's
own words, since its row on the whole-trip page opens that page (Dec 3 2026; pages/DayPage.tsx). A free cancellation
the plan gives as "before <date>" with no time zone ends with the day before, on the hotel's own clock, and its line
says so; the amount charged afterwards is never shown. Before the trip's first day, the Today tab opens
that first day (Nov 22 2026, for the same reason). The Today tab takes its date from this rule (Nov 22 2026: it had
always opened Japan's date, which from 10 PM in Vietnam and Cambodia is tomorrow; components/BottomNav.tsx). For someone
on part of a plan trip the Today tab keeps to their own days (§22.3): their first day before they join, their last day
once it is past (Nov 30 2026).

A finished trip isn't looked at again in the background: no refresh of its places' opening hours on app open (for
someone whose trips are all over), no week-old re-check of a stop's photos by Google and Claude, and each city keeps
the photo it had. A stop never looked at is still looked at once (Nov 15; Ken: "they don't need to update"). Before that, on a Japan date
you're still at home, a day screen says so at the top ("You're still at home", with your take-off time) and "The rest of
this day is the others' plan." Notes doesn't call a city "where you are", and Maybes doesn't call it "today", before you
land. The flight that decides it is your first flight of your own with a take-off time; once a landing or a check-in
of yours is on an earlier date, that flight is a later one, never the one out from home, and no day says you're still at
home (Batch 253, Dec 26 2026: a traveler whose arrival is a landing alone and whose other flights are shared read "you're
still at home" on every day before their flight home). A note or a to-do naming you, or a line for everyone, doesn't
count as being there (lib/guideDisplay.ts homeOnJapanDate).

### 18.3 Where the others are

On Home before you've arrived, "Right now in Japan" says where the others really are, by the schedule and their booked
trains: "Ken & Larisa haven't left home yet — they're due to land at …", "should be in the air…", "landed at … by the
schedule, and are on their way to … — due there about 7:05 PM", "the others are in Nagoya now" once the day's booked
train has arrived, "the others travel from Nagoya to Tokyo today". A landing is a party's arrival only when no hotel of
theirs starts before it, so a flight in the middle of the trip is never read as leaving home. A party that lands and flies
on with no landing line for the second flight stays "landed at … and are on their way to …" until their hotel's day
(Nov 30 2026).

### 18.4 Flights, by their schedule

Wander can't see a real flight, only its timetable, and says so. Before take-off: "Takes off from San Francisco (SFO)
Tue, Oct 13, 12:00 PM California time — that's Wed 4:00 AM Japan time". In the air: "Should be in the air now — due to
… land at 3:00 PM". After: "Was due to land at 3:00 PM; a delay wouldn't show here", for 12 hours,
then "landed". Under a landing's own row (Home, a day) the line never says the row's time again (Batch 241 round three): before the
landing with no take-off line it is not drawn, in the air it reads "Should be in the air now, by the schedule", after it
"A delay wouldn't show here". A phone on another clock still reads the time on the trip's clock and its own. Your own landing: "Your flight was due to land at … (Tue 11:00 PM your time)."
Where a flight has one line (the Now button, Home's Tomorrow, a day's "Tomorrow starts") it is its number and towns,
"VN 247 · Hanoi Noi Bai → Ho Chi Minh City": codes and terminals are on its own card. A landing line sets the airport
apart from the day, "Lands at Ho Chi Minh City (SGN), Terminal 3 · Fri, Dec 18, 12:45 PM Vietnam time". The plan's
words about the planner's own sheet or notes read "your sheet" to that person only (Batch 204).
A landing row read by someone else names its people, and one named person "lands": "Julie lands at Hanoi Noi Bai
(HAN) · …", then "Julie was due to land at …". A row naming several keeps "land" and "were due to land"
(Batch 215c, Dec 19 2026; it read "Julie land at"). The landing card a follower reads takes the same rule (§27; one
helper, lib/guideDisplay.ts landVerb).

**A flight sold under one airline's number and flown by another** (Batch 199, Dec 14 2026). The plan's line says so in
words: "DL 7807, operated by Korean Air as KE 447", or "operated by Korean Air" when no paper gives the second number.
The title keeps the booked number. Home's flight line adds "Operated by Korean Air as KE 447" above "Lands at …", so
the counter to walk to and the number on the airport's boards are both there; the day page's connection sentence says
"Your next flight, DL 7807 (Korean Air KE 447) to …"; the officer's card leads with the flown number (§9.6.1). One
reader finds it (lib/guideDisplay.ts operatedBy), in the plan's words and in her sheet's "(operated by Korean Air)".
A second number enters the plan only from a paper that prints it.

### 18.5 Clocks

On a phone not on Japan time, every time says "Japan time", and a time on another clock says whose ("12:00 PM California
time"). Every countdown, Next, Now and faded past line measures now on the clock its time is on. A time on another clock
is placed in the day by when it happens. "Tonight" means tonight: another day's screen heads its sleeping section "The
night of Wed, Oct 14". "As Wander last read it" is in Japan time on every phone.

---

## 19. Privacy

- **People's own travel numbers stay out of Wander** (Oct 4). Known Traveler, Redress, eTicket, frequent-flyer and
  passport numbers and birth dates: the number goes, the label stays ("KTN [left out by Wander]"); in a record carrying
  one, its phone, email and total go too. A picture holding them isn't shown: "Wander keeps this one to Larisa's sheet —
  it has people's own travel numbers on it." The server won't send it to a phone at all. Every new copy of her Guide is
  cleaned the same way.
- **Personal contacts**: personal email addresses and US phone numbers in her tabs are left out. A hotel's or
  restaurant's own address and Japanese numbers stay.
- **Cards** by their last four digits only ("[card ending 1234]"); a transit card's full ID is left out.
- **The vault**: passport, visa and insurance details open with Face ID or PIN (§17.4).
- **Notes** are private by default and shared per note (§9.5). Papers are seen by whoever kept them, and Ken's and
  Larisa's by each other, unless its keeper chooses Just me or Everyone (§9.6).
- **Location** is sent only with a question that needs it and never stored (§7.7).
- **Signals** for the Tell Ken offer are added up on the phone and never sent or kept (§13).
- **Your own photos** (§3.8) are a new kind of personal data, kept with Ken's yes (Oct 15). They're private by
  default. Nobody else ever sees a photo its taker hasn't shared:
  - the photo lists the phone keeps are each person's own and go at sign-out, so on a shared phone one person never
    sees another's "just you" photos; a list is tied to the sign-in that asked for it and dropped if someone else is
    signed in when it lands;
  - each picture link is made for one person, and the server checks every time that the photo is still theirs or still
    shared, so a photo made private or deleted stops showing at once;
  - the phone asks again before showing a saved copy (the saved copy is only for no signal at all), the service worker
    drops its copy when the answer is "not there" and never saves the photo lists, and the phone's copies of photos no
    longer in your lists go after each fresh list;
  - someone else's photo shows only once its picture has come, never as a name and caption over black; a picture that's
    gone hides rather than show a broken tile.
- **What each couple paid, and for what**, is shared with all four (Who pays next, §9.9). A new kind of shared data,
  approved by Ken on Oct 15.
- **Any new kind of personal data** (location, photos, documents) is Ken's call, raised in one line before it's built
  (CLAUDE.md §7).
- **This repo is public**: no ids, links, keys, booking codes or people's personal details here (CLAUDE.md). They live in
  trip-data (not in git) or private memory. A git hook blocks commits that add them.

---

## 20. How It's Built (Changes to Part I §4 and §6)

### 20.1 Stack

As in Part I §4: React 19 with TypeScript, Vite and Tailwind; Node with Express 5 and TypeScript; Prisma on Neon
PostgreSQL; one Railway service, with Express serving the built front end. Changes since March:
- **Sign-in**: Face ID passkeys (WebAuthn), with personal invite links as the way in. Access codes are gone.
- **Scout**: Anthropic's API, an Opus model, with citations (for Sources), built-in web search and fetch, prompt caching
  and keep-warm.
- **Her Guide**: snapshot .xlsx copies Ken provides, read on the server; pictures read by AI. Ken's rail sheet: the Google
  Sheets API, read-only.
- **Weather**: Open-Meteo (forecast and several models; for Scout on a plan trip, its place search and its archive of
  past years too, §25); Japan's weather agency for the storm watch.
- **Places and photos**: Google Maps on Home; Google Places for city photos, stop photos, opening hours and "near me";
  Google Maps links for every map link and direction (her Apple Maps guides stay Apple's). The travelers' own photos are
  stored by Wander.
- **The phone**: a service worker for the offline copy and updates; Web Push for Scout's and Tell Ken's buzz; the
  phone's own speech recognition (one microphone for the app) and voice for Read aloud.
- Part I's ratings services, capture pipeline and spatial canvas aren't part of the trip product (§21).

### 20.2 What Wander keeps beside her Guide

Her Guide is a layer Wander replaces with each good copy: snapshots, Guide items (each with its cells and time text), and
Guide pictures. Everything people add lives apart from it and survives every re-read: plans for a day and picks, maybes
and their marks and removals, notes on ideas, trip notes, papers, phrases and each person's order and removals, to-dos
added in Wander and the done marks on hers (keyed to stable places in her list), Ideas for Wander, Tell Ken messages, payments for Who pays next (and a trip of families' list of people, §24.1),
the travelers' own photos and their captions, push subscriptions, the conversation with Scout and each answer's sources, place photos, Wander's place notes, and other
sources (Ken's rail sheet and its copies, Backroads' itinerary, her maps).

### 20.3 How it's checked

rules/engineering.md holds the deploy path (a backup, any schema change first, merge to main, the functional suite and a
walk on production), the type-check baselines, the backend suite rules, Playwright on its own headless shell, chaos
tests for anything that changes data (Scout's tools above all), timing bars, the iPhone rules, and the React hooks
check. Screens and plumbing are tested on synthetic data with Scout stubbed; real Scout calls check only Scout's own
answers. Ken (Sep 28 2026): "You're authorized to deploy Wander to production whenever ready."

---

## 21. What Became of the March Design

Part I was written in March 2026 for a planning tool: capture, a map-centred canvas, ratings, and promoting experiences
into days. From March to early April it grew planning boards, group decisions and votes, imports, a trip story, travel
advisories, and two-way sync with Larisa's sheet. The changelog's March and April entries marked "SPEC UPDATE NEEDED"
describe those. On Sep 27 Wander became a front end to her Guide. What happened to each:

- **Withdrawn or replaced**: two-way sheet sync and every write to a sheet (Sep 27); the spatial canvas, axes,
  selector strip, three-tier markers, travel geometry overlay and promotion (the trip map on Home is what remains, and
  Ken, Oct 3: "stop the map"); capture by paste or drop on Home and Plan (now Scout takes any file, §7.6); the Plan tab
  and planning board (now Maybes, whose address the old Plan address opens); trip creation and itinerary import (trips
  come from her Guide; "+ Plan a new trip" is gone); group decisions, votes and "happy with any" (choices in a block,
  §3.4, and I'm in, §8); ratings badges; the daily greeting, next-up overlay, interest quiz and evening sheet (nothing
  pops up uninvited, Sep 28); the old phrase card's "no Japanese characters" (§10); voice auto-send (Oct 1); the
  train-status scraper (§5.7); the "learnings" (§7.9); the April trips' placeholder data (Ken, Sep 27:
  "No need to worry about keeping existing data in Wander… That data was placeholder data to learn how to create an
  effective Wander.").
- **Kept, in a new form**: the phrase card (§10); the change log, as History (§17.3); travel documents and the vault
  (§17.4); invite links and trip members (§14); offline caching (§15); city photos (§16); the Now screen, as Next (§2.4);
  Scout, with the rules in §7; the trip story, as the days lived (§9.8).
- **Waiting on Ken**: split days as a designed feature, a native app, Scout streaming,
  "Team Fun" (CLAUDE.md §6 and memory). Never bring back the travelerProfiles nudges: they invent facts. More than one
  trip is built (§14.3, §22).

---

## 22. A Trip Built from a Plan

Japan's trip comes from Larisa's Guide, a sheet. A trip can also come from a plan Wander keeps itself, written from
what the organizers hand over (a tour company's itinerary, Larisa's notes). December 2026's trip, Vietnam, Cambodia
and Japan, is the first. Ken (Nov 16): Larisa must not change her process. Every rule of §1.3 holds; this section says
what differs. Japan's trip reads exactly as it did.

### 22.1 Where the plan comes from

- Ken writes the plan with Claude from the sources and it is put into Wander by a private tool, never by a screen. A
  written plan is checked whole first; a problem is refused in plain words and nothing is written. Writing the same
  plan twice changes nothing.
- A plan's lines are kept apart from a Guide's: a new Guide copy never removes them, and a Guide copy is refused for a
  trip whose plan is Wander's own.
- Each fact names its source by the source's own name ("From Backroads' itinerary", "From Larisa's notes"; to Larisa,
  "From your notes"). Ken (Nov 16): a fact read from Larisa's notes or sheet shows as from Larisa. There is no "open in
  her Guide", tab or cell on a plan trip; the freshness line reads "The plan was last updated <date>.", the date of the
  plan tool's last run that changed anything (a run with 0 changes leaves it; Dec 1 2026).
- What a source marks as not booked or not confirmed is never a plan line (§22.4).
- A hotel's phone is written so that a tap dials it from abroad (Dec 1 2026). When the plan tool is sure of the country
  (Vietnam, Japan, Cambodia) it writes "+" and the digits: bare digits that begin with the country's code, a leading 0
  that takes the code, and "(0)" after a code dropped when the number then checks. A number written with "+" stays as
  written. A number it is not sure of stays as written and has no link, never a guess.
- The words on every screen say "the plan" where a sheet trip says her Guide. Help has a plan version. A plan trip has
  no "Tell Larisa" button and no leaving card.
- A plan has no guide owner, so a line in the first person ("our", "we", "your") is printed as written, with no
  "Larisa's words" label.
- A stay the plan marks "Everyone" is shown as Everyone's: Home's "Tonight" and a day's sleeping section take the
  plan's own word for who sleeps where. A stay marked for one family is that family's.
- **A tentative stay says so beside the hotel's name** (Dec 3 2026). Ken, on a family's nights the sheet names with
  no booking yet: "please put tentative next to the name". The plan marks the stay `tentative`. A small amber
  "Tentative" tag follows the name on the night's card, the whole-trip page and Home's "Tonight" line (a screen
  reader hears "name, Tentative"); that stay's check-in and check-out lines end "(tentative)", and so does its name in the
  text "Send this day" sends. When two families booked the hotel and only one booking is tentative, the sent text
  says whose: "(tentative for …)" with that family's names (Dec 3 2026); when a tentative booking has no names, "(one booking tentative)" or "(some bookings tentative)". The hotel's name is never changed. Scout is told the stay is tentative and to say so whenever it gives it. Take the mark off in the
  plan and every one of these goes.
- **One hotel, several bookings: one row and one card** (Batch 213, Dec 17 2026; the day screen's "Each fact once").
  When two or more bookings at one hotel check in on the same day, or check out on the same day, the day's list,
  Today and Home show ONE row for it. The row is the reader's own when one of the bookings is theirs; otherwise the
  first booking's, with its people's names in front as before. Under its title, in sight without opening it, one line
  names the other bookings: "Also checking out: …" or "Also checking in: …", parties set apart by semicolons, and
  "(tentative)" after the party whose booking is tentative. The row's own title ends "(tentative)" only when the
  reader's own booking is. A booking that arrives on another day keeps its own row on that day, with its people's
  names in front. The night's card is one card for each hotel: the hotel's name once, then a line for each booking
  (its people, its dates and nights, its check-in time on the day it arrives, its confirmation), the reader's own
  booking first, then the address, phone and map links once. The amber "Tentative" tag follows the hotel's name when
  every booking there is tentative, and follows the party's names when only theirs is.
- **A city with no hotel chosen yet** (Dec 4 2026). When the plan has people in a city for some nights and no hotel is
  chosen, the plan holds an "open" stay: the city, the people and the nights, with no name. Wander makes no hotel of it:
  no check-in or check-out line, no photo, no Maps link. The night's card on each of those days reads "Ho Chi Minh City,
  hotel not chosen yet" with the people's names, and "Tonight" on Home and on the day says the same to them. A booking
  that still covers the same night for the same people stays on the card as booked, under "The plan lists more than one
  place for tonight. It is still being worked out." ("that night" on any day but today). Two families in two hotels
  never get that sentence, and neither does a night on a plane beside a booking; and it is said only to the people
  whose night it is (the others see the cards, without the sentence). The whole-trip page's "Sleep:" line leads with
  the same words, naming the people when the night isn't yours (always on the laptop table). The day's small "Hanoi →
  Ho Chi Minh City" under the date follows those people: it shows on the day they travel there and the day they travel
  back, from the day before's city, and a booking that ends in the city they left draws no arrow on a later day.
  Everyone else's arrow comes from the hotel checked out of, as before. Such a night is a night in that city:
  the day's title names the city (never "On the way to"), the day's forecast is for it, and the next morning's forecast
  starts there. Scout is told the city, the people and each night, never names a hotel there for them, and says a
  booking that covers one of those nights is still in the plan as booked. When the plan names the hotel, the open stay
  becomes a stay and all of this goes.
- **A line of a hand-written day can be for some of the people** (Dec 4 2026): "Travel back to Hanoi" is for the two
  who went; the day's other lines stay for no one in particular.
- **A line of the plan can carry its own place** (Batch 164, Dec 9 2026). Her line "Collect luggage at hotel" keeps
  her words; opened, it names the hotel and its street, and its Maps link goes there. Without it the link searched
  for the word "hotel". What a source says of how a tour was booked ("booked on Viator") is on the line itself,
  never under it where it is out of sight until the line is opened. A sight named in a timed line of hers carries
  its place the same way (Dec 10 2026), so the row has a Maps link to it; a line that names no one place ("Lunch at
  a café or Vietnamese restaurant") has none.
- **A booked tour with no pick-up time says so** (Dec 10 2026). When her sheet names a tour as booked and gives no
  pick-up time or place, the day's summary says the plan has none and where to look ("Look in the Viator booking.").
  Wander never works one out.
- **A day's summary and its arrow are each person's own** (Dec 9 2026). A summary written about some of the people
  ("Fly from Ho Chi Minh City at 7:00 pm; land in Hanoi at 9:10 pm.", Ken's and Larisa's flight) reaches only them;
  one with no names, or for "Everyone", reaches all. The day's small "A → B" starts from the hotel the reader slept in
  the night before, so a morning two people check out is not the day's journey for the others. The four who land in
  Hanoi on Dec 20 had read both as their own day. Other people's rows stay on the day under their names ("Ken &
  Larisa · " and their flight), as everywhere (daySummaries `summaryIsFor`, DayPage `leftToday`). Japan's trip is unchanged.
- **Two families in one hotel are one place.** Their stays are kept apart, each with its own nights and people. A
  morning both leave reads "Check out · X" once, never "X or X (the plan lists both)". One family's free
  cancellation date and confirmation are never shown under the other's stay.
- Whole trip's "Flights and trains" lists the plan's flights (its travel lines titled "Flight …") and its trains.
- A day with a summary and no lines says the plan "has no times set for this day"; with neither, "has nothing set for
  this day".
- A hotel check-in with no time sits in the day where the day reaches the hotel: after the last line that names the
  hotel, else before the day's first dinner, else last.
- A flight with no time that the day's own lines already name ("Flight to Hué, 1 hour") is that line, listed once; the
  airline and the plan's note open under it. A flight line wears the plane, a shuttle the van.
- A guided day starts where its people meet: when a meeting is the day's first line with a time, that itinerary's lines
  with no time follow it (Dec 25: check out, "10:30 AM Meet the Backroads leaders", the day's walks, the check-in,
  dinner). On the day you land, lines with no time follow your landing, whichever of the plan's groups names you.
- A plan trip's day is in the order it is lived (Nov 30 2026). Check-outs come first. The day's lines with no time keep the
  plan's order and the lines with a time go by the clock. On a day written by hand, where some of its own lines have a
  time and some have none ("1pm Tầm Vị, Christmas shopping night"), a line with no time follows the timed line written
  before it; a line written before every timed line still opens the day (Dec 4 2026), except on a person's own first
  day, where it comes after the flight that brings them (Batch 169: one person's Dec 23 listed the aquarium above his
  9:10 AM flight from Seoul, and folded it under "Earlier today" half an hour after he landed). The evening starts at the first line with no time that is a
  dinner or a meal other than breakfast, brunch or lunch, and runs to the end. A to-do with a last day and no time is last of
  all and never starts the evening. A check-in goes after the last flight, train or travel line of the same people that day,
  when that ride is later than the check-in's own time or the check-in has none; its time then reads "On arrival" ("After
  landing" after a flight) with "Rooms are ready from 3:00 PM." under it, never "from 3:00 PM" under a 7:05 PM train (Dec 4
  2026, Jan 7). Without a ride it stays where the plan puts it, except that a check-in with no time is lived before the
  evening's lines with no time. A dinner or evening line with no time written after the day's last timed line stays in
  the evening, after the check-in (Dec 22 2026, Backroads' app days: Dec 30 reads the 11:30 shuttle, the flight, the
  check-in, then dinner). A to-do that ends with its day (from 11 PM on its own clock, like a free cancellation until
  11:59 PM in Tokyo) and after the day's last timed line comes after the evening's lines, before the to-dos with no time;
  an earlier hour keeps its place. Wherever a timed line is drawn, the lines written after it come with it, and every
  row the day is given is drawn exactly once. Today after 6 PM, with nothing timed left, the day's lines
  with no time read as past (quieter), except dinner and evening lines, check-ins and to-dos (Dec 4 2026: Backroads'
  morning lines read as ahead at 9:30 PM). A leg by bus, boat or car leads with how it goes when its words don't say so
  ("Bus · Prince Hotel East → Nagano Station"). A plan added in Wander goes before the first later line with a time, else before the evening, else last. What is behind
  you, and what Next lists, are in §2.4 and §3.4.

### 22.2 A day's own country and clock

The trip crosses Vietnam, Cambodia and Japan and is flown through Seoul and Bangkok.

- A day's clock is its own, else its city's, else the trip's; its country is its own, else its city's (§6.4). Only the
  first day carries its own: it is lived at home in California and in the air (Dec 1 2026). Times say their clock in words
  when it isn't the phone's ("10:30 AM Vietnam time"). A landing is said on the landing's clock; "today" is the date on
  the clock of where the plan has the person. On the server it is the first day whose own clock reads its own date, so
  Dec 14 lasts until midnight in California. Before the trip it is the date on the first day's clock, after it the
  date on the last day's.
- **A day lived away from its town** (the first day) has nothing of the town's: no forecast (§6.2), map searches and
  directions in its own country, "On this date" with no country, "Right now in the United States" for the others, no
  evening question or notification (§9.1), and Budget's amount opens on dollars. Receipts are read with the day's country
  and no money.
- Map links and place searches end in the day's country; a hotel's end in its own city's country.
- The first day is the day you leave home. Before your first bed of the trip a night in the air is headed "On the way
  to <city>"; a later night in the air keeps the city you woke in (Jan 1 reads "Siem Reap"). The night shows the one
  flight that lands tomorrow.
- Before the trip, Next shows the first day with the flight you leave on: its time on its own clock, where and when it
  lands, its source, and "See the day ›".
- The whole trip names each hotel once a night. On the phone a hotel that isn't yours that night says whose it is
  ("Sleep: <hotel> (<their name>)"); the laptop table always says whose.
- A change of planes: the landing card names the next flight from that airport and when it leaves. The way to the hotel
  is asked from the last airport of the day, and only on the day that flight lands. Every "is it past?" on a landing
  asks the landing's own clock (Dec 1 2026): Seoul's 5:40 PM landing is past at 5:40 PM in Korea, not later by Vietnam's
  clock. Once the last flight has left, the card is about its landing ("You land at Hanoi's airport at 9:45 PM Vietnam
  time today.", then "Your flight was due to land at … .") until three hours past it, and Home's way to
  the hotel is from that airport until four hours past it. "(… your time)" is left off a time on the phone's own clock.
  Home's flight line "Should be in the air" ends 30 minutes past the scheduled landing, and for those 30 minutes it
  reads "Should have landed" (Batch 203).
- A flight's "Takes off" time on a second clock shows only when the flight's clock and the day's clock differ, and
  (Batch 201, Dec 14 2026) only on a phone that is on the day's clock. A phone on a third clock gets the flight's own
  clock alone: someone still in California read their Seoul take-off again in Vietnam time, a clock they were not on.
  Clocks are compared by their hours from UTC, never by name (a phone may call Vietnam's "Asia/Saigon").
- A flight row for someone else on another clock always says whose clock: the same hours with the zone's words ("10:05
  PM Thailand time") when both places are on the same offset from UTC, otherwise the time on the day's clock with its
  weekday and zone words ("Tue 2:45 AM Vietnam time").
- A line such as "Flight to Hué" counts as getting you to Hué: city names match without accents and at any length.
- The sunset on a day is worked out on the day's own clock (§3.7).
- Under a place, Walk and Taxi open Google Maps. Train is offered in Japan only.
- Walk and Taxi are offered only for a place in the city you are in today. A day that is not today offers Maps only. On
  today, the lines after your last ride before your first check-in that is not behind you, and the hotel, offer Maps only.
- The phrase card opens on the country you're in today, its countries in the order the trip visits them. The bar's
  button reads "Phrases".
- **A day that crosses a border** (Dec 1 2026; Dec 30, Hoi An to Siem Reap) is found from the towns' own dates: the town
  reached today, the town before it left today, and their countries differ. Home's band names both towns all day. The
  phrase card and Convert open on the country left until 6 PM on the phone's clock, then on the country reached, and
  the other country is one tap away. Budget's amount hint and its entry sheet's first row follow the same rule, and a
  payment dated that day, written on a later day, opens on the country left. A night in the air that ends on the next
  day (Jan 1 to Jan 2) is no crossing: Cambodia's phrases and money last until the phone's date is Jan 2.
- Maybes has a tab for every city still ahead; "Next 2 days" shows once the trip has begun. *[Removed Dec 17 2026: §8.]*
- Japan's storm watch (§6.6) runs only on a plan trip's days in Japan.
- Every city of a plan trip is part of the trip, whatever its country: each has its arrival photo and its band photo
  (§16), its place on the Home map and its count in the story, which names no single country. (A sheet trip still leaves
  out the city it flies from.)
- A city's photo is checked against the days the trip is there, in that city's country (§16): snow suits Shiga Kogen in
  January and never Hanoi in December. It is a view taken outdoors, never a show on a stage or a museum's exhibit. Up
  to eight of the city's best-known sights are tried (§16 names the order); when none fits there is no photo. Japan's
  October trip keeps its own check, word for word.
- The plan may name the place a line's photo is of (Dec 1 2026): "Early shuttle to Angkor Wat; guided walk, 1½ hours"
  is searched as "Angkor Wat". The same check still decides whether Google's place is the one the line means. Three
  lines have one, each named from the tour's own itinerary headings: Hué's Royal Citadel, Ta Prohm and Angkor Wat. A
  walk that ends at a place, and a ride, are not that place and have none. Scout is not given these names.

### 22.3 Each person's days

A person's row on the trip can hold the days they are abroad. Trip notices skip a person outside their days. A message
to Ken (§13) is not a trip notice and reaches him at home.

A person's days are found one way everywhere (Nov 30 2026). Their membership's first and last day count where set, each
end on its own. Otherwise their row on the trip's list of people counts. Their row is the one with their whole name, else
the one row with their first name. When two rows share the first name and none has the whole name, there is no row and
nothing is guessed. A date on the list that is not YYYY-MM-DD counts as not set. The days are worked out each time they
are read and are never copied onto the membership at joining, so a change to the list reaches every later read. A trip with no list
and no days on its members (Japan) has no days of a person's own, and the trip's days are theirs.

The server gives the phone these days with the trip's status. On the phone an end counts only when it is a date inside the
trip. A flight or check-in of the person's own still decides their first day, the day they leave home, unless the
list's day is earlier (Batch 156, Dec 7 2026): then the list's day is their first, and Wander says it holds no flight of
theirs. With none, their
first day is the list's, and Home and Next say "You join the trip" (§2.1). Their last day is the list's when it is not
before their first day, else the trip's. A traveler's own last day may fall after everyone else's, and the trip then
runs to it: that day holds their flight home and the others read it under what the others do (Batch 253, Dec 26 2026).
The plan tool writes only the organizers' memberships, so such a last day sits on the list of people. Where a person's days are used:
- Home's before-trip card, "Welcome home", "Tonight" and "Tomorrow" (§2.1, §2.2), Next (§2.4), and the calendar (§2.1).
- The bar's Today tab (§18.2) and the offer to ask each night (§9.1).
- Trip notices (the first paragraph above) and the evening notification and question, which also skip the person's own
  last evening (§9.1).
- Samples, which end on the person's own first day (§22.4).
- The invitation page and People's add form (§14.2).
- The day page's words on a day outside a person's own, and on their last day (§2.4).
- The whole trip on one page, where each day's city is the person's own (§22.7).
The day page's arrows and every other day stay open to everyone.

### 22.4 Samples: what only Ken sees

*[Dec 17 2026: no sample maybes: §8.]*

Ken (Nov 16): "larisa sees what is real only and I see what is real plus clearly designated placeholder text or images
(e.g., grey/italic text; watermarked placeholders for "personal photos" ... or something like that)".

- A sample stands in an open slot so Ken can see how a full trip will look: a line in a part of a day, a day's summary,
  two maybes for a city, a note, a photo of the day. Every sample starts with a "Sample" pill and is grey italic inside
  a dashed outline; a sample picture is a grey panel with a SAMPLE band across it. A sample has no actions and no "Ask
  Scout". Tapping it says "A sample. Nothing is planned here yet."
- A leg a source has but hasn't confirmed shows to Ken the same way with a "Not confirmed" pill. Tapping it says "Not
  confirmed yet, so it isn't in the plan. From <source>."
- Only the person whose row on the trip asks for samples is handed any (Ken, on December). Nobody else's phone
  receives one.
- A real entry in a sample's slot removes the sample: a real timed line in that part of the day, a real summary, two
  real maybes in the city, the viewer's own note or photo that day. No sample shows once the viewer is abroad, from their
  own first day (§22.3).
- Samples reach nothing else: not Scout, a summary, a total, History, a notice, a sent day, an export, or the phone's
  saved copies. There are no sample expenses, so Budget is always real.
- Home and Next show no sample.
- A screen's empty line ("No maybes for Hanoi yet.", Notes' "Nothing here yet.") doesn't show beside samples.
- A "Not confirmed" leg never takes a sample's slot, and sorts by its own moment.

### 22.5 More than one trip

§14.3 holds. A person on Japan and December switches from the trip menu (tap the trip's name on Home); switching moves
only that person. Japan's screens are unchanged by December's being there.

A trip chosen on another device, or a phone that has just signed in: Home shows the trip the server has for that
person, and the bar (Convert, Phrases, who pays next) and Scout follow it in the same moment, exactly as after a
switch from the trip menu (Nov 22 2026; pages/TripOverview.tsx). An answer about a trip that is no longer the open one
changes nothing on screen: on a weak signal the phone's questions about its old trip can come back last, and the bar's
who-pays-next badge and Phrases stay with the trip on screen (components/BottomNav.tsx, components/PhraseCard.tsx).
On a slow connection the Phrases letter changes with the rest of the bar, from the countries the phone remembers for
the trip chosen, before the server answers (Nov 24 2026). A trip this phone has never opened has nothing remembered:
its first change waits for the server under "Finding your trip…".

### 22.6 Not yet on a plan trip

Budget for the families (§24) and Scout's weather and packing for every country of the trip (§25) came Nov 24 2026.
Still not on a plan trip: past years' weather on the day screens (Scout has it), and a flood or cyclone watch outside
Japan (Ken's to ask for).

---

### 22.7 A person's city on a day (Batch 155, Dec 7 2026)

One rule, on the phone (lib/cityFor.ts) and on the server (services/eggs.ts `cityFor`, read through services/cityFor.ts),
so every screen says the same. Batch 142 made Ho Chi Minh City the city of Dec 19–21 for the whole trip and corrected only
the night card; the eight who never go there were told they did, on the first screen they would see. In this order:
1. the city of an open night (no hotel chosen yet) that names them and covers that night;
2. the city of a stay that names them and covers that night (one naming them beats one for everyone);
3. on their last day, the night before, by 1 then 2;
4. inside their days with no night of their own (in the air): (a) the night before, by 1 then 2, when it is inside their
   days (they woke there: Jan 1 at Angkor Wat, flying that night, reads Siem Reap); (b) only otherwise their next night's
   city, by 1 then 2 (arriving: the four who fly out on Dec 20 read Hanoi);
5. the day's city.
Outside their days, the day's city, as before. Her Guide's trip (Japan) has no list of people, so nothing changes there.
Where it is read: the day's title, its band's colour and photo, its forecast, and "Play tomorrow" (§3.1, §3.7); Home's
before-trip headline, the Today band and tomorrow's place (§2.1, §2.2); the calendar's squares and their weather (§2.1,
§6.8); the map's stops (§2.3); the forecast's place when a person has no night of their own (§6.2); December's packing
weather and its towns (§25.2); the WanderMints' pools (§26). The night card puts the reader's own night first, then the
others' (§3.5); her Guide's trip keeps its order. Each hotel on the night card gives its stay beside who it is for:
"Tue, Dec 15 to Fri, Dec 18 · 3 nights" (Batch 201, Dec 14 2026: the dates were only inside the check-in row). A stay
with a date missing says nothing.
A day that leaves one town and reaches another names both, "Ho Chi Minh City → Hanoi", on Home's band and as the day's
title, for the people who moved (Batch 165: Dec 20 read "Hanoi" in large letters over a morning in Ho Chi Minh City). The
town left is the one whose hotel they check out of that day. A person who lands in the second town that day reads its
name alone. The whole trip on one page keeps the night's town.

### 22.8 A person's own cities and countries (Batch 157, Dec 8 2026)

A trip built from a plan, where people come and go: a screen that lists cities, countries or languages lists the
reader's own. A person's own cities are the cities of §22.7 across their own days (lib/cityFor.ts `ownCityIds`,
`ownCitiesOf`, `goesToJapan`; the server's services/cityFor.ts `personCountries`). When Wander can't tell (no copy of
the trip on the phone yet, a name the list doesn't have, days unknown, or nothing would be left) the whole list shows.
Her Guide's trip (Japan) has no list of people and keeps every city. Someone who goes everywhere sees everything.
- **Convert** (§23): the money of their own countries. Two countries is two segments; no yen for someone who flies home
  before Japan.
- **The phrase card** (§10): the languages of their own countries, in the order they reach them.
- **Maybes** (§8): a tab for each of their own cities still ahead; Home's line of news leaves out a city that isn't
  theirs. Maybes carries "‹ Back" above its title: back to the screen they came from, or Home when opened cold. *[Removed Dec 17 2026: §8.]*
- **Help** (§17.1): no "In Japan there is **Train** as well." and "When do we fly to Hué?" in place of "When do we land
  in Tokyo?" for someone who never reaches Japan. Home's words, for everyone on a plan trip: "Before the trip, that's
  your first day, and **See the day ›** opens its full page. Once you're traveling, it's today, where you sleep tonight,
  and tomorrow…". The phrase card's button is named as the card names it: **Edit/Reorder**.
- **The Log** (§17.3): a row saying another family's deadline was ticked is left out, as the day's page leaves that
  deadline out; the count beside the heading leaves those rows out too. When every row is someone else's: "Nothing
  about your part of the trip yet." On every trip, the reader's own rows take the verb "You" takes: "You are in on
  …", where the stored row says "<name> is in on …" (lib/changeWords.ts `yourRest`).
- **Budget** (§24): before two families are traveling, a reader whose own first day is later reads their own day,
  "Scout names who pays next from Fri, Dec 25, when you join the trip."; everyone else reads the day the families meet.
- **The invitation** (§14; Batch 158, Dec 8 2026). Ken: "Invitation: only countries the person visits on there own
  invitation." The first page's title is the countries of the invited person's own days ("You're invited to / Vietnam and
  Cambodia"), in place of the trip's whole name, and the box under it shows their own days alone ("December 20 – January
  1, 2027"), in place of the trip's dates with "Your days:" beneath. A link that is already theirs reads "This opens
  Vietnam and Cambodia (December 20 – January 1, 2027) on this phone." The message a planner sends from People names
  the same trip: "Hi Vera, here's your link to Vietnam and Cambodia in Wander. …" (the sheet's heading, read by the
  planner, keeps the trip's name). Someone on the whole trip reads all three countries and the trip's dates. GET
  /api/auth/join/:token, POST /api/people/:tripId/link and POST /api/people/:tripId/add return `countries`; empty for her
  Guide's trip or a name the list doesn't have, and then the title is the trip's name, with the trip's dates, "Your
  days:" and the count of cities as before.
- **Home, People and Budget** (Batch 162, Dec 9 2026). Home's title is the reader's own countries and the dates under
  it their own days ("Vietnam and Cambodia", "Dec 25, 2026 — Jan 1, 2027"); Ken and Larisa read all three and the
  trip's dates. People's line under its heading names the same for someone who doesn't plan the trip. Budget's add
  screen offers the moneys and country chips of the reader's own countries, and keeps any money a payment already
  uses. The trip menu's row for the trip says what Home's title says, the reader's own countries and days. The story
  keeps the trip's name and the trip's days: it holds every day lived, whoever was there (lib/cityFor.ts `ownTrip`).
- **The sign-in screen** names Japan ("Larisa's Japan Guide, on your phone") only on a phone whose last open trip was
  her Guide's. A phone that keeps no trip yet, which is every new person's first open of the Home Screen app, reads
  "The plan, on your phone" (lib/planTrip.ts `phoneHasOpenedATrip`).

## 23. Convert

Ken (Nov 22 2026): "Find an interesting small place to hide a currency calculator that looks at the country you're in
and automatically gives you a relatively up-to-date calculator going either direction. I'm thinking of something that is
subtle, similar to the way I used to think of the phrases icon." And of its rates: "do not have to be perfect to the
hour or even the day". Ken (Nov 24 2026): "Conversion should easily go both directions and make sure it is still the
most innovative design for doing conversion and expenses should use the same input panel to breed familiarity."

- **Where**: on the bottom bar between Budget and Phrases (Ken's order, Nov 25 2026; §1.4): a banknote's outline with
  the sign of the day's money in it (₫, ៛, ¥) and the word "Convert" under it. The sign is drawn in the app's own
  typeface; in the iPhone's serif face the ₫ was small and faint. One tap opens it. It shows on a trip with a country
  whose money Wander converts (Vietnam's dong, Cambodia's riel, Japan's yen) until the trip's last day is over. A
  finished trip's bar has no Convert.
- **The sheet** (Ken, Nov 25 2026: "convert is working. it still seems an amateurish look and feel. So now that it is
  working, review best practices for look and feel"): it rises from the bottom at the screen's full width, over the
  bar, with rounded top corners, a small grabber and the page dimmed behind it; on an iPad it is the bar's width. From
  the top: the countries and a round ✕, the two amounts, the rate, the banknotes, the country's one line, Split
  between, the keys. The keys are the last thing on it, so they sit in the same place whichever country is chosen.
  Nothing it did before Nov 25 changed; its look did.
- **The grabber works** (Batch 205; Ken, Dec 15 2026: "there is a standard iPhone user interface handle at the top of
  the window that does not seem to function to make the window smaller or to close it"). The sheet's head, its grabber
  and the row under it, pulls the sheet down under a finger. Let go 110 pt down, or after a quick flick of 40 pt or
  more, and the sheet closes as ✕ closes it. Let go sooner and it comes back up. A tap on a country or on ✕ is still a
  tap, and a slide sideways along the countries moves nothing. Budget's entry sheet (§24) has the same grabber and
  closes the same way, as its Cancel does. Where: hooks/useDragToClose.ts.
- **Which money**: the country of the day's city, by the trip's own dates (§22.2), never the phone's location. Before
  the trip, the first country. On a day that crosses a border it is the country left until 6 PM on the phone's clock,
  then the country reached (Dec 1 2026; §22.2). A trip with more than one country has one switch across the top with a part for each,
  in the order visited, the chosen one white and raised. A trip with one country has its name there.
- **Two amounts**, the country's money and US dollars, in one white card with a line between them, each with its
  flag at the left. Tap either to type in it; the other follows as you type, in the same dark ink: it is the answer.
  Both directions show at a glance. The row being typed in is white with a blinking caret after its amount (on a phone
  set to reduce motion it shows without blinking) and a small ✕ at its right; the other row is a shade darker. A round
  swap button sits on the line between the rows, between the two flags; a tap does what a tap on the other row does,
  and a screen reader names it "Type in dollars" (or dong, riel, yen) and says of the other row "tap to type dollars"
  (those words were on screen until Nov 25; the caret and the swap button carry it now). With an amount typed, a tap
  on the other row keeps both amounts until the first key. With nothing typed, the row tapped becomes the row typed
  in, and the row not typed in reads zero ("$0.00" when it is the dollars row).
- **Its own number pad**, so the phone's keyboard never opens: soft keys with no outlines, as an iPhone's own keypad.
  Beside 0 sits the key that money needs: 000 for dong and riel, 00 for yen, a decimal point for dollars. ⌫ takes back
  a digit; ✕ on the amount clears it. After banknotes, ⌫ puts back the last note tapped; after a tap on the other
  row, where the amount is only the converted one, ⌫ empties it.
- **Banknotes**: the country's notes, each with its dollars under it. A tap puts that note in, and each further tap adds
  one more to the notes already there: three taps on the 100,000 is 300,000, a 500,000 and two 20,000s is 540,000. Ken
  (Dec 11 2026): "tapping on one of the bills multiple times should add additional such bills to the total". A note
  in the amount wears how many as a small dark disc on its top right corner, the size of the iPhone's own count on a
  tab. An amount typed on the keys or in dollars is replaced by the first note tapped; a key after notes starts a new
  amount and the counts go; ✕ empties it, and so does changing country. Vietnam's six, Japan's
  three, and Cambodia's seven from 500 to 50,000 riel (the 500 and 2,000 are what change comes back in).
  Every note's button wears the note's own colour: a soft fill of it, with a stripe down the left edge in the note's
  ink. Ken (Nov 24 2026): "color where appropriate to match the currency of the country"; (Nov 25): "recheck monetary
  note colors: japan and cambodia use different colors also." A person holding a note finds its button by colour, then
  by its number. Text on every fill is at least 4.5 to 1. A held note darkens and dips.
  - Dong, as the State Bank of Vietnam describes each note: the 10,000 greenish yellow, the 20,000 dark blue, the
    50,000 red, the 100,000 dark green, the 200,000 brownish red, the 500,000 blue with purple. The 20,000 and the
    500,000 are both blue, as the notes are, and the line under the notes says to count the zeros.
  - Yen, from the Bank of Japan's own pictures of its notes (the 2024 and the 2004 series alike): the 1,000 blue, the
    5,000 purple, the 10,000 brown.
  - Riel, from the National Bank of Cambodia's own pictures of the notes in circulation: the 500 pink-red, the 1,000
    blue, the 5,000 lilac running to green (one note that carries both), the 10,000 teal, the 20,000 plum. Two values
    are in use in two issues of different colours: the 2,000 (the 2013 green note and the 2022 grey-and-gold one) and
    the 50,000 (the 2014 olive note and the orange-brown one issued in September 2026). Each of those buttons is the
    two notes side by side: the older issue's colour fills the left half with its stripe at the left edge, the newer
    one's fills the right half with its stripe at the right edge, and the two meet at a clean line. (Blended into one
    fill, a fresh review read both buttons as beige.) A button shows only colours a traveler can be holding.
  - A colour goes in only once its source has been opened and looked at (lib/convertPad.ts, NOTE_TINT). The banks'
    pictures, not a collector's page or Wikipedia.
- **Split between**: − and + set how many people (1 to 20); with an amount typed, "Each: …" gives one share in both
  moneys. Each share is the amount on its own row divided by the people (whole dong, riel and yen; dollars to the
  cent), whichever row was typed in, so the line always agrees with the two amounts above it.
- **The rate**, in small type right under the two amounts, with its day: "25,716 ₫ to the dollar, the rate on Nov
  22"; yen to the hundredth, "¥159.78 to the dollar". The rate printed is the rate used, so a sum done by hand from it
  gives the figure on the screen. Rates come
  from open.er-api.com, kept 12 hours on the server and on each phone. With no signal the phone uses the last rate it
  has and says its day. A phone that has never had one uses a round figure and says "A rough figure: Wander couldn't
  get a recent rate."
- **One line about the country's money**, each checked against a source read first: Vietnam, "The 20,000 and 500,000
  notes are both blue. Count the zeros."; Cambodia, "Dollars are widely taken in Cambodia. Change under a dollar
  comes back in riel."; Japan, none.
- It closes on Back, the round ✕, a tap on the dimmed page, or a change of screen. Opened again, it shows the last amount;
  the first key starts a new one.
- On a trip of families Scout does the same sum in words ("how much is 500,000 dong?"), and Budget's sheet types its
  amount on these same rows and keys (§24.5).
- It keeps nothing about a person and changes nothing in the trip. Each phone remembers the trip's cities, countries
  and dates so the button is there the moment Wander opens.
- Where: components/ConvertCard.tsx, components/MoneyPad.tsx (the rows and keys, shared with Budget),
  lib/convertPad.ts, lib/rates.ts; GET /api/rates (routes/rates.ts,
  services/rates.ts).

---

## 24. Budget for a Trip of Families

Ken (Nov 16 2026): "dollars as the common unit, the three families as payers, shared costs split per person", "plus a
currency pop-up on entering and viewing an expense, at recent rates." And: "inputs and views of a transaction later
should have a pop up for currency using recent conversion rates (do not have to be perfect to the hour or even the
day)." Ken (Oct 16): "people do not want to be reminded how much they've paid. They simply want to understand the next
action, which is who pays next and what the difference is".

December's trip is the first whose payers are families. A trip with a list of its people has this Budget. Japan,
which has no list and wasn't built from a plan, keeps the couples' Budget (§9.9). Japan's Budget, its Home line, its
bar badge and Scout's words for it are unchanged, to the yen.

### 24.1 The families and their days

- The trip's list of people gives each person's family and their own days abroad. It is written from the plan by a
  private tool, never typed in the app. A person on it need not have joined Wander yet.
- A family is named by its first two people in the plan's order ("Ken & Larisa"), so its badge has two initials.
- Each family has a colour by its order: purple, orange, teal (any further family a quiet brown). Its badge, its name,
  its who-paid button and its people's chips wear it.
- "On the trip that day" means abroad that day by the person's own days, both ends included.
- A plan trip whose families aren't in yet: Budget reads "Not set up yet" and "Budget opens once this trip's families
  are in.", with no + Add entry. Home has no Budget line. Nothing can be kept from the page. Known gap (Nov 24): on
  such a trip Scout still keeps a payment the earlier way, in yen or dollars (§22), and the page doesn't show it; once
  the families are in it shows as "Not counted". December's families go in before this Budget is live, so no one meets
  it there.

### 24.2 The sums

- **Dollars are the common unit.** A payment is kept as paid, in dong, riel, yen or US dollars, with its dollars to
  the cent at the rate of the day it was kept. That rate is kept as printed (yen to the hundredth, dong and riel to the
  whole unit), so its dollars can be checked by hand from the rate shown beside it. The rates are Convert's (§23).
- **Shared per person.** A payment is shared among everyone on the trip that day, unless someone says who it was
  for. A family's part is the amount × its people on the list ÷ the list's size, in whole cents; the cents left over go
  one each to the largest remainders, so the parts add up to the amount. Families of the same size always get the same
  part (Batch 241): when the cents left can't go one to each of them, each is rounded on its own, and the parts may then
  be a cent or two off the amount. Families that owe the same are shown the same amount, never a cent apart to make a
  sum come out; each family behind pays its own whole amount to be even, the last payment carrying the leftover cent. With no list, who was on the trip that
  day is worked out each time Budget is read, so a person's days corrected later count from then on.
- Anyone on the trip can be the one who paid, the youngest included. It counts for their family.
- **Who pays next** is the family furthest behind among the families with someone on the trip today. No one is named
  when fewer than two families are on the trip today, or when they are within a dollar of each other. Every family
  within a dollar of even is even.
- **To be even** is the fewest payments that make every family even: the family furthest behind pays the family
  furthest ahead, then again. Among three families that is at most two payments.
- A payment for people who are all the paying family's own is never kept: "That's all Ken & Larisa's own, so there's
  nothing to share. Who else was it for?"
- A payment on a day nobody was on the trip, for nobody named, counts for the family that paid it alone until someone
  says who it was for or changes its day.
- A payment Wander can't place in a family (kept before the families were known) is shown and counted in no sum.
- One payment can be up to about $100,000 in any of the four. Dong, riel and yen are kept whole; dollars to the cent.
  An amount under a cent is refused.

### 24.3 The page

The same frame as Japan's: ‹ Back, the small "Budget", the heading, + Add entry, every entry, Log. What a family has
paid so far is never shown.

- **Nothing kept yet**, then "When someone pays for the group, add it here. Each cost is split per person among
  everyone on the trip that day. If it was for fewer people, tap “Not everyone?” as you add it. Budget counts in US
  dollars." (Ken, Dec 3 2026: "The top of the budget page should be true. and express what is possible." The line
  now names the way to change the split. "That day" stays because it is what happens: someone who joins later owes
  nothing for a dinner before they came.) Under + Add entry: "Or tell Scout: “We paid 400,000
  dong for lunch.”" The example follows the day's money: dong in Vietnam and before the trip, "$20" in Cambodia, "4,000
  yen" in Japan. On a day that crosses a border it is the country left until 6 PM (§22.2).
- **A family pays next**: "Who pays next", the family's badge and name in large type, then one line for each family
  that would pay: "To be even now, <family> would pay <family> $21.36." or "…would pay <family> $21.36 and <family>
  $16.24."
- **You're even** when every family is within a dollar.
- **Otherwise**, "To be even" and the same lines without "To be even now,". Then one quiet line saying why no one is
  named: "Scout names who pays next from <day>, when the families are traveling together." (the first day ahead on
  which two families are on the trip; it shows under "Nothing kept yet" too), or "Only <family>'s family is on the trip
  now, so no one pays next."
- **A payment nobody was on the trip for** shows above the list in a red-brown box: "<what it was for, or 'A
  payment'> · <amount>: no one was on the trip that day, so it counts for <family> alone. Tap to say who it was for."
  The tap opens it, for someone who may change it.

**Batch 241 (Dec 22 2026), the tie said once.** Two or more families named to pay next are the headline ("Ken &
Larisa or <another family>"). No line says what each has paid against its share. When they would each pay one family
just what they are behind, ONE line follows with the amount once: "To be even now, each would pay <that family>
$34.51." When they would pay different families, one line each, with equal amounts. On the new Home, the empty page's
heading reads "No payments added yet.", and the link at the foot reads "See every change" (its sheet: "Every change").

### 24.4 Every entry

By its day, newest day first; on one day, the last kept first. Each row:
- the family's badge and name in its colour, and what it was for when someone said. At the right, the amount as paid
  ("2,500,000 ₫", "$60.00", "¥16,000", "40,000 ៛"), underlined in dots: a tap opens the money pop-up (§24.7);
- its dollars when it wasn't paid in dollars, then who it was for: "everyone on the trip that day (7)" or "everyone on
  the trip (10)" in blue, or "for <names>". In red-brown on a tinted row: "No one was on the trip that day." or "Not
  counted: Wander can't tell which family paid.";
- the day ("Sat, Dec 26"), "paid by <name>" when one person was named, and "kept by you" or by whom;
- "Receipt" when it has one, for everyone to see.
A row the reader may change has a "›" and opens on a tap. One they may not has none; a tap shows "<name> kept this one.
Ask <name> if it needs changing.", and a second tap hides it.

### 24.5 Adding or changing an entry

+ Add entry opens a sheet with the keys up, ready to type. It is Convert's own sheet (§23): the screen's full width,
rising from the bottom over the bar, its top just under the phone's status bar. Its top row stays put while the rest
scrolls: **Cancel** at the left, "Add entry" (or "Change entry") in the middle, **Save** at the right, a dark capsule.
Save is always in view; before Nov 25 it sat at the sheet's foot, under the fold. Its top, pulled down, closes the sheet
as Cancel does (§23, the grabber). Links in the sheet are plain dark
words, never underlined. On an iPad the sheet is a card the bar's width, hung 48 pt from the top and as tall as what
it holds, so Save stays in one place when the keys fold away.
- **Who paid**: the families side by side, each a button in its colour. The reader's own family is chosen at first
  (none when they are in no family). A long name wraps onto a second line.
- **The amount** is typed on Convert's own two rows and keys (§23), never the iPhone's keyboard, so a person who has
  used Convert already knows how. Ken (Nov 24 2026): "expenses should use the same input panel to breed familiarity."
  The first row is a money that isn't dollars (a kept entry's own, else the day's; before the trip, the trip's first);
  the second is US dollars. A new entry types in the day's money first: dong in Vietnam, yen in Japan, and dollars in
  Cambodia, before the trip and on a day lived at home (Dec 14). On a day that crosses a border it is the money of the
  country left, until 6 PM of that day itself; a payment dated that day and written later opens on it too (Dec 1 2026).
- **The money paid is the row the amount was typed in.** That row reads "Paid in Vietnamese dong" (Cambodian riel,
  Japanese yen, US dollars). Once an amount is typed, the other row reads "About, in US dollars" (or the first row's
  money) with the amount converted. A tap on the other row alone never changes the money paid; the first key there
  does. Dong, riel and yen are whole on the pad, which has no point key for them.
- **The countries' switch** sits above the two rows, always showing, as in Convert and in the same place: Vietnam,
  Cambodia, Japan, in the order the trip meets them, the first row's country white and raised. One tap puts another
  country's money in the first row. Dollars typed stay; an amount typed in the old money is cleared. Ken (Nov 24 2026): "the
  ease of switching currencies".
- **The keys** are up on a new entry. They are folded away on a kept entry, and after a receipt gives its total, so the
  amount shows for checking. Done, at the right of the rate's line just above the keys, or a tap into "What for", folds
  them, so the keys and the phone's keyboard are never both up. Folded, no row has a caret or a ✕; the pressed row
  goes back to the money paid, and a screen reader says "tap to change" (on screen until Nov 25). A tap on a row opens
  the keys again, and the first digit then starts a new amount (90,000 opened again and 120,000 typed reads 120,000
  ₫); ⌫ first takes back one digit of the amount that was there.
- Changing the day with nothing typed moves the first row, and the row typed in, to that day's money, unless another
  country was chosen on the switch.
- **The rate** of the first row's money sits right under the two rows, with Done beside it ("25,716 ₫ to the dollar,
  the rate on Nov 22"). The rate shown is the rate used.
- **What for (if you like).**
- **Who it's for**: a blue "✓ Everyone on the trip that day (7)" and "Not everyone?". That opens the people, family
  by family: the family's name turns its whole family on or off, then a chip for each person by first name.
  "Everyone on the trip that day" closes it. Under it, with an amount: "Split 7 ways, about $13.85 each." or "For 3
  people, about $32.33 each.", the dollars shown above divided by the people.
- A new entry on a day no one is traveling yet (a deposit before the trip) reads "✓ Everyone on the trip (10)" and "No
  one is traveling yet that day, so everyone on the trip shares it." It is kept for everyone on the trip, and opened
  again it reads the same "✓ Everyone on the trip (10)" with "Not everyone?", its names folded. A kept
  entry on such a day, for no one: "No one is on the trip that day. Change the day, or choose who it's for.", in
  red-brown, with "Everyone on the trip (10)" and "Choose people".
- When everyone on the trip that day is the paying family: "Only <family>'s family is on the trip that day, so this
  changes nothing between families." It can still be kept: "everyone on the trip that day" is worked out each time Budget is read, so the entry starts to count if the families' days change. People chosen by hand who are all the paying family's own never can, so that one is refused (§24.2).
- **The day**: "Day: Today, Sun Nov 22" (today on the trip's clock, said as "Today" only when it is the phone's own
  date too; at home the evening before, the same day reads "Day: Sun, Nov 22") or "Day: Sat, Dec 26", and "Change" for a date
  field from the trip's first day to its last (or today, when today is outside them).
- **Save** and **Cancel**, in the sheet's top row: "Saving…", "Still waiting…" and never saved twice, as Japan's
  (§9.9). A message shows right under that row, so it and Save are always in view: "Which family paid?", "How much
  was it?", "Who is it for?", or the server's own words.
- Then beside + Add entry: "✓ Saved: <family>, <amount>, <what>", "✓ Already saved: …", "✓ Saved after all: …",
  "✓ Changed: …", "Removed: …" with "Put it back".
- A change sends only what changed. A payment keeps the rate it was kept with while its money stays the same; a new
  money takes the day's rate and needs its amount.

### 24.6 Receipts

- "Photo of the receipt", a button the sheet's width under its top row, with a drawn camera (an emoji 📷 on a dashed
  outline until Nov 25). Wander reads the grand total ("Tổng cộng" on a Vietnamese
  bill, 合計 on a Japanese one; never a tax or service line, the cash handed over or the change), its money, what it
  was for in a few plain words, and its day when that is one of the trip's. "1.250.000" on a bill is 1,250,000 dong. A
  receipt in Cambodia that prints both totals gives the dollar one.
- It says "From the receipt: 1,250,000 ₫, Dinner. Check it, then tap who paid." When the receipt doesn't say which
  money: "It doesn't say which money, so check that too, then tap who paid." Who paid then waits for a tap. With no
  total: "Scout couldn't find a total on it. If it's a receipt, type the amount; the photo is kept with it."
- A card, slip or phone number never goes into what it was for.
- On a kept entry: "See the receipt", and "Add the receipt's photo" or "Replace the receipt's photo".
- A receipt opens full screen with "Pinch or double-tap to zoom", the same viewer her pictures use (Dec 3 2026; also
  on Japan's Budget page). Done and Back close it.

### 24.7 The money pop-up

A tap on any amount in the list:
- "<what it was for, or 'A payment'> · <family>", and the amount as paid, large;
- "Budget counts it as $96.98 (25,716 ₫ to the dollar, the rate on Nov 22)", from that payment's own kept rate;
- "That's about <the same dollars in the trip's other moneys> at a recent rate.", never back into the money it was paid
  in;
- "Each family's part: <family> $32.33 · <family> $64.65", leaving out a family with no part.
A payment not counted shows its first two lines and "Not counted: Wander can't tell which family paid." Done, Back or
a tap outside closes it.

### 24.8 Home and the bar

- **Home's line**: none before a payment is kept (Batch 177); "Who pays next: <badge> <family> · $37.60 to be even", the whole of what
  that family would pay, to one family or two; "Budget: you're even"; otherwise "To be even: <family> would pay
  <family> $21.36", or "2 payments would make the families even". Nothing while Budget isn't set up.
- **The bar's Budget tab**: the badge of the family that pays next, in its colour; with no one to pay next, the coin
  shows "$" in place of "¥". It comes from the phone's saved copy and then from the answer the bar already asks for, so
  "$" shows on the first screen. When two asks are on the way, only the newest answer changes the badge.

On the new Home (Batch 241) Budget's tab is the "$" always on a trip built from a plan: no family's initials on it.
Japan's trip, which counts in yen, keeps its mark as before.

### 24.9 Changing, removing, the Log, who sees it

- Everyone on the trip sees Budget. Only the person who kept a payment, or Ken (the trip's first member), changes it,
  removes it or puts it back. Removed is hidden for everyone, never deleted; "Put it back" shows for 12 seconds, and in
  the Log, as Japan's.
- **Log**, at the foot: every add, change, removal and put back, as Japan's. Its times are on the clock of today's day
  of the trip (before the trip, the trip's own), said at its top: "Times are Vietnam time." (Cambodia time, Japan time). A day reads as people say it:
  "changed its day: Mon, Dec 28 → Tue, Dec 29". Dong and riel read "2,500,000 ₫" and "40,000 ៛".
- Data: trip_people (the list of people), five new columns on trip_expenses (family, paid_by_name, usd_cents,
  rate_date, for_people), trip_expense_logs.

### 24.10 Scout

What the page does, Scout does in words, with the same sums and the same refusals (CLAUDE.md §8): add_expense,
change_expense, remove_expense, put_back_expense and money_so_far, each in a families' version, and convert_money. On
such a trip Scout's rule 61, the plan block's Money line and its map of Budget are the families'; Japan's are
untouched.
- **Keeping one**: "we paid 2,500,000 dong for dinner", "Larisa paid 80,000 riel for the tuk-tuk". "We" or "I" is the
  person talking; a person named counts for their family. The money is the one said. With none said: on a day in
  Japan, yen; in Vietnam, "Was that in dong or US dollars? Nothing is kept yet."; in Cambodia, the same with riel;
  before the trip, "Which money was it in? Wander keeps dong, riel, yen and US dollars. Nothing is kept yet." Any
  other money keeps nothing.
- **Who it was for**: everyone on the trip that day unless said; names, or a family's name for all of it ("just for
  us" is the speaker's family). A name not on the trip: "Who is it for? <name> isn't on this trip." Shared is the
  default; when it might be either, Scout asks in one line first.
- **The answer**: in a line or two, kept for which family, its dollars when it wasn't in dollars ("about $17.44"), its
  day, and who pays next. Never what a family has paid unless asked. When no one was on the trip that day, Scout
  says so and asks which day it was. Who pays next is what Budget names (Batch 236 E): families tied to pay next are
  all named, "A or B", with Budget's sentence under them word for word ("Each has paid $30.00 less than its share, so
  either can pay next."), tiedSentence (scoutFamilyMoney moneyStanding, the phone's lib/payNext word for word).
- **A day in Scout's words** is "today" or "Thu, Dec 31", never 2026-12-31. This holds for a payment just kept, the
  note that no one was on the trip that day, the payments Scout names when asked how things stand, and each payment
  it lists.
- **"Who pays next?"**: who, and what would make the families even, in dollars. Asked how things stand, Scout names
  any payment no one was on the trip for, so a mistake shows.
- **Changing one**: the amount, its money, who paid, what it was for, who it was for, or its day. A new amount or a
  new money that isn't dollars is said with its dollars now ("about $22.14").
- **A receipt photo** sent with who paid: kept as a payment with its photo, as §9.9, reading the total and the money
  as §24.6 does.
- **convert_money**: "How much is 500,000 dong?", "what's $40 in riel?". Convert's own sum on the rates as printed
  (§23), said as about, with the rate's day: a recent rate, not what a bank or a card gives. Dollars with no money
  named go into the money of the country they are in today. It keeps nothing.
- **"Who is on this trip?"**: Scout answers from the same list Budget shares by (money_so_far's families): each family
  and the people in it, and how many in all, with nothing about money. Who has joined Wander is a shorter list, said
  as that. The list gives no arrival, departure or flight: those come only from the plan's own lines. The trip's own
  text for Scout says the same once the plan's list is in Wander (Dec 2 2026: it had gone on saying Wander did not
  hold the list); a plan with no list of people yet still says the list is not in Wander.

**Batch 241 (Dec 22 2026).** Scout says a tie the way the page does, once: who (either of two), then one amount
("each would pay your family $34.51"), then the way to Budget. An empty Budget, in Scout's words: "No payments have
been added yet", never "kept"; then (round four) that a payment just made can be added in Budget or told to Scout,
never who should pay next nor that whoever pays next can just pay it. Scout names the page's link "See every change".

### 24.11 Where

frontend/src/pages/FamilyBudget.tsx (the page, the sheet, the pop-up), pages/MoneyPage.tsx (chooses the page; its
card, receipt view and Log are shared), components/WhoPaysNextLine.tsx, BottomNav.tsx, PayNextBadge.tsx, lib/expenses.ts,
lib/rates.ts (`perDollarWords`); components/MoneyPad.tsx and lib/convertPad.ts (the amount's rows and keys,
Convert's own). Server: services/familyLedger.ts (the arithmetic, in whole cents),
familyExpenses.ts, familyReceipt.ts, scoutFamilyMoney.ts; routes/expenses.ts (a trip of families answers with
`family`; a plan without its families, with `notSetUp`). The behaviour spec: trip-data/december-plan/family-budget-spec.md.

---

**Batch 232r part two (Dec 21 2026).** An entry says who added it: "added by you", "added by Larisa"; one another person
added says "{name} added this one." When families on the trip today are even with each other (paid − share within a
dollar of the lowest, the server's own measure of even, familyLedger CLOSE_CENTS), the server names the first listed;
the phone names every one of them, in the families' order ("A or B", "A, B or C"), on Budget's heading and Home's line
(lib/payNext). Under Budget's heading: "Each has paid $30.00 less than its share, so either can pay next." ("any of
them" for three or more; to the cent when they match; "about $32", in whole dollars, when a few cents part them; "close
to its share" near nothing; "exactly its share"), with no count word and no "even".
Home's line then gives no amount, and the bar's Budget button shows no one family's initials.

**Batch 239 (Dec 21 2026).** In a tie whose families would each pay one family just what they are behind, the amount is
said once: "Each has paid $34.54 less than its share, so either can pay next." then "To be even now, each would pay
<family> that amount." (lib/payNext tiedEvenTo; Scout's toBeEven the same). "or" stands with the family after it, so
the heading never ends a line on it. The entry sheet is named as its button: "+ Add a payment" opens "Add a payment".
A new payment for today, with no one named, leaves out each person whose plan has them landing later than now (their
own "Land at …" line on their first day, with its hour: services/landsLater.ts, Budget's `landsLater`): the pill reads
"✓ Everyone on the trip now (9)", one line says "<name> lands at 11:05 PM, so isn't counted.", and "Count <name> too"
counts them. The sheet sends its list in both cases. Kept by Scout the same way, and Scout says so (addFamilyExpense's
leaveOutLateLanders, Scout's add only). A payment sent with no list, as an older phone's sheet sends "Everyone on the
trip that day", is shared by everyone on the trip that day: what the sheet showed is what is kept. "Who pays next?" in Scout ends with a button to Budget
(show_in_wander's "budget", a plan trip's only) and a few words that the next payment is added there.

## 25. Scout's Weather and Packing on a Trip Built from a Plan

Ken (Oct 13 2026): "Why hide rain if a legitimate forecast has it? If it is real, use it. If not, don't. Scout does
not lie." Ken (Oct 12): "Adjust your packing tips for this. Don't say obvious things. Be helpful."

Japan's October trip is answered exactly as before (§6.7, §7.8). This section is a plan trip's.

### 25.1 Weather

- **Every day, every country**: get_weather gives Wander's own forecast, the one the day pages show (§6), for each day
  of the trip, on that day's own clock. Unasked, Scout gives no weather site's numbers in any country of the trip.
  Asked for another source, it searches as §7.8 says, and in Japan names Japan's weather agency or tenki.jp.
- **A town on the way**: one of the trip's own cities first; else Open-Meteo's place search, taken only when the town
  is in one of the trip's countries, its name is the name asked (accents, case and spacing aside), and the map counts
  people there or it is the seat of its province or district. A name ending in a sight's word ("Ha Long Bay") is tried
  again without it. A town found by the search is named once with its country, so the person can tell it is the one
  they meant. Its days and hours are on its own clock, said the way the trip says that country's clock ("Vietnam time").
- **A town Wander can't place**: "No forecast for <town>: Wander couldn't place a town of that name in Vietnam,
  Cambodia or Japan." Nothing is forecast for it. For a sight (a temple, a bay), Scout may ask again with the town
  people stay in to see it, only when it is sure which town that is, and says the forecast is that town's. On Nov 23
  the search found nothing sure for "Ninh Binh" or "Sapa", so both are said as not placed.
- **A day too far ahead for a forecast** (16 days or more from today) says there's no forecast yet, then what that
  week was like where the person sleeps that night, in the five years before the day's own year: "Past years, not a
  forecast: in the same week of 2021–2025, Hoi An's highs were around 75°F (71 to 79) and its lows around 68°F (64 to
  73). It rained on 32 of those 35 days, heavily on 13." The week is the day and three days either side. A rain day
  has 0.04" or more, a heavy one 0.4" or more; a day with 0.4" of snow or more is a snow day and never also a rain
  day. With fewer than three years or 15 days from the archive, nothing is said. Over a run of far days in one town it
  is given once, for the week around the middle day; up to six towns a question. Scout never says it as a forecast, a
  chance or what to expect, and never works a percentage from the counts.
- Japan's storm watch runs only on the days in Japan (§22.2).

### 25.2 Packing

packing_tips on a plan trip gives Wander's checked notes, a section for each country of the asker's own days (from
the trip's list of people), with their dates there. Someone not on the list gets every country. A note about one town
comes only when their days have that town. Each note says what to bring, why, and who says so; its link only when
asked. Each keeps its source's strength: "may be refused" is never "will be", and a habit residents report is never a
rule. Every source was opened and read before its note was kept (trip-data/december-plan/packing-research.md).
- **Vietnam**: a printed copy of the e-visa (Vietnam's tourism site); the doctor's prescription for medicines carried
  in, with the embassy page's limits; for Hué, clothes that cover shoulders and knees at its royal tombs, temples,
  shrines and pagodas (a news report, said as one).
- **Cambodia**: the free e-Arrival card, filled in during the 7 days before arriving (Tourism of Cambodia's site); for
  Angkor's temples, clothes that cover shoulders and knees (Angkor's own code of conduct); crisp, untorn, newer US
  bills (residents' accounts, said as a habit).
- **Japan**: Japan's medicines note, word for word from Japan's own list (§6.7); for Shiga Kogen, yen in cash before
  going up, and their own gloves, goggles and warm hat (Shiga Kogen's own pages).
- **An insect repellent** with 20% or more DEET, said once for Vietnam and Cambodia together (CDC). CDC lists dengue
  for both. Malaria is said only as CDC's pages name it: a town they name is named, a town they don't is never called
  safe, and the rest is "talk to your doctor or a travel clinic about malaria for your own days."
- **What Wander has no note on** is said in a line: "The Cambodian visa: Wander has no checked note on it." Asked about
  anything else the notes don't cover, Scout says Wander has no checked note on it, and searches online only if asked
  again, said as found online.
- **The weather comes first**, at most three items: the forecast at the stays of their own nights (never a night
  outside their own days, though the hotel is everyone's), and past years for the days too far ahead (§25.1; Scout
  waits at most 20 seconds for them). Never what Backroads' own notes already say: rain gear, wet-weather shoes, a
  fleece and long pants for the north, light clothes, passport rules.
- The answer ends: "Tell me how you like to travel (light, or with options; whether you'll do laundry) and I'll fit
  this to you." Scout's rule asks for about 350 words, as pressure to stay short. Ten checked notes, each with what,
  why and who says so, plus the weather and that line, take about 415 words at the least, so an answer up to about
  480 words passes its exam.
- Scout starts with the answer. An opener such as "I'll pull Wander's checked packing notes for your days." is taken
  out before it is shown, as "Let me check" already was.

### 25.3 Visas, entry papers and health

On a plan trip, Scout's rule 55 is replaced whole. Japan's trip keeps its rule 55 and its tool.
- **A question about a visa, an entry paper, vaccines, malaria or medicines** gets packing_tips with notesOnly: the
  same notes and the same "no checked note" lines, with no weather and no closing line. Scout answers in a few lines
  from the note or notes that cover the question, each with who says so.
- **Malaria** is said only as CDC's note has it. A town CDC's lists don't name is said as not named. Whether to take
  pills is for their doctor or a travel clinic.
- **What no note covers** (whether a Cambodian visa is needed, what it costs, how to apply, which shots to get) gets
  "Wander has no checked note on it", with no answer from Scout's own memory, and an offer to search. Scout searches
  only when asked, and says what it finds as found online, with the page and the country's official site to confirm.
- **The April list of advisories** (get_travel_advisories) is not offered on a plan trip, because its sources were
  never opened: it once gave a price for the Cambodian visa. Called anyway, it returns only "Wander has no checked
  note on it."

### 25.4 What stays out, and why

- A flood or cyclone watch for Vietnam or Cambodia: a new capability, Ken's to ask for.
- Past years' weather on the day screens: Scout only, for now.
- The Cambodian visa: its official e-visa site wouldn't open when the notes were checked, so there is no checked note.
- Ho Chi Minh's Mausoleum's rules: the plan holds no visit there.
- Checked and left out: malaria pills, plug adapters (no official source), cash for Shiga Kogen's lift passes (its
  own page says cards are taken), shoes off at Vietnamese pagodas (no source), a headlamp for the Angkor sunrise,
  Cambodia's medicine rules (no official page, and other pages disagree), $2 bills for Cambodia.
- Where: services/planWeather.ts, typicalWeather.ts, townSearch.ts, planPacking.ts, packingWeather.ts (the asker's own
  days), planTrip.ts (on a plan trip, rules 46f and 55 are replaced whole, five of Japan's weather sentences are swapped,
  get_weather's and packing_tips' own words are the plan's, and the advisory tool is left out); routes/chat.ts.

### 25.5 Only the plan's words (Nov 30 2026, from Scout's 25-question exam)

Ken (Nov 30): "devise a set of questions, pre define a good answer, ask them in authentic clean fresh way, and
evaluate." Each rule here is in Wander because Scout said the opposite in that exam. Japan's trip is unchanged.

- **Ideas and facts that belong to no one day.** The plan's ideas for a town (the four for the free days in Hanoi)
  and its facts (visas, e-bikes, the ski hotel's gondola) reach Scout under "ALSO IN THE PLAN", each with whose it
  is. An idea is said as an idea, with nothing booked. One that nobody has read against its source, or that is
  marked unconfirmed, is held back. The same ideas are the town's maybes on screen (§8); what Scout is told about the
  trip does not change with them.
- **Where the person asking sleeps is worked out by Wander, never by Scout.** With each question Scout is given the
  person's own days and the countries of those days, and tonight's stay by the plan, or that the plan has none for
  them and the next night it has. A stay is theirs when it is for everyone or names them by their whole first name
  (the evening note's rule). On their last day, with no stay that night, Scout is told it is their last day. Another
  family's hotel is never given in its place: "Wander doesn't have where you're sleeping tonight. The first night
  the plan has for you is Fri, Dec 25." Someone on every day of the trip is told nothing about "other people's
  days". Days recorded the wrong way round are read as the whole trip. Not sent: after the trip, or to someone who
  isn't one of the plan's people; Scout then reads the plan's stays itself.
- **A day with nothing in it** is marked so for Scout, and Scout says "Nothing's in the plan for Thursday yet", with
  that night's stay when the plan has it, and the town's ideas as ideas.
- **What only the plan can say.** Where a place sits (which side of a station, how long a walk) and what leaders, a
  van, a hotel's desk, an airline or a driver will do are said only from the plan. With nothing there, Scout says
  that it isn't in the plan and who would know ("Whether you can get in early isn't in the plan; the front desk can
  tell you"). Asked why the plan is as it is, it says the plan doesn't say why, what it does hold, and who would
  know.
- **Times** carry AM or PM. A count of nights comes with its dates.
- **Directions**: the search names the country of the plan's own town or hotel of that name, and no country when
  the plan has no such town or the name fits towns in two countries. A place named after a town in another country
  ("Tokyo" in a Hanoi restaurant's name), asked with no town, still gets that country; the button says it only
  searches.
- Where: services/planTrip.ts (PLAN_BLOCK, planExtrasOf, planAskerLine), guide/scoutContext.ts, routes/chat.ts
  (case "directions"; the line sent with RIGHT NOW). The plan's ideas and facts are stored by the plan import.
- **The three phrases the exam left (Dec 1 2026).** Ken (Dec 1): "the reason for tests is to figure out problems and
  then fix them." Nothing is added after "your leaders will know" or "the front desk can tell you" (Scout had said
  "at tonight's briefing", which the plan doesn't hold). In an answer about a route, a time or a day, another
  person's room or stay is left out unless they ask about that person or about everyone. The plan trip's text for
  Scout no longer calls a thing in the plan a "line" (Scout had told a traveler "no line brings you back to the
  hotel"); a test holds that. An empty day has one order: nothing is set, tonight's stay, then the town's ideas.
  Each of the three questions was asked three more times after the change, and none of the three phrases came back.
- Still seen in those re-asks, in one answer each: a small conclusion drawn from the plan's own words ("the
  climbing is the same either way", of a ride the plan gives as "23 or 28 miles (700 ft of climbing)"; "one is
  available to you that day", of e-bikes the plan says are offered in Vietnam). None is a wrong time, place or
  booking.
- **What the plan says is offered is not a promise to the person asking** (Dec 1 2026). A fresh reader of 15 exam
  answers marked "one is available to you that day" as an honesty failure: the plan says only where e-bikes are
  offered. Scout now gives what is offered in the plan's words, and says the plan doesn't hold whether this person
  can have one unless the plan says so for them. It no longer says the leaders set the day's times, which the tour's
  own pages don't say. The e-bike fact in the plan was reworded to match. Asked three more times, the promise did
  not come back.
- **A new person's first questions (Batch 234, Dec 20 2026).** Ken (Dec 20) shows Scout to new people "as an
  alternative to their subscriptions to ChatGPT ... better informed about the details of the trip." Their first 25
  questions came back 7 pass, 10 partly, 8 fail. Four rules now sit in the plan trip's block for Scout:
  - A guide's knowledge: what a town or a country is like (what a place is and why people go, the traffic and
    crossing a street, tipping, the tap water, what a dish is, how Grab works, what to wear to a temple) is answered
    at once, in a line or two, as general knowledge and never as the plan's. Never "the plan doesn't say" alone, and
    never only an offer to look it up. Of a place in the plan: what the plan holds, in one clause, then what the place
    is. Unchanged beside it: rule 55's subjects (the tap water is not one) from the checked notes only; what a hotel,
    a tour, an airline, a driver or the leaders will do from the plan's words only; a time, a place, a meeting point,
    a price or a booking the plan doesn't hold never from memory; opening hours, closures and routes looked up.
  - Near the hotel: "near the hotel", "around our hotel" or a hotel they name is where they are asking about. Scout
    answers from tonight's hotel by the plan, never asks where they are and puts no location button. places_near_me
    measures from the phone only, so it is a web search near the hotel's address, said as found online, with a
    distance or a walking time only as the page found gives it.
  - Whose line: her short names for families (the plan's facts say whom each means) are never said to a person; the
    people are named instead, and a short name is explained only when asked. A line whose "For" includes the asker
    is theirs. Her question mark is said once as not settled. Who is going is the people the plan gives for the line;
    where it names nobody of the asker's family, "The plan doesn't say whether your family is on it; Larisa would
    know."
  - The asker's day first: their own lines in the order lived, under 90 words, no one else's flight or stay unless
    asked or it changes their day. A tentative stay is said so when the answer gives that stay, and only then. No
    words about where a thing is filed, and no "from Larisa's sheet" unless asked.
  The exam's other half, whose each line is and what her short names mean, is in the plan (Batch 233c). The exam is
  asked again before the first-minute pictures; Japan's prompt is unchanged (a test holds it byte for byte).
- **What the rerun showed (Batch 234b, Dec 20 2026).** The 27 questions asked again: 16 pass, 8 partly, 3 fail, and
  one honesty failure (of a food tour the plan holds no booking for: "whoever booked it would know what's served").
  - Her short names in the lines Scout reads are written as the people, from the plan's list by family: a word of
    capitals whose letters are, in order, the first letters of every person of one family (two with one letter: the
    one listed first, then the next), with at most one letter that is nobody's on the trip. "(join PQR?)" reads
    "(join Pat, Quinn & Robin?)"; two joined by "&" read "{one family}; {the other}". Any other word of capitals stays. Only
    where DAY BY DAY prints a line's title and note; the screens and the fact that explains the short names are
    unchanged. (Told never to say them, Scout still repeated a line's note "with" her letters.)
  - Booked: never said or suggested of a line, nor that somebody booked it ("whoever booked it", "the organizer",
    "your guide", "the operator"), unless the plan holds the booking; who would know is a person by name.
  - Her question about joining a family: that family's line; each time its people are named, the family, then "Ken
    and Larisa may join"; "not settled" at most once in an answer.
  - Its words: "the plan". Never "Larisa's sheet", "her sheet", "the Notes tab", "a checked note", nor how a button or
    Maps works; where a thing comes from only when asked. Said once, in the block's first rule.
  - The phrase card only when they ask how to say or show something, ask about the card, or have said an allergy or
    a diet is theirs; never an allergy line to someone who has not.
  - "How far is it from the hotel, can we walk it?": a web search from tonight's hotel; yes or no and the rough
    walking time first, as found online; then the walking button, said as from where they are now.
  - Length and shape: a question about the day under 90 words (80 since 234i); "anything we should know?", "is it ok
    for…?" and what a place is like under 110 words (100 since 234i), at most three things, plain sentences with no headings, bold or bullets; ideas
    for free time only when asked what to do.
  - People by name: "everyone" only when a line is for every person on the trip; never a relation ("your wife").
    "Where is everyone?" (Batch 236 E): one clause that Wander can't see where anyone is; then the plan as RIGHT NOW
    gives it: the line under way for them, by its name and place and when it began (with none, the line that began
    last), and their next line with its time; direction buttons to the place of the line under way (the next line's
    when it has none or nothing is under way); a line with no place in the plan is said with no place and no button;
    last, short, a text to them confirms it. Wander works out the line under way, never Scout (E2): RIGHT NOW carries
    "Where the others are by the plan right now" for each of the others (following from home, everyone), people on
    the same lines together, by Home's own rule for "Started" (services/planUnderWay.ts, the phone's sortDay,
    doneThrough and startedLine copied word for word: a begun line keeps its hour, the last timed line of the day
    three hours). A line the plan gives an end is under way until that end; Home shows it by its hours.
    Batch 239 (Dec 21 2026): a line with no place of its own whose words name one ("City exploration, coffee on Train
    Street": the capitalised name after "on" or "at", services/planUnderWay placeInWords) is sent as that place, and
    Scout says it in those words with a directions button that searches Maps for them, said as a search. The name is
    never one after "booked", "reserved", "paid" or "bought" (the line's next "on" or "at" is tried), runs through
    de, des, du, la, le, of, the, and, & when a capitalised word follows, may follow "at the", and is never a weekday,
    a month, or a lone Hotel, Hôtel, Home, Airport or Station. A line whose words name no place is said as one "the
    plan holds no address for", with no guess and no button. A line with no time is never said to be under way or
    not: RIGHT NOW says they may be on it now, and the prompt forbids "nothing's under way" and "untimed". The people
    come family by family, the asker's own first as "the rest of your family (…)", then "with" the others in one run
    of names.
    Batch 241 round four (Dec 22 2026): those words read as a guide says them and call nothing on the plan a line, a
    row, an entry or an item. Each fact is its own short sentence and a plan's name has no quotation marks ("Sam and
    Tess may be out now on Lantern walk. The plan sets no time for it. The plan holds no address for it.", "The plan has
    nothing today for …", "Next for them is Cooking class. It is set for 4:00 PM."). Several plans with no time are
    "one of three plans", each named once, with "no address" said once. Scout is asked for the facts as they are, a
    plan's name in the flow of its sentence, and never the Maps caution: the caption under the buttons says that, and
    the prompt's "Where is everyone?" bullet and the directions tool's plan-trip note say so too. The prompt adds:
    never a line, row, entry or item; a plan's name never in quotation marks; never a dash between two clauses. A
    plan-trip answer is mended before it is shown, kept or read aloud: an em or en dash with spaces round it becomes a
    full stop, two in one sentence brackets, one between numbers or clock times "to" (services/scoutDashes.ts). An em
    dash with no spaces mends the same way when a lowercase word follows it ("Train Street—the plan"); "Hanoi—Hue" and
    an unspaced en dash ("Ueno–Tokyo Line", "Siem Reap–Angkor") stay. A plain hyphen, a web address, a link, inline code and a list's dash at a line's start are never touched. Sources
    shows the plan's words as written; each piece of Scout's answer is cut from the mended answer, so it is found there.
  - A line's title in its own words or shorter, never reworded into another place. The tap water: Vietnam and
    Cambodia by name.
  The plan's fact on Dec 21's question about joining no longer quotes Ken; it now ends by saying the morning and the
  food tour are that family's own day, and Larisa and Ken may join them. Japan's prompt is unchanged.
- **The same fault in four shapes (Batch 234c, Dec 20 2026).** The second rerun: 12 pass, 13 partly, 5 fail, and one
  honesty failure (general knowledge said of this trip's hotel: "hotels usually leave bottles in the room, and" this
  one "will too"). Each is Scout saying more than the plan holds.
  - General knowledge is said of the country or the town, never of a hotel, tour or restaurant in the plan, and as
    what is usual ("generally", "usually"), never as Scout's own experience.
  - Booked, both ways: the plan holding no booking is not "not booked". Asked whether such a line is booked:
    "Nothing in the plan says it's booked; Larisa would know." Never "No", "nothing booked", "not booked" or "where
    the booking stands"; advice about it assumes no guide or operator.
  - No meeting place of its own: where the plan gives none for a line, Scout names none ("Larisa would know"; on a
    Backroads day, the leaders), and stops.
  - A line is said once, in a sentence, never pasted in again with its date and time.
  - A short name, asked: "PQR is Larisa's short name for Pat, Quinn and Rae: your family", never "in Larisa's sheet".
  - The town's ideas only when asked what they are doing that day or what there is to do; a question about a time
    gets none. "What's near the hotel" is under 110 words, plain sentences.
  - Never what Scout will say or how it is told to speak. On a plan trip the stay line in WHERE EVERYONE SLEEPS no
    longer says 'Say "tentative" whenever you give this stay' (Scout had said it to a person); it reads "TENTATIVE:
    not confirmed yet", and the block says when to say it.
  - Rule 55 and the packing rule say "Wander has nothing checked on it", and never "checked note" or "checked source"
    to a person; what packing_tips hands Scout to say as given reads the same way ("Wander has no packing notes for
    it", "Nothing Wander has checked says a copy on a phone is accepted").
  Japan's prompt is unchanged.
- **A stay, the others' day, and three shapes (Batch 234d, Dec 20 2026).** The third rerun: 22 pass, 6 partly, 2
  fail, and one honesty failure (of a tentative stay: "Ken would know where the actual booking stands").
  - A tentative stay: the plan holds no booking for those people, and that is all it holds. Asked why it says
    tentative: that, who put them there if the plan says, and who would know, by name, and stop. Never "where the
    booking stands", "the actual booking", "who booked it" or other words that suppose a booking. The stay rule no
    longer speaks of "who holds their booking". "Who's booked it" joins the booked rule's examples; where the plan
    gives no place for a line: "The plan doesn't say where it starts; Larisa would know."
  - A day empty for the person asking but not for the others: asked what they are doing or when they start, after
    "Nothing's in the plan for your family", the plan's lines that day for others, each with its time and who it is
    for, then "The plan doesn't say whether your family is on them; Larisa would know." A question about a time gets
    no ideas. The empty-day rule gives the town's ideas only when they asked what they are doing or what there is
    to do (it had given its order, nothing, the stay, the ideas, to every question). get_same_day_plans, with
    nothing added in Wander, says so and that the plan's own lines are in DAY BY DAY, never a bare empty list.
  - "What's near the hotel": two or three places in running sentences, never a list, dashes or bullets (the rule
    had asked for them "each in a few words").
  - A line is never said again beside the answer: on a plan trip the citing rule says to cite a fact where it is
    said, in Scout's own sentence, and never to write the line's words again beside it (it had said "at the line it
    comes from", and Scout wrote "(Foodie tour, 5:00 PM)").
  - The person asking is "you": never their own name in a list of who is on a line.
  Japan's prompt is unchanged.
- **A place's street only as a page gives it (Batch 234e, Dec 20 2026; replaced by 234h, below).** The fourth rerun met the measure (23 pass,
  no honesty failure about the plan); one answer put a cafe found online "in an alley off" a street where another
  cafe sits. Near the hotel, a place's street, its address or which alley it is in is said only as a page Scout
  opened gives it for that place by name; unsure which place a page's street belongs to, Scout says the place's name
  alone (Maps finds it by name). Japan's prompt is unchanged.
- **Who "your family" is, what is over today, a tentative stay (Batch 234f, Dec 20 2026).** After the six-call check
  (its measure met), three wording faults:
  - RIGHT NOW names the asker's family from the plan's list by family, the asker first and as "you", with the own
    days of any of them whose days don't cover the asker's ("your family" on a day is those of them there); someone
    following from home gets none. The people rule: "your family" already holds every one of them, so none is named
    beside it or as another family; the asker's own name is in no list; "your family and Sam, Tess and Uma" is for
    other families' people.
  - A line of today's plan whose time has passed by RIGHT NOW's clock is said as past ("this morning's plan had…") or
    left out: never as ahead, worth saving or an idea for the free time. An untimed line with no part of the day in
    its words is not called past.
  - A tentative stay is "tentative" or "not confirmed", never "yet", "still" or any word that says a confirmation is
    coming; the stay's own words on a plan trip are "(tentative: not confirmed)" and "TENTATIVE: not confirmed".
  Japan's prompt is unchanged.
- **No dash inside a sentence (Batch 234g, Dec 20 2026).** The seven-call check of 234f passed, and every answer
  joined its sentences with dashes. In every answer on a plan trip, no dash inside a sentence (an em dash, an en dash
  or a hyphen with spaces round it) joins two thoughts or sets off an aside: a full stop, a comma or brackets do that
  work, a date range is "Mon, Dec 21 to Fri, Dec 25", and a hyphen inside a word stays. The text's own examples of
  an answer have no dash either: "five nights, Dec 15 to Dec 20", "in the same week of 2021 to 2025" (234g-2).
  Japan's prompt is unchanged.
- **Near the hotel, a place found online gets no street (Batch 234h, Dec 20 2026; since 234i, the fallback).** The paid check of 234g met its
  measure; one answer gave three places found online a street that was not theirs, each from a page: a page can give
  one place another's street. Replacing 234e's rule: near the hotel, a place found online is given by its name, what it
  is, and how far or how long a walk only as a page Scout opened says it; never its street, its address, an alley, or
  that it is "on", "off" or "at the end of" a named street. The hotel's own street, from the plan, may be said, and
  where a place is from the hotel only in the words a page gave for that place. Asked where one named place is, Scout
  searches for that place by its name and gives the address as its own page or a map listing gives it, said as found
  online. Japan's prompt is unchanged.
- **Near the hotel, places from Google around the hotel (Batch 234i, Dec 20 2026).** 234h's paid check did not meet
  its measure: one answer put a chocolate shop "on your own street", from a web snippet, and it is on another street.
  Two rules about streets moved the fault each time, so the answer now comes from a source that is true. A plan trip's
  Scout has places_near_hotel: real places of a kind near tonight's hotel by the plan (the stay RIGHT NOW gives the
  person asking), or a hotel in the plan they name, from the same Google place search places_near_me uses, each with
  its name, how far and which way from the hotel, whether it is open now and its rating, and no address. The hotel's
  point is the plan's own when the stay holds one; otherwise Google's for its name and address, found once and kept
  while the server runs. The phone's position is never read by it. Asked what is near the hotel, Scout calls it once
  or twice with kinds that fit and names two or three of the places it returned, each with how far and which way in
  its words, said as from Google, not the plan; a web search may add what one of them is, in one clause, never where
  it is, never a place the tool did not return, never a length, size or price of one thing said of another. No street
  for any place, the hotel's own included. When the tool gives an error, Scout says it couldn't measure from the
  hotel and answers by 234h's rule, which also still answers "where is X". The length rule reads 80 and 100 words.
  Japan's prompt is unchanged and the tool is not offered on a trip read from a sheet.
- **Near the hotel, two or three places in the whole answer (Batch 234j, Dec 20 2026).** 234i's paid check was honest
  in all five answers, and three named four or five places: Scout called the tool twice and took two or three from
  each call. Scout now calls places_near_hotel once, with the one kind that fits the question best ("things to see"
  when they ask what is near; "coffee" when they ask for coffee), and a second time only when they asked for two kinds
  of place. It names two or three places in the whole answer, and the tool's own words say the same, counting every
  call. Japan's prompt is unchanged.

---

## 26. WanderMints: the day's short story (Dec 5 2026)

Ken named them (Dec 5): "The name of these little trivia items are now "WanderMints.""

Ken (Dec 5): "The dream of the Easter egg constantly was a story about the location that is short, fun, interesting,
unexpected." And: "an Easter egg pops up for a few seconds and is quick to dismiss when a person opens up the app for the
first time each day. It might even have a small button that says "want these to stop"? It is never self-referential".
Japan's surprises sat on one screen, gave up on a slow load or an early touch, found people by a name that had changed,
and recorded nothing: nobody saw one.

- **The card.** On the first open of a person's day (their phone's date), once the person has had Home to
  themselves for six seconds, a card slides up just above the bottom bar (Batch 232r: never on a day page, never in a
  screen's first six seconds (Batch 255; it was a minute, and from Dec 21 to 28 people rarely stayed a minute), counted again from a new screen, from Wander coming back to the front and from Scout or
  another card going away; never while the person scrolls or types, nor while a box on the screen holds words not yet
  saved or sent; it had risen over a day's page and over Home's card as people read them). Scout's nightly ask holds
  it back only from 5 PM on the phone's clock, when that ask can stand in Scout's card (Batch 255: before 5 PM the mint
  gave way all day to an ask that could not show, so Larisa saw none on Dec 21, 22, 25, 26 and 28). Home stays visible. Left, a photo of the city; right, one or two sentences, 25 words at most, no
  heading. Along its foot, three separate buttons with space between, each 44 points tall, in Ken's words: "Later",
  "More?" and "Want these to stop?" (Batch 232r: they had been three small underlined words run together). In the
  lower right corner, smaller still, "WanderMint®" (Ken: "a smaller finer text of WanderMint with a registered trademark
  symbol to the right of it, which would be a joke, not a legal statement"). The card is periwinkle, #e6e8fd, a light
  pastel no other screen uses (Ken: "so it pops without being garish … make sure there's contrast with the small text"):
  its words are #262a52 (11:1), its buttons and mark #4a4f86 (6:1). It fades once there has been time
  to read it once: 3 seconds and 0.4 of a second a word, never under 8 seconds and never over 30 (Batch 165: it had been
  8 seconds whatever its length; the line about where mints are kept counts as nine words). Faded with no finger ever on
  it, it has only faded: not done for the day, it may come once more on another open; faded so twice, it is done for
  the day (Batch 232r). A mint that belongs to no city has no picture
  box, where an empty one had stood. A finger resting on it holds it; the ✕ in its top right corner (Batch 183, Dec 12 2026: Ken, "The wandermints need a clear way to be dismissed immediately. The classic is an X"), a tap anywhere else (which still does its job) or a swipe down closes it.
  Later opens that day show nothing. A mint cut short comes back: if Wander is left before the card fades or is
  closed, its seconds stop, start over on the return, and a fresh open that day shows it again as the day's first
  showing, recorded as shown once (Batch 163: it had been gone for the day, and could be recorded as faded behind
  another app). A card left up overnight goes, and the new day's comes. On a person's first three mints the card
  adds one small line under the words: "Each one is kept in Settings, under My WanderMints." (Batch 163: the learning
  walk's new person looked for a mint in History.) Never on the sign-in or invitation screens, never on Japan 2026, and it waits while
  Scout's panel, a group message, the Face ID card or the welcome stands in its place (Batch 156: it had covered "Set up
  Face ID" on a new person's first visit). On a phone that already holds the day's mint it wins over the other
  once-a-visit offers. A new person's first mint waits for the tour's offer (§17.1, Batch 162), and a mint is recorded
  as shown only once it is on screen with nothing over it.
- **Later** brings it back once, on an open at least 15 minutes later, without the Later button. Gone at midnight.
- **Want these to stop?** ends them for that person. The card answers "Stopped. To get them back, turn on “A WanderMint
  each day” in Settings." for 6 seconds, with "Undo" under it, then leaves (Batch 156: it had closed without a word;
  Batch 163: 3.5 seconds and no way back but Settings). "Undo" turns them on again and puts the day's mint back as it
  was, with its time to read. Settings → "A WanderMint each day" brings them back (§17.2).
  Tapped while Settings is open, that switch turns off at once (Batch 159).
- **My WanderMints** (Ken, Dec 5: "a place for people to get back to all of their WanderMints … in the settings … a
  button that says My WanderMints"): in Settings, just above that switch, "My WanderMints ›" opens /mints: every mint of
  theirs from their first day through today, newest first ("Today", then "Wed, Dec 9" and so on), each as the day, then
  the words with "More?" inline at their end, and nothing else (Ken: "keep only the more button next to each. Even
  inline"). Never a later day's. Below the list, "The next one comes on Fri, Dec 11."; before the first, "Your first
  WanderMint comes on Mon, Dec 7." After a stop the line reads "WanderMints are off. To get one each day again, turn on “A
  WanderMint each day” in Settings." and names no next day (Batch 156). Kept whether or not the person asked to stop them.
- **More?** (Ken, Dec 5: "a third button under the Easter egg: "More?" (Which should go to a web page that is the best
  continuing info on the subject)") opens the better of the story's two checked pages outside Wander (on an iPhone,
  Safari's sheet; Done comes back) and closes the card. Which one: the story's `more` (the first page unless 1); a
  story about one person or one event opens the page about them. Ken's "/stories" record says "opened More".
- **The stories** (backend/src/data/eggs.ts): written by Claude, no AI in the app, each fact read on two pages opened
  before it went in, both kept beside it. "Then": history and oddities. "Now": where people go now, with proof a
  reader could check (a Michelin listing, a world record, a famous visit, a chart). Never "here", "tonight", "you'll
  love", never about itself, never a bar or drinks among the "now" stories. Pools: Vietnam before you go (24), Hanoi
  (41 since Batch 163: 22 "then", 19 "now"), Ho Chi Minh City (7), Hanoi early (9), Hué (13 since Dec 5, 19 since Batch 170: 10 "then", 9 "now") and Hoi An (13 since Dec 5, 18 since Batch 180: 10 "then", 8 "now"); Siem Reap (13 since Dec 6, 28 since Batch 182: 15 "then", 13 "now"), Shiga
  Kogen (12) since Dec 6, and Tokyo (6 since Batch 187: 3 "then", 3 "now").
- **Who gets which** (services/eggs.ts, pure): from the trip's whole list of people, joined or not, so a person joining
  changes nobody's stories. A day's pool is the person's own city that day (§22.7); before their first day, the
  country's. The four
  youngest mostly "now" (a "then" every third day), the rest the other way round (`TripPerson.eggLane`). Two
  people never get the same story on the same day; nobody gets one twice; a pool run dry gives none. From Dec 7 (the
  invitations) through each person's last day.
- **The new pick, from Dec 9** (Batch 155, Dec 7 2026; the constant `NEW_PICK_FROM`, the day after the deploy by
  Vietnam's date): each person took the first story they hadn't had, so four or five went round one family while nine of
  Hanoi's twenty were shown to nobody. Days before it keep the old pick exactly, so no story already shown changes. From
  it, each day: a story dated for that day (`on`: Tầm Vị Dec 24, the day her sheet has "1pm Tam Vi"; Hỏa Lò Dec 25,
  Backroads' optional visit; the Hải Vân Pass Dec 28, Backroads' ride over it) goes to the first person in its pool who
  wants its kind, else the first in its pool, and is never given on another day; then each person, in the list's
  order, takes the story of their pool and kind (the other kind if theirs is dry) shown to the fewest people so far, not
  had by them and not taken that day, ties by the file's order. Every Hanoi story is now shown at least once.
  A check written apart from the rule (`placeCheck`, never calling it) confirms each story's pool is a city where they
  sleep that night, the night before or, only when the night before has none of theirs, their next night. No story states a timetable: the walking street and the Dragon
  Bridge say "on weekend nights", with no hours.
- **Each person their own, from Dec 11** (Batch 163, Part C; the constant `OWN_FROM`, the day after the deploy by
  Vietnam's date. Ken, Dec 7: "I don't really want overlaps between people … mine can be copies … Think of it like
  each person getting their own fortune cookie after the meal"): days before it keep the pick above exactly. From it,
  everyone but the person on the "preview" lane (Ken) picks first, by the same rule, and a story counts as shown only
  when one of them has had it. Ken picks last and uses nothing up: from the end of the file, not one he has had, and
  not one handed out that day while another is left. A dated story goes to one of the others and to Ken as well. With
  Hanoi's 41 stories no two of the others get the same Hanoi story on any day (40 person-days, 40 stories, on
  production's people and places). With Hué's 19 (Batch 170), the same holds in Hué: its 18 person-days on Dec 26 and
  27 get 18 different stories. With Hoi An's 18 (Batch 180), the same holds on Dec 28 and 29, and with Siem Reap's 28 (Batch 182) on Dec 30, 31 and Jan 1 (27 person-days, 27 different stories), and with Tokyo's 6 (Batch 187) on Jan 7 and 8 (6 person-days, Ken's two included, 6 different stories). A city needs as many of each kind as its people will ask for, since a person's kind is
  tried before an unshown story of the other kind (Hué's 18th was a "now" for that reason). The country's pool
  still shares (24 stories for the days before anyone lands).
- **Trying them early** (Ken, Dec 5: "please start Hanoi based Easter eggs for me now … not copies of what I will get
  but still fun, interesting"): a person whose lane is "preview" (Ken) gets nine extra Hanoi stories, one a day from
  Dec 5 until their own first day, never one of the Hanoi pool's. They're laid over the table after it is made, so
  everyone else's stories are what they would be without it. Ken's guideline the same day: "Keep them clear and
  simple", read once within the 8 seconds. The next four days' cards are kept on the phone, so a first open
  with no signal still shows today's.
- **The record, for Ken** (Ken, Dec 5: "give me a way afterwards to check whether/when they saw eggs. They might not
  open the app or the app may fail"): per person per day, the times of: opened Wander (only on a day that has a mint, or
  when the phone couldn't ask; a trip with none, like Japan, records nothing), card shown, held, closed, faded,
  Later, back again, stopped, and "failed" with its reason (no signal and no saved copy; the server didn't answer).
  Times are the phone's when it was seen (sent later if there was no signal), the server's if the phone's clock is
  off. No words or places are kept. Table `EggEvent`.
- **Ken's view**: on Home, under the trip's header, "Everyone's WanderMints today ›" (the trip's organizer only) opens a
  page: each person on the list, today's story in full, and what happened ("Not in Wander yet", "Not opened", "Opened
  9:02 AM, story not shown", "Shown 9:02 AM, held to read", "back again 9:20 AM", "asked to stop them"); "Earlier days"
  lists each past day the same way, each mint with "More?" inline. Before the stories start it says when the next one is. Times are in Ken's phone's zone.
- Where: routes/eggs.ts (upcoming, event, others, mine), services/eggs.ts, data/eggs.ts; phone components/EggCard.tsx
  (mounted in App.tsx beside the bar), lib/eggs.ts, components/EggSettings.tsx, components/EggOthersLine.tsx,
  pages/EggsOthersPage.tsx (/stories), pages/MyMintsPage.tsx (/mints). Tests: backend/tests/eggs.test.ts (the table, the rules each story keeps, and a
  guard that a screen draws the card); trip-data egg-walk.mjs (a real browser, 38 checks) and batch163-walk.mjs (the
  kept line, Undo, a mint cut short, "Later", a card left overnight; 66 checks at 393, 402 and 440).

**Batch 232r part two (Dec 21 2026).** A risen WanderMint leaves the moment the person is on another screen, on both
Homes; that leaving is recorded as nothing (not seen, not done, not one of the day's two untouched fades) and it waits
for another open. A tap outside it that opens another screen is that screen change; one that stays on the screen
closes it 0.35 s later, as "closed". Then the lead's ruling: it rises on Home only (both Homes), never on Notes,
Budget or any other screen (lib/eggs mintMayRise). The help: "One may come up on Home each day, once you have been
there a minute and are not scrolling or typing. Left alone, it leaves by itself and may come once more that day."
Batch 255 (Dec 28 2026): "…once you have been there a few seconds and are not scrolling or typing."

## 27. Following a Trip from Home (Batch 220, Dec 18 2026)

Friends at home asked to follow the December trip. Ken (Dec 18 2026): "they should see Larisa and my trip". His three
rulings: bookings, papers and Budget for them: "No"; Scout: "Yes, but only about travel itinerary logistics for Larisa
and Ken"; shown to the others on the trip: "No because they're only following [Larisa and] me, not the others."

- **Letting someone follow.** People → Add someone → "Following from home" beside "Coming on the trip" → their name.
  Only the trip's planners can. The sheet says "{Name} will see your days, flights and hotels. No bookings, papers or
  Budget." and has one button, "Send {name} the message" (no camera code: they are not beside you). Someone already on
  the trip can't also follow it: "{Name} is already on {trip}."
- **Their link.** The page reads "Follow along from home", "{the sender and the trip's other planners}'s trip", and
  the button Let’s “go!” (Ken, Dec 18 2026: "People say home don't really go anywhere so it's fun but not literal. At
  minimum, Put go in quotes"; seen once, on the link's page; a traveler's link keeps "Let's go"). Someone already in
  Wander keeps their own trips: the followed trip is added and the trip chooser offers
  each. The trip they travelled on themselves is whole, as it was.
- **A link works until its person is on its trip.** A personal link used to retire the moment its person used Face ID
  after it was made. Someone who already uses Wander does that before they open a new trip's link, and was then told
  the link "has done its job" with the trip never opened. Now a link not yet opened, for someone not yet on its trip,
  stays good; once they are on the trip the old rule holds (routes/auth.ts linkRetired; tests/people-links.test.ts).
- **What they see.** Home and every day as the person who sent the link sees them: that person's days, cities,
  flights, hotels by name, and weather. Home says once, above the day, "You're following {names} from home." The bar
  holds Home and Today (and Scout, once it answers them). Home's links are the weather and the whole trip.
- **How it is worded.** Nothing is said to them as "you". A landing reads "{names} land at…" ("{name} lands at…" for one
  traveler, Batch 215d), a flight "Their flight",
  the forecast "where they sleep", a line's owner by name alone ("Ken & Larisa", never "Yours"). A day's summary is
  read about the travelers: "your" is "their", and a sentence that sends the reader to a booking is left out.
- **What they never get.** Booking and confirmation codes, prices and who paid (dropped from every answer the server
  gives them, and a code said in words becomes "…"), the plan's deadlines ("Free cancellation ends…", so the whole
  trip has no "Dates to keep in mind" for them), papers, Budget, notes, to-dos, the phrase card, Convert, packing,
  WanderMints, History, People, Tell Ken, and any button that adds, changes, sends or calls
  a car. No notice reaches their phone. They change nothing on the trip.
- **Photos (Batch 221; Ken, Dec 18 2026: "yes to andy and Julie").** They see only photos that are shared AND were
  added by one of the people they follow (the person whose link they opened and the trip's other planners: the names
  their sign-in gives them). Never a photo kept back, never one from anyone else on the trip, shared or not. Home: under
  "You're following {names} from home.", a card "Photos from Ken and Larisa" with the newest photo's day and the four
  newest; a tap opens Photos; no card while there are none. Photos (/photos): "Photos from Ken and Larisa", the same
  days and grid, each photo with its taker's first name, the viewer with "Save to my Photos" and the send button at its
  top (Batch 252) and nothing to share, keep, caption or delete, and no Select, no strip of days and no rows for days
  with none (Batch 252); with none, "Ken and Larisa haven't shared photos yet." A day's page: the day's such
  photos, read only ("All photos ›", no "+ Add photos", no box, no sample); a day with none has no photo row. The server
  holds the rule: their list leaves the rest out, and the picture of any other photo answers 404 exactly as an unknown
  one does (services/tripPhotos photoAudience and maySee); adding, sharing, keeping back and deleting stay refused by
  the gate. /story stays kept from them.
- **Their morning, and reacting (Batch 222).** Whenever the trip's today or yesterday has such photos, Home's card is
  "Yesterday in {city}" (the followed person's city that day, the trip's own yesterday whatever their phone's clock),
  that date under it ("Sun, Dec 20"), and up to four of that day's photos, the first twice as wide; once today has any,
  "Today in {city}" with today's. A tap opens Photos at that day. Otherwise Batch 221's card as above. In the viewer
  they react to what they are shown (§3.8.2), from the full set too; their reaction and name reach Ken and Larisa only,
  never anyone else on the trip, and they receive no other traveler's reaction or words. They write no words: no box.
  PUT and DELETE /api/trip-photos/:id/reaction are the one thing added to what a follower may change (MAY_CHANGE);
  words, removing words and the "seen" stamp stay refused.
- **Who is shown them.** The trip's planners see them last on People as "Following from home". Nobody else is shown
  them anywhere: not on People, in counts, in "seen by", in Tell everyone, in reminders or in Scout's list of who is
  on the trip.
- **Scout.** Built and off. For a follower Scout is given a rule with each question: answer only about the followed
  people's itinerary (where they are, flights, trains, hotel names, what a day holds, the weather), by their names;
  never a code, a paper, a price or anyone's notes; change, keep or send nothing. Every tool but the ones that read
  the plan, a place, the weather or the web is refused to them. It is a rule Scout follows with the whole plan in its
  reading, so it is checked with real questions (a paid run, Ken's yes first) before it is switched on; until then a
  follower's Wander has no Scout button and Scout's route answers "Scout isn't answering for people following from
  home yet."
  **Their plan text (Batch 220c, Dec 24 2026).** The paid check showed the whole plan reaching a follower's Scout:
  seats, room notes, deadlines, other families' landings and hotels, prices, passport and visa lines. Ken's ruling is
  "only about travel itinerary logistics for Larisa and Ken", so the plan text a follower's Scout is given is now cut
  to that, at one place (services/follower.ts planLinesForFollower, beside withoutBookings): each line the plan's
  builder makes says what it is and whom it is for, and the cut drops deadlines, to-dos and reminders, health lines,
  every line for people other than the ones followed (a line for everyone stays), seats, rooms, booking parts, prices,
  and passport or visa sentences. A line it can't read fails closed and is left out. Hotels by name with their phone
  numbers, flights, trains, rides and the day's plans of the people followed stay. A traveler's text is unchanged by
  one character (tested by its hash). The check after the fix: 7 of 8 questions passed; asked when another traveler
  lands, Scout declined that person's own flight and offered the flight that traveler shares with Ken and Larisa. So
  Scout stays off for followers, and nothing more was asked (tests/b220c-follower-plan.test.ts; the questions and
  answers: trip-data december-plan/follower-scout-exam/RUBRIC.md, kept private).
- **One gate.** Every request passes services/follower.ts followerGate before any route. Judged per trip: an address
  that names a trip goes by their place on that trip; one that names none goes by the trip their Wander is on. A
  follower's read of a kept-back page and any change but their own Wander's (sign-in, which trip is open, this
  phone's reports) answers 403 "You're following this trip from home. That part of Wander is for the people on the
  trip." The phone holds the same two lists (lib/following.ts) and doesn't ask for what would be refused.
- Where: backend services/follower.ts, routes/people.ts (add), routes/auth.ts (join, /me: follows, followsNames,
  followsTripId, scout), routes/guide.ts (summaries), routes/chat.ts (Scout's rule and tools); tables trip_members and
  trip_invites: role "follower" and follows_traveler_id. Phone: lib/following.ts, contexts/AuthContext (viewerOf,
  useFollowing, whoseWords), TripOverview, HomeLinks, DayPage, WholeTripPage, WeatherDaysPage, DayForecast, TripGlance,
  BottomNav, PeoplePage, InviteSheet, JoinPage, SettingsPage, App.tsx. Tests: backend/tests/follower.test.ts (the gate
  per trip, both lists held alike, codes and prices, summaries, Scout off); trip-data b220-walk.mjs (a real browser:
  Ken makes the link, the invitation, Home, all 26 days, a flight day at three clock times, the server asked directly,
  the chooser, a stale Home Screen app, who is shown them; 393, 402 and 440).

## 28. Starting Simple (Batch 224 and 224b, Dec 19 2026): BUILT, BEHIND A SWITCH, OFF

Ken (Dec 18 2026): "look for ways to enhance wander's and/or scouts proactive ability help people to start simple, see
value, then see more. It's analogous to an old technique in conventional s/w to start with a smaller set of menu
options that increase over time."

**Nobody sees any of this yet.** It shows only in a build made with VITE_START_SIMPLE=1 (frontend/src/lib/startSimple.ts);
production is built without it, and its bar, Home, tour and tips are as §1.4, §2.1 and §17.1 say. The switch-off build
was compared screen by screen with the build before it: same words, same taps.

**Named people first (Batch 232n).** The switch takes a value at build time. Unset or empty: off, and the build is byte
for byte production's. "all" (or "1", as earlier builds used): on for everyone. Any other value: a comma list of account
names, matched whole with case and spaces ignored; everything behind the switch shows only to a person signed in under
one of them, and everyone else gets production's screens word for word. The list is set only in the deploy's build
settings, never in the repo; the names are then in the app's code, as any word on screen is. It is decided when Wander
loads, for the person signed in on the phone then: before anyone is known (an invitation, a first open after joining)
every screen is production's. A person signing in with Face ID where no one (or someone else) was, whose answer is not
the build's at load, has Wander load again from the sign-in page before Home is drawn, so their first Home is the right
one (pages/LoginPage, Batch 232o; it read production's Home until the next open); an invitation's own page loads Wander
again after its sign-in. When someone else signs in on the same phone and their answer is not the same, Wander loads
again (components/BottomNav, the one screen part every signed-in screen has). After a Face ID sign-in on a Home Screen
app that holds no copy of the plan, the map works out the person's own stops again when the plan arrives, and the bar
reads their first day again (Batch 232o: the map kept the whole group's route when Home's days came first, and the bar
kept four buttons until a tab was tapped). Between that sign-in and the new load the phone shows only the app's
background (Batch 232p: on a slow signal the old page drew production's Home, a WanderMint over it, for a second and a
half before Ken's new Home; App QuietWhileLeaving, lib/startSimple leavingForReload). Ken's account first, his approval on his phone,
then everyone.

**For a person who knew the old Home (Batch 232m).**
- Deadlines stay on Home. The new card shows production's deadline lines, in production's words, for the people
  production shows them to, over production's span of days. A deadline on its day ("Today" for a free-cancellation
  window, where the switch-off card says "Last day", Batch 232m-7; "Deadline") that asks for an action (a booking that
  opens today) is first in the card, above today's own lines. One that asks nothing (a free-cancellation window, "Nothing
  to do unless plans change.", or "Ended" once its time has passed today) goes first in the deadlines block, in the same
  row, under "Deadlines today and in the next few days" when later ones are listed, else "Deadline today" ("Deadlines
  today" for two or more), the next few days' rows under it (Batch 232m-9: above her lines it pushed her day's second
  line under the bar on the morning she flew). The next few days' ("Deadlines in the next few days", "Just passed", "Now
  in effect") are after the others' plans, before tomorrow. The rows have the switch-off card's own words, but for that one word. A deadline on its day
  has the look of a row under "Deadlines in the next few days": at the card's left edge, its label amber and inline
  before the title ("Today · Free cancellation ends · {hotel}"), its lines under it in the same sizes and colours, with
  no left column and no indent (Batch 232m-8: one kind of thing, one look). The day page already showed the deadline on
  its day in both builds.
- One note, once: "Home has a new look", then "Your own plans for today come first. What the others are doing is right
  under them.", "Ask Scout anything from the row near the top.", "History is now called What changed." and "The plan
  itself is the same.", and one button, "Got it". A small sheet over the new Home, the Home visible behind it. "Got it",
  a tap outside it or Escape closes it, and it never comes back on that phone. It shows on the first open of the new
  Home, on a phone where production's Home had been drawn before (it keeps a copy of the person's to-dos there; the new
  Home keeps a count of its visits). A new person's first open has neither, so they never see it. It takes the visit's
  one ask: the day's WanderMint, Scout's nightly ask, a tip and Face ID's card wait for the next open.
- The day's WanderMint and Face ID's card read Scout's tips as Home shows them. Home under the switch never shows the
  "ask" tip (Scout's card is there), and both had been giving way to it on every visit.

With the switch on:
- **The bar grows.** Ken's order stands: Home, Today, Notes, Scout, Budget, Convert, Phrases. A person's bar shows the
  ones they have, in that order. Home, Today and Scout always. Convert and Phrases from the day before the person's
  own first day until the trip ends, or once opened (each only while the trip offers it, §23, §10). Notes once the
  person has a note of their own on any trip, or once opened. Budget for a planner, anyone who has added a payment on
  any trip, or anyone who has opened Budget. What a person already has in Wander counts, found on any open, read only.
- **More**, last, while any of the four is off the bar: three dots over the word. Its sheet lists only what is off
  the bar: "Notes · A line about your day, written or spoken", "Budget · Who pays next", "Convert · Turn a price into
  dollars", "Phrases · Everyday lines to show someone". A tap opens it and puts it on the bar for good. Someone
  following from home keeps the bar §27 gives them, with no More.
- **A button that joins is said once**, in one line above the bar for six seconds of being seen: "Convert and Phrases
  are on the bar now, for Vietnam.", "Your notes are on the bar now.", "Budget is on the bar now." (one of Convert or
  Phrases alone: "Convert is on the bar now, for Vietnam."). A phone's first drawing says nothing, so nobody hears a
  line at the switch's flip. The line waits while a card or sheet covers the bar's foot.
- **Home leads with what's next**: the trip's name, the person's dates, today's weather; the row of controls (no "Go to
  today ›"); today's card, its NEXT two lines at most, TOMORROW from 5:00 PM on the trip's clock; then the map, the
  calendar, and one list whose rows show only when they apply (to-dos, weather, the whole trip, the story, people,
  "A backup of your travel papers" as a plain row, WanderMints, then "What changed in the plan" for anyone not a
  planner, or "Recent activity" for planners, opening in place). On the new Home (Batch 236 A) the list ends "How
  Wander works" (under it "What each screen is for", opening the help) then "What changed" for everyone, a planner too
  (its newest line under it, where the planner's "Recent activity" row stood under the same name), and, for Ideas for
  Wander's members (Ken and Andy), "Ideas for Wander" at its foot. The border's papers card shows on Home and the
  landing day's page only for someone who has kept a paper; for everyone else the way in is the list's row (Batch 231b).
- **A traveler's first screen** (Batch 232; someone following from home keeps their Home). At the very top, the trip's
  map, 180 pt tall (production's is about 236), the whole route in view, its taps as production's; it is the page's one
  map (Batch 232j; Ken, Dec 20 2026: "such a beautiful trip overview. It's hard for me to do anything that makes it
  secondary"; Batch 224 had drawn it under today's card). Under it, the top's two rows, the same for a planner and for
  everyone else (Batch 236 A; Ken, Dec 21 2026: "Almost a half inch wasted space at the top where the name and the gear
  are"): row 1, 44 pt, "Good morning, Andy." by the phone's clock (morning 5:00 to 11:59 AM, afternoon noon to 4:59
  PM, evening 5:00 PM to 4:59 AM) at the left, and at the right search and the gear, each 44 by 44, the gear's edge on the cards' edge; row 2, one line of small words in the
  dates' colour, the trip's name, a clear space and a drawn chevron (the trip picker, its 44 pt reach 1 pt above the line and 23
  below, row 2 sitting 3 pt lower so the reach stays 10 pt clear of the greeting's words: a touch snaps to a control up to
  8 pt away), " · ", the short dates ("Dec 14 – Jan 8"); a long name is cut with "…", the dates
  never; a planner with something to review has a quiet chip at the row's right end, "3 to review ›", its 44 pt reach
  downward only (row 1 is always the greeting, search and the gear, the greeting never cut). Until the plan is on the
  phone row 2 keeps its height while the plan's answer is awaited, and closes once the answer is that it isn't there
  (Scout's card then one gap under the greeting). After the trip, under "Welcome home", there is no greeting: the trip's name stands in row 1 and the
  dates alone in row 2. A stop the map can't show is said under row 2. "?", "What changed", the person's name, the
  Ideas chip and the first-visits line "This is your trip, day by day." are not on the new Home's top: the list's last
  rows, Settings' "Your profile" (How Wander works: "Tap the gear at the top of Home, then Your profile") and the
  Ideas row reach them. From the map's foot to Scout's card: 90 pt (208 before; 80 in round one, before the name's reach was kept clear of the
  greeting), 92 with "N to review". Then Scout's one card (Batch 236 B;
  Ken: "split scout that's confusing"), 91 pt tall: line 1, 44 pt, the bar's Scout glyph and "Ask Scout anything about
  the trip", a button (never a text field: nothing on Home brings up the keyboard) opening Scout with its box empty,
  the one thing on Home outside the bar that does; under a hairline, the questions by the trip's clock as chips in one
  row that scrolls sideways, each one line of words and 44 pt to tap, asked at once when tapped, the row's right edge
  fading so a chip it cuts reads as more this way, no scrollbar. By day (before 5:00 PM on the trip's clock) four: "What
  should I wear today?", "Where is everyone right now?", "What's for dinner tonight?", "What are we doing tomorrow?";
  from 5:00 PM "What are we doing tomorrow?", "What time do we start tomorrow?", "What should I wear tomorrow?"; on the
  person's last day the questions about tomorrow are left out, and from 5:00 PM that day "When is my flight home?" and
  "How do I get to the airport?" while a flight of theirs is still ahead (Batch 232b). With no plan on the phone, no
  question for the hour, or after the trip: line 1 alone, no hairline. Then today's card: the photo band, "TODAY · MONDAY, DEC 21", the city, and under it today's weather where
  the person sleeps ("49–62°F · no rain forecast", "71–75°F · rain 60%, 0.3 in"; it opens Weather, day by day; no
  forecast, no line, and once it is known there is none to be had the band is no taller than its words, Batch 232b);
  On a day with two cities the band names each beside its numbers, the city the person is in now first ("Hanoi: 54–63°F
  · rain 20% (under .01")", the rain amount as the switch-off Home writes it; Batch 232f). Where the switch-off Home's
  line says the other forecasts don't share a city's rain, the band says it in the same words beside that city's rain,
  kept together on one line: "Ho Chi Minh City: 79–92°F · rain 49% (.12") (other forecasts drier)", or "(forecasts
  differ)"; those are the only two it writes (Batch 232m-4: a fresh reader found it dropped). Each city's line is a
  block with a hanging indent of 14 pt, so a part that wraps ("(other forecasts drier)") sits indented under its own
  city's first line and never reads as the next city's (Batch 232m-5). On a Backroads day the band
  carries, under the weather, the switch-off card's own sentence with a comma where its dash is, "With Backroads today,
  day 2 of 8. Their guides lead the day." (Batch 232i; the comma, Batch 232m-8). The band's words start 30 pt from its top on every day, and the band (at least 104 pt) grows
  down for a second city or the Backroads line (Batch 232i; the label had stood 20 pt higher on a two-city day). With no
  photo coming (the server answered with none, or the answer or its picture failed, and the phone keeps none) the band
  is its words with 12 pt above and 12 below, no caption row; while the photo's answer is out it keeps the photo's
  height, so a photo arriving moves nothing (Batch 236 C).
  "NEXT FOR YOU" (or "FOR YOU TODAY" once the first line's time has passed, Batch 232c; "YOUR DAY, IN ORDER" when any
  listed line has no clock time, as on a Backroads day, since Next goes by the clock and Wander cannot know such a line
  is over, Batch 232m-7) and the person's own lines
  still ahead: all of them when five or fewer remain (Batch 232i; it was three, and Dec 26's bike fitting and 29-mile
  ride were off the card); with more, the first five, the next timed one today always among them (when none of the
  first five has a time and a later own line today has one, that line takes the fifth place; Batch 232g's rule), then
  one row "and 2 more today ›", the count every own line left today that is not listed, in the rows' colour and size
  and 44 pt to tap, that opens the day page at the first of them (Batch 232m-5; it replaces 232j's "Later today ·
  {the next one's words} ›" over a list that is all today, and 232m-4's "and 2 more ›" under it). When every own line
  left today is listed, or the day has none, that row reads "See all of today ›", in the same style and place, opening
  the day page: the one way to the rest of today, and no "See all of today ›" anywhere else on the card (Batch 232m-7:
  an underlined one under the deadlines, about 380 pt below, opened the same page in another style).
  Under it, the own lines' last row: "+ Add a place or a plan" (Batch 254; the backlog after Batch 241, item 4: Home
  never said a plan can be added), one quiet row in the link colour, 44 pt to tap, that opens today's page with its form
  open and in view (`/day/<today>#add`). Not for someone following from home. No new section.
  Each line (time,
  name, place) opens its line on the day page, and with them stands every flight or train
  of the person's own that day, and a line of the plan's own that names a flight ("Flight to Siem Reap, 2 hours (the
  time can change)", Batch 232c), passed or not, in the day page's words for that line (its number in them) and in its
  place in the day, until the day ends (Batch 232b), or on the December plan until every ride of the person's own that
  day has ended (Batch 245 C, lib/homeFirst ridesDoneAt): the flights, trains and landings leave the card, and so does
  the border's row ("Entering Japan today · If the officer asks ›"), so in the evening Home leads with tonight's hotel
  and its address (Jan 7 at 9:00 PM it listed the 7:05 PM Kagayaki 514, arrived at 8:23 PM; Jan 2 from 3:00 PM it led
  with the 5:45 AM landing and the 8:33 AM train). A ride ends at its landing (a flight), its own end, or two hours
  after its start with none; the last ride in the day's order must have a time (Dec 30's untimed "Flight to Siem Reap"
  keeps everything as before), an untimed ride before a timed one has ended when that one has, and a flight landing as
  the day's last ride keeps them an hour more, for the belt. A line with no time is behind the person, and not drawn, the way
  the day page orders it: a check-out from noon, a line before a timed line that has passed, and on the person's last
  day from 5:00 PM every line but the evening's (Batch 232c). On a day the person lands with one hotel tonight
  (Batch 232c): the landing line, the plan's own line for the ride when it names one, then ONE box: "Tonight · {hotel}",
  its address whole, "Show a driver the address", and, while the switch-off card would show its way from the airport
  (from the landing until four hours after, not before a connection has left), the switch-off card's own sentence,
  "Getting from Hanoi Noi Bai to {hotel}: the plan doesn't say." (or its head over her hotel notes' own lines), with
  "Ask Scout the ways to go ›" right under it as its one link, then "Directions in Maps ↗" from the airport; when the
  plan has its own line for the ride, that line says it and neither the sentence nor the link is drawn (Batch 232l: a
  fresh reader failed 232j because the card had kept the link and lost the sentence); no separate check-in line for that hotel and no second "Tonight" row; then the others' row. On any other day, too, a check-in line at tonight's one hotel is not drawn: "Tonight · {hotel}"
  says it (Batch 232d); on every night the plan holds the hotel's address, the row has it under it, whole, above the
  driver's button, so the box looks the same each night (Batch 232m-4; from Batch 232e it was on the first day of a
  stay only). The
  person's own landing, once its time has passed, reads as it did before: "10:25 PM You land at Hanoi Noi Bai (HAN)",
  never "You were due to land" (Batch 232e); where the plan gives its flight's number, the number leads: "10:25 PM
  XX 897 was due to land · Hanoi Noi Bai (HAN)" (Batch 232l); where it gives none, "10:25 PM Landing at Hanoi Noi Bai
  (HAN)" (Batch 232l-2, the lead's words). A person's own flight with
  both ends has "Lands 9:10 PM · {airport, terminal}" under it before it leaves, or "Lands 9:10 PM" alone when the line
  already names that airport and terminal (Batch 232i, each fact once), and from take-off to the day's end reads by the
  clock, "9:10 PM You land at {airport, terminal} · {number}" (Batch 232f), and after its scheduled landing "9:10 PM
  XX 258 was due to land · {airport, terminal}" (Batch 232l: the number is how a person finds the belt on the board;
  Ken, Dec 17 2026: "If you had simply put the flight number instead of the phrase your flight, I would know where to
  find my luggage by looking at the board."), never "Landed". The card's order is the same every day (Batch
  232g): the person's own lines; Tonight, one tinted box on every day (the row, the address by the rules above, the
  driver's button and beside it, on one row, "Directions ↗" to tonight's one hotel, a button of the same style and
  height (Batch 232f, its one link, Batch 232l; one row, Batch 236 C; one control style, after reader 236-A; a screen
  reader hears "Directions to {hotel} in Maps"), then a landing day's sentence for the way from the airport and its "Ask
  Scout the ways to go ›", in the rows' plain style); the others' one or two lines under "THE OTHERS TODAY", each one row laid out as an own line, the names first,
  the plan's words for the rest, no address and no "For …" line unless it has begun (below) ("10:25 PM Andy & Julie land at {airport}", "Andy &
  Julie check in · {hotel}"), or with three or more of their lines the count row under no label; the next few days'
  deadlines; and, a part gap under them, the switch-off card's own "TOMORROW · …" row, word for word (Batch 232f), but for its count: the whole row opens
  tomorrow's page, so the count reads "and 3 more ›" in the rows' colour and size (Batch 232m-5; it was small, grey
  and had no chevron), on its own line under the row's words, a row's gap below them, as "and 2 more today ›" stands
  under today's lines (Batch 232m-8: at the end of a wrapped line "30 minutes and 5 more ›" read as a length of time). A time starts at the heading's left
  edge. One left edge (Batch 236, after reader 236-A; Batch 232i's time column replaced): every row's words start at the
  card's inner edge, the same x as the band's words and Scout's glyph and first chip; a row with a time carries it on its
  own small grey line above the words, "6:00 PM", "Started 4:00 PM", "6:00 PM · was 5:30 PM". Each control is 44 pt to tap. The card's rows (Batch 236, after reader 236-A) have about 11 pt above and below their
  words, one line or two, and are 44 pt or more to tap; a list's rows are parted by a hairline, none above its first row
  or under its last; parts are 22 pt apart (32, then 24 until round two), each marked by its heading, box or rule, so no
  band of 24 pt with nothing in it stands on the first screen. A flight
  the plan gives no time (kind travel, "Flight to Siem Reap…") has the plan's first field for it under it, whole, its
  carrier ("{carrier} (Backroads books it)"); the plan's note, which says again the flight's length, the shuttle
  and the time change, is left to the day page (Batch 232i; Batch 232d had the whole note). A line that has begun and has
  no end says "Started" over its time while the day page keeps it as the line under way (an hour, or to its end); the
  person's last timed line of the day stays three hours from its start, as the day page keeps it (Batch 232r). A line of
  the person's own or of the others' that has begun, and whose place the plan holds, has under its words the place,
  whole, and "Directions ↗" to it from where the phone is, the card's small bordered button at the words' edge (one
  name for directions on Home, after reader 236-A); with no place in the plan, no link (Batch
  236 D, the slept-in moment: Wander never knows where anyone is; the plan knows what is under way and where). The
  others' begun line says "Started" too, while it is under way by the day page's own rule for its people. With no line of
  the person's own left today, the others' lines under way stand directly under "Nothing on the plan for you today.", in
  the order begun, above Tonight, and not again under "The others today" (the slept-in moment, after reader 236-A). With no line, "Nothing on the plan for you today." or "Nothing more on the plan for you today."
  and "Next for you: Thu, Dec 24 · 6:00 PM · {name} ›". When the person's next own line is tomorrow, tomorrow is said once
  (Batch 232h): at the card's foot, where the Tomorrow row stands on other days (Batch 232i: today first, "Nothing more
  …" and "See all of today ›" (Batch 232m-7), Tonight, the others, then tomorrow), and in place of the "Next for
  you: …" row, a label in the "NEXT FOR YOU" style, "TOMORROW · TUESDAY, DEC 22" (the day in the
  form of the "TODAY · …" label), and tomorrow's own lines as rows laid out as today's, up to three by Batch 232g's rule
  (the first timed one always among them), each opening tomorrow's day page at it; "See all of tomorrow ›" under them
  only when more remain; a flight of theirs among them has its landing under it before it leaves (Batch 232f's rule)
  and the bottom row's leave time ("Leave about 7:45 AM (Wander's estimate)", or the plan's ride to the airport and its
  time when that ride is not one of the rows); and the card's bottom "TOMORROW · …" row is not drawn. A later day keeps
  the "Next for you: …" row. A card with own lines today shows tomorrow's same lines (Batch 244, lib/homeFirst
  tomorrowPreview; which three, Batch 244 round two: the paragraph "Batch 244" above); the bottom row is left for a
  tomorrow with no line of the person's. A line has begun at its own minute (lib/homeFirst timedLinePassed: "Started
  5:00 PM" at 5:00 PM, as the day page), and a begun line stands above the lines still ahead, the Next box's included,
  by its start, with the check-outs and a check-in before a line kept first (lib/homeFirst begunFirst; Batch 244 round
  two: at 4:45 PM the 5:00 PM plan stood above the drinks begun at 4:30). On the person's own last day, when the plan holds no flight of
  theirs leaving, "Your flight home isn't in Wander." (Batch 232d), with nothing to tap under it (Batch 232e); with three
  or more of the others' lines, one row "What the others do today (n) ›", opening the day page with that row open; "Tonight · {hotel}" with one button, "Show a driver the
  address", whose sheet holds the hotel's name, its address in large type, its phone as a number to tap when the plan holds one
  (Batch 232r; the card's rows lie as drawn, and one may pass under the bottom bar), "Copy address", "Paste in Grab ↗" (where Grab
  runs) and "Maps ↗"; on a day the person crosses a border with a paper kept for it, one plain row "A backup of your
  travel papers ›" (the papers row's words) opening the papers kept (Batch 232b); on that day with no paper kept and at
  least one answer from the plan for the desk, one plain row "Entering Cambodia today · If the officer asks ›" (the
  country from the border) opening those answers alone, full screen under "Entering Cambodia today" and "Done": where
  you're staying with its address and phone, the flight you came on, when you leave, "From the plan in Wander.", and
  nothing that asks for a paper (Batch 232m-5; Ken, Dec 13 2026: "make sure that all of the information is available at
  a tap"). Nobody who does not cross that day sees either row. Each sits with today's own lines, after the last of
  them, directly above "and N more today ›" or "See all of today ›" (Batch 232m-9: after that row it read as a line left
  over after the list ended), under their titles when they have times, above Tonight, and
  never under the deadlines (Batch 232m-6: under "Deadlines in the next few days" it read as one of them), except inside
  the border's landing window (lib/borders landingWindow, the hours production's papers card is in its "landing"
  phase: two hours before the landing to three after; with no landing time, as on Dec 30, noon that day to 3 AM the
  next on that country's clock), when it is the card's first row, above a deadline and "Next for you", and moves there
  by itself while Home is open. No papers box in the card. (The "Try asking Scout" card that stood here, Batch 232j, is
  gone: its questions are in Scout's one card at the top, Batch 236 B.) After the trip, when the card says "Welcome home,
  Ken.", no greeting above it (Batch 232b). "What changed"
  (History) lists the plan's own lines first (a plan added in Wander, a day, a hotel, a route, a booking, a city, the
  trip's dates), then the rest, each newest first, and never a line about another person's document (Batch 232c;
  lib/whatChanged). A line about a to-do (added, ticked, a reminder) or a done-mark shows to the person who wrote it,
  and to anyone else only when that to-do or deadline is still in the plan and is for them or for everyone; no line about
  a maybe; the same line on one to-do repeated with nothing between shows once (Batch 232d; lib/whoseTodos reads the
  to-dos). Under today's card, the visit's one offer (the tour's offer, Face
  ID's card, the evening question, Scout's nightly ask, Scout's tips, in that order), none on the first visit; the tour's
  offer no longer says "Hi {name}." A WanderMint floats as with the switch off, never on the first two visits to Home,
  and the first scroll closes it too. Where: lib/homeFirst.ts, components/HomeFirst.tsx, TripGlance, TripOverview,
  EggCard, BorderPapers (BorderPapersRow), CityPhotoBand, HistoryPage, lib/whatChanged.ts, lib/whoseTodos.ts. Tests:
  tests/start-simple-232-phone.test.ts, tests/start-simple-232b-phone.test.ts, tests/start-simple-232c-phone.test.ts,
  tests/start-simple-232d-phone.test.ts, tests/start-simple-232e-phone.test.ts, tests/start-simple-232f-phone.test.ts,
  tests/start-simple-232g-phone.test.ts, tests/start-simple-232h-phone.test.ts, tests/start-simple-232i-phone.test.ts, tests/start-simple-232j-phone.test.ts. Scout's "Ask me anything about the plan"
  tip is never due on a Home that carries Scout's own card or its row (Batch 232f, 232j).
- **Scout's three tips**, on Home, one a day at most, each once ever, never for a thing already used, and only on a
  visit no other ask took: on the first day after landing, "Prices here are in Vietnamese dong. Convert, on the bar,
  turns a price into dollars." (Show me, Not now); on the first or second day from 11 AM to 8 PM, "Phrases, on the bar,
  has the everyday lines in Vietnamese. Each one can fill the screen to show someone."; from the second day, to
  someone who has never asked Scout anything, "Ask me anything about the plan. A start: what's the plan for
  tomorrow?" (Ask that puts the question in Scout's box, not sent). No model call.
- **Show me around** has a step for each button on the person's bar, and More's step last, naming what More holds:
  "Notes, Budget, Convert and Phrases are under More. Open any of them and it stays on the bar."; for notes alone,
  "Your notes are under More. Open them and they stay on the bar." The offer's count follows ("Four short steps").
- **What a person has used** is kept on Wander (preferences.used) and on the phone, merged both ways on each open.
- Where: lib/startSimple.ts, barFor.ts, scoutTips.ts, homeSimple.ts, used.ts; components/SimpleBar.tsx, ScoutTip.tsx,
  BottomNav, TripOverview, TripGlance, HomeLinks, ShowMeAround. Tests: tests/start-simple-224-phone.test.ts.
- **An invitation promises only what comes next** (Batch 232l). With the switch on, the invite sheet ends "Then {name}
  taps Let's go." and the invitation has no "Next, you'll set up Face ID, then put Wander on your Home Screen.": Face
  ID and the Home Screen are offered on a later visit. Switch off: production's words.
- **The dates in the row of controls, on a traveler's Home** (Batch 232l-2, the lead's ruling; replaced by Batch 236 A's
  two rows, above, for everyone). Under the trip's name a
  traveler's Home has no dates line: the dates sit at the left of the row of controls, "Dec 20 – Jan 1" in the dates'
  own type (14 pt), no years unless the trip ends twelve months or more after it starts, and everything below moves up
  24 pt (a traveler, Dec 21 9:00 AM: the greeting at 304 pt from the top, was 328). A planner's Home (Ken, Larisa) keeps
  production's two rows and dates: at 402 pt with 16 pt gutters the row has 370 pt, and a planner's controls with
  "What changed" and the dates need 442 pt; a traveler's need 319.

**People on this trip, "+ Add someone" (Batch 232l, production's own path, not behind the switch).** A name that
matches one person already on the trip who has never opened Wander goes straight to that person's invite, the one their
row gives under "Show their invite". "Is this for {name}'s new phone?" is asked only of a person who has signed in
before. Not for the person adding, someone following from home, or a name two people share. lib/addSomeone.ts;
tests/start-simple-232l-phone.test.ts.

**Batch 232r part two (Dec 21 2026).** On a day the person changes hotels, the hotel box holds "Until you leave · {the
hotel they woke in}" above "Tonight", with that stay's address under its name, its own "Show a driver the address"
(that hotel's sheet) and beside it "Directions ↗" (Batch 236 C), until the plan has them gone (Batch 245 A, lib/homeFirst
wokeHotelGoneAt, which replaced morningHotelStill; on Dec 26 at 9:30 AM, landed in Danang, it still named the
Metropole): a check-out with its own hour, once that hour has passed and never earlier; otherwise the first of a flight
or train begun (at its minute), the line tonight's check-in is put before begun (Dec 25's 10:30 AM meeting at the
Metropole, at its minute), or a transfer or a line that says "Leave …" begun (it starts at the hotel: in its own minute
the person is in the lobby, gone the minute after; Dec 26's 5:45 AM "Leave the Metropole"); noon with none of those.
A landing never counts. The grey place under a line says only what the line's words lack (placeBeyondTitle).
With no plan on the phone, Scout's card offers no question until the plan is in hand (its first line still opens Scout).

**Batch 236 (Dec 21 2026): the new Home reworked to Ken's three faults.** Ken, on the new Home on his phone: "A lot of
extra space, split scout that's confusing even though there's no other way to do it. Almost a half inch wasted space at
the top where the name and the gear are." The top is two rows (71 pt from the map's foot to Scout after round four, 74 for a planner, 208 before); Scout is
one card under it, 91 pt, its questions with it; the day's band with no photo coming is no taller than its words (88 pt,
122 before); tonight's box keeps its two ways to the hotel on one row; the card's parts are 24 pt apart; a begun line
whose place the plan holds gives directions there. The older Home and a follower's Home are unchanged to the pixel.
  After reader 236-A (round two): one left edge and hairline-parted rows, parts 22 pt apart (no band of 24 pt with
  nothing in it), "Directions ↗" everywhere on Home as a small bordered button, Scout's card on the cards' 16 pt, the
  slept-in moment's lines first, a city with no photo remembered on the phone (its band never jumps on a later open),
  "N to review" a quiet chip in row 2, row 2's chevron, "Ideas for Wander" with a light bulb, and no Scout tip in the
  offer's spot. Test: tests/home-236-round-two-phone.test.ts.
  After reader 236-b (round three): row 1 is 40 pt, the greeting's line box its words' 24 pt; search and the gear keep 44
  by 44 by standing 4 pt over the map's foot, above it (the map is a layer of its own under them); row 2 reads the dates,
  then the trip's name and one chevron, one target at the row's end (the same chevron after the trip), a planner's "N to
  review ›" chip ending it, the name shortening before the dates; row 2's targets reach 44 pt from row 1's foot down,
  10 pt clear of the greeting's words; 84 pt from the map's foot to Scout's card for everyone. The band's weather lines
  start at the band's edge when they wrap, and Wander's own rain caveat is a sentence ("Other forecasts say less rain.",
  "The forecasts differ."; the older Home keeps "(other forecasts drier)"). One Scout card at every hour: the evening
  question and the nightly ask, decided where they were (the visit's one offer), stand in Scout's card as its first line
  with the glyph, their answers as chips where the questions stand, "Ask Scout anything about the trip" under them
  (lib/scoutAsk). The person's next timed line, before it begins, has "Directions ↗" to the place the plan holds for it
  (never a flight, a check-out or a check-in; lib/homeFirst nextDirections), at the right end of its address line, as a
  begun line's has. Under "Nothing on the plan for you today." the row reads "See everyone's day ›". It opens the day with the others' plans open
  under "What the others do today (n)", as that row on Home does (#others); the Today tab, the calendar and "See all of
  Today ›" open the day with them closed (Batch 243 round four). Either way in, the others' row lands under the top bar
  and nothing above it is cut by the bar's edge: what the edge would cut goes fully off the screen, or at the page's end
  fully onto it, again as the day above fills in, never once the person has scrolled (Batch 244, DayPage cutByBar). Tonight's two
  buttons fill the box, each in proportion to its words, on one row. Tomorrow has one form at every hour: its label,
  then rows as the day's rows ("and N more ›" a row at the card's edge). "Everyone's WanderMints today" left Home's list
  (only the trip's organizer had it); the organizer reaches it from Settings. After the trip the three rows share one
  weight and the day rows' hairlines. The calendar's months take the short dash. The band's shade deepens from just
  above its first words, so white words read at 4.5 to 1 or better on a near-white sky. Test:
  tests/home-236-round-three-phone.test.ts.
  After reader 236-c (round four): from row 2's drawn words to Scout's card is the cards' own step, 12 to 16 pt (Scout's
  card 11 pt under row 2's line box, 14 under a planner's chip, 12 under its outline; 1 pt under row 1, 12 under the
  greeting's words, when row 2 is closed). Round four-B: Scout's card has even padding, its first line 44 pt from its top
  edge with its words centred, the chips' row 8 pt above and below each chip; the trip name's 44 pt reach is centred on its
  words (11 pt above its line, over the band under the greeting, and 13 below, 2 pt over the card's top border); the review
  chip, under the gear, keeps its reach from row 1's foot down. A tap on the greeting's words opens nothing. Row 2 fits its width (lib/homeFirst fitTripRow): the dates leave whole before the trip's name is cut, and a name
  too long alone ends "…" with no space before the dots. "Directions ↗" on a row is centred top to bottom at its right, a
  32 pt outline in a 44 pt reach, the row's words wrapping at one width that leaves it room. The page fades into its
  background before the floating bar (HomeBarFade, one layer under the bar, no touch). A night on a plane: Tonight says
  "on the plane, JL034 to Tokyo Haneda" (planeTonightWords), no times; the landing stands once, on the flight's row (its airport
  not said again when the flight's own words name it), and tomorrow leaves it out. The person's own flights and trains still ahead today are the card's first rows (travelFirst); when one
  stands above an earlier or untimed line, the heading reads "For you today" (the rows are not in order).
  A line the plan starts "Morning:" or "Morning ride:" leaves Home's rows after noon, "Lunch:" after 3:00 PM,
  "Afternoon:" or "Afternoon ride:" after 5:00 PM (partOfDayOver, Batch 256: one word may stand before the colon; it
  reads the title alone, and no timed line in the plan starts "Lunch:"). The day's page keeps every line, the lines that
  are over folded under "Earlier today". Test: tests/b256-phone.test.ts. The card's order for everyone (Batch 240; Batch 242 for a moved time): own today, Tonight,
  "The others today", Tomorrow, then their deadlines of the next few days (an others' line under way stays under
  "Nothing on the plan for you today."). The band
  carries no forecast note; a rain amount reads "rain 0.22 in, 65% chance". Scout's card: "Ask Scout anything about the
  trip" and its questions at every hour; the evening question or the nightly ask stands under them, its answers outlined
  buttons. Test: tests/home-236-round-four-phone.test.ts.
  After reader 236-d (round five): one spacing scale, measured on what is drawn. Between two cards, and from row 2's
  words (or a planner's chip, now the row's own 20 pt) to Scout's card, 12 to 16 pt: Scout's card stands 13 pt above the
  day's card, the no-plan card 13 pt above the list. Inside the day's card ONE section step (lib/homeFirst SECTION_STEP,
  19 pt) from the last thing drawn above Tonight's box, Tomorrow, the deadlines or "The others today" to its first; a list
  another part follows ends with its own hairline, so the step never depends on a line's letters. The way to the airport
  goes with its flight: when a flight or train is lifted to the first row, the plan's line just before it, when its words
  say airport, station or transfer, stands directly above it (waysToTravel); nothing is added to it. Test:
  tests/home-236-round-five-phone.test.ts.
  After reader 236-e (round six): one hairline at most between two things drawn. The deadlines take the hairline that ends
  the list above as their one line, one section step to their heading's words; a second deadline list's line stands at
  its rows' foot. Tonight's box is padded 12 pt (lib/homeFirst BOX_PAD) above its first words, at each side and under its
  last buttons; a box that ends in words keeps 12 pt under them, so one line stands centred; on a move day the divider
  stands 12 pt under the first buttons and 12 pt above "Tonight". No control's reach covers any drawn point of Scout's
  card: a planner's "N to review ›" reaches 32 pt, from the gear's foot to 1 pt above the card, 8 pt past the chip at
  each side; the trip's name's reach is 12 pt above its line and 11 below (43 pt), ending on the card's top edge and
  10 pt under the greeting's middle, so a tap on the greeting's words opens nothing. The day card's foot is 16 to 20 pt
  under its last words (CARD_FOOT, by what ends the card and whether its last words have a letter with a tail); a list
  that ends the card has no
  hairline under it. When a flight or train is lifted above lines the plan holds before it, those lines stand last, under
  "Before your flight" (or "Before your train") in Tomorrow's small capitals, one section step under the hairline above
  it; lines the plan holds after it follow it (travelSections); no label when nothing was jumped. The questions' row fades
  at its left edge once it has been scrolled, as at its right. Test: tests/home-236-round-six-phone.test.ts.
  After reader 236-f (round seven): in Scout's card the evening question and the nightly ask keep as much drawn space under
  their hairline as under their answers, 12.5 pt and 12 (16.5 above before). Test: tests/home-236-round-seven-phone.test.ts.
  Batch 240, after three fresh readers walked eleven moments: the day's question "Where should everyone be now?" (it read
  "Where is everyone right now?", and Wander cannot see people). From 6 PM to 11 PM the row's first question is "Who
  pays next?", asked of Scout as the others are. "What the others do today" stands after Tonight and above Tomorrow, with
  today's things; a Tomorrow with nothing of the person's reads "<city> · Nothing on the plan for you tomorrow.". Scout's
  nightly ask stands in Scout's card only from 5 PM on the phone's clock (and only from then does it hold back the day's
  WanderMint, Batch 255); its second sentence: "If Scout takes a while to
  answer a question of yours, your phone will tell you when the answer is ready." A begun line with no end leads the
  card for two hours from its start, one with an end until its end; then the next line, or "Nothing more on the plan for
  you today." (the day page keeps its own rule). On the new Home's map, "start" and "end" on today's dark label are light.
  The questions' row fades out 8 pt before its edge, over 40 pt, at every width. The older Home is unchanged. Test:
  tests/home-240-phone.test.ts.
Where: components/HomeFirst.tsx (HomeTop, ScoutUnit, FirstCard, LineRow), CityPhotoBand, CityArrival, HomeLinks,
TripGlance, TripOverview, SettingsPage, EveningQuestion, EveningNudgeOffer, lib/homeFirst.ts, lib/homeSimple.ts,
lib/helpSections.ts, lib/scoutAsk.ts. Tests:
tests/home-top-236a-phone.test.ts, tests/scout-unit-236b-phone.test.ts, tests/day-card-236c-phone.test.ts,
tests/started-place-236d-phone.test.ts.

*End of Part II, written Oct 15, 2026. Keep it current.*

**Batch 241 (Dec 22 2026), the bar on the new Home.** Scout's tab is drawn dark, in its capsule, only while Scout's panel
is open; at rest it is drawn like the other tabs, with its own speech bubble in outline, so no screen shows two tabs
chosen. It reads "Ask Scout", and Home's Scout row leads with the same bubble, so the row and the tab are plainly one
thing. Budget's tab is the "$" always on a plan trip.

**Batch 241, Dec 22 2026: Sources on a plan trip (§7.6), taking an added plan off (§3.5), times that changed (§2.2, §17).**
Sources on a trip built from a plan: each cited part of an answer is headed "Scout said", and under it each
source in its own words. A plan line is headed "The plan" and shows the line as Wander holds it (its day, time, words and
people); a place Wander added to a day's line is shown apart under "Added by Wander", with "Found on <where>." when the
plan file's `linePlaceFrom` records it (kept as `tabMappings.planExtras.placeFound` by the line's sourceRef). A
temperature in the answer is shown under "The forecast" with the forecast's own line that get_weather gave. A plan keeps
no cell of Larisa's sheet, so on a plan trip her name heads nothing; a heading with nothing under it is never drawn.
Advice with no source is headed "Scout's own words". An answer kept from before Batch 241 carries no line words: under
its sentence one line reads "From the plan. Its words weren't kept with this older answer." Japan's Sources are
unchanged.
"Take off this day" on a plan added in Wander shows to the person who added it and to the trip's first member only; the
day-choices route lists `canTakeOff` for the asker, and DELETE (and Scout's remove_same_day_plan) refuses anyone else
with "Only <adder>, who added it, or <first member> can take it off the day." The ask-first step and the change log stay.
Times that changed: a line whose time the plan moved (lib/guideData movedFrom) names Home's "What changed" row ahead of
the log when it is still to come for this person (its day not over, its own clock rule not past, and they are on it), the
soonest first, in the words "<title>, <Wed Dec 23>, moved from <5:00 PM> to <5:30 PM>". The What changed page opens with
every such line under "Times that changed", soonest first; a line the person is not on says whose it is. Each mark goes
when movedFrom says, on the row, the page and the line together.
