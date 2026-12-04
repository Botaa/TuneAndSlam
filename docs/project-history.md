# Historical project notes

This document preserves the original implementation log, product plan and roadmap. It contains historical milestones and superseded plans; see the [project README](../README.md) for the current overview and the focused guides in this directory for setup.

---

# TuneAndSlam

> Tune. Learn. Play.

## Implementation status — v2.0.0

The application is implemented with Next.js, React, TypeScript and Tailwind:
chromatic/guitar modes, all six Phase 2 presets, automatic or manual string
selection, local YIN pitch detection, stabilized note/frequency/cents display,
microphone start/stop/cancel and actionable permission/device errors.

Phase 2 adds Standard, Drop D, Half Step Down, D Standard, Drop C and Open G,
plus named custom six-string tunings that can be created, edited and deleted.
Custom tunings and the selected preset are stored in this browser's localStorage.
Notes include octaves and accept sharps/flats (E1–E6); physical string order is
preserved. Storage failures are reported without blocking the tuner. A string
held within ±5 cents for 600 ms receives a session checkmark.

The starting checkout contained configuration and this roadmap but no application
source, so v0.2 also restores the tuner foundation described by Sprint 1.

Phase 3 adds `/metronome/`: 40–240 BPM, start/stop, tap tempo, 4/4 time,
an accented first beat and a visual beat indicator. Tempo can change during
playback. A Web Audio clock scheduler queues clicks 100 ms ahead; a 25 ms
JavaScript wake-up only fills that queue. Delayed wake-ups skip missed beats
instead of producing a burst. Sounds are synthesized locally with no downloaded
samples or microphone permission. Playback stops on navigation, hidden tabs and
audio interruption. Other time signatures and subdivisions are future work.

Phase 4 adds an installable PWA manifest, app icons, offline readiness and install
instructions, plus a versioned service worker generated from the complete static
export. After “Ready offline” appears, the tuner, metronome, tuning library and all
six preset pages can reopen without a server connection, including pages not
previously visited. Local custom tunings remain in browser storage. Updates wait
for “Update & reload” or for all old app tabs to close; an explicit update reloads
open app tabs and stops audio. Browser storage eviction or clearing site data
removes offline availability until the next successful online visit.

Phase 5 adds `/chords/` and nine static chord pages: C, D, E, F, G, A, Am, Dm
and Em. Each page includes an accessible fretboard diagram, finger numbers,
open/muted string markers, chord tones, a string-by-string fret/note table and
locally synthesized reference playback. F major includes a first-fret barre.
The library and playback are precached for offline use. Alternate fingerings remain later work.

Phase 6 adds /chord-trainer/: editable looping progressions (up to eight steps),
random practice from a selected chord set, 40–240 BPM, 1/2/3/4/6/8 beats per
chord, a current chord diagram, next chord preview and visual beat countdown.
The default is G → D → Em → C at 80 BPM, switching every four beats. It reuses
the metronome's Web Audio scheduler and absolute beat position, including after
timer stalls. Each chord's first beat is accented. Tempo can change live; stop
before editing chords or the switch interval. Practice stops when hidden or
navigating away, restarts from the beginning and works offline. Settings are
session-only; microphone recognition and grading are not part of this phase.

Phase 7 adds a curated song catalogue: /songs/ with title/artist/tuning search
and combined filters, nine /songs/{artist}/{song}/ pages, /artists/ and seven
artist pages. Entries carry source links, review dates and arrangement context;
unknown tempo/key/capo/difficulty values are explicitly shown as unverified.
The initial catalogue is a typed, build-time dataset in src/lib/songs.ts. Updates
require a build and PWA refresh. No ASP.NET API or PostgreSQL service is introduced
for this read-only collection; shared editing and live catalogue updates will
require that backend later. Search and all bundled entries also work offline.
Canonical metadata, a sitemap, robots.txt and song structured data are generated
for the intended tuneandslam.com domain; this does not claim a public deployment.
Phase 8 adds Tune my guitar links on every song detail page. Shareable
/tuner/?song={artist}/{slug}&tuning={preset} links select the catalogue tuning
on load, ahead of the previously saved selection, and display song context,
capo guidance and a return link. Standalone /tuner/?tuning=drop-d links also work.
Explicit /tunings/{preset}/ routes retain priority. A valid song's catalogue
value takes priority over a conflicting tuning query. Unknown links fall back
to a valid query preset or the saved selection with an explanatory message.
Link initialization does not overwrite saved preferences or custom tunings and
works even if storage is blocked. Manual tuning changes retain existing save
behavior; Restore returns to the song's guitar setup. Microphone start remains
manual. Query handling runs on the client to preserve static export support.
Code and unit tests only were completed for v0.8.0; build, browser and physical
device acceptance are left to the owner as requested.

Phase 9 adds Google accounts and private favorites for catalogue songs and system
tunings. The frontend /account/ page and save/remove controls use a same-origin
ASP.NET Core 10 API in api/, with EF Core/PostgreSQL persistence, secure cookie
sessions, CSRF checks and user-scoped queries. Account data is excluded from
service-worker caching and browser persistent storage. Anonymous tools still
work without the backend; an unavailable account service is reported explicitly.
Google OAuth credentials, a database/schema, persistent data-protection keys and
an HTTPS proxy routing /api/* must be configured by the deployment owner. The
static preview alone does not provide accounts. See [account setup](accounts.md).
Cloud custom tunings and public profiles remain later work. For this milestone,
only code and frontend unit tests were completed; no backend build, migrations,
live OAuth or browser verification was run, as requested.

Phase 10 adds release foundations: error recovery and 404/help pages, a single
account/favorites snapshot with canceled obsolete requests, and a unit-test CI
workflow with optional manual release builds. Public/device acceptance remains
an operator task; the code does not establish a verified stable public release.

Phase 11 adds community plain-text tabs on song pages: authoring with preview,
tuning/capo, owner-only revisions and visible version history. New revisions wait
for moderator approval. Signed-in readers can report approved tabs; configured
moderators can inspect, approve/reject, take down content and suspend contributors,
with an audit trail. Apply the additive tab schema and configure moderator IDs
before use. Community data requires the live API and is not cached offline.
See [community tab setup and acceptance](community-tabs.md). Interactive
playback/import is covered by 1.2. Only code and unit tests were
completed for this milestone; no build, migration or deployment was performed.
Phase 12 adds alphaTab-powered notation and playback at `/tab-player/` and on
interactive community revisions: play/pause/stop, speed control, note seeking,
bar loops, local Guitar Pro/MusicXML imports and moderator previews. Existing
ASCII tabs stay readable; timed notes are an explicit editor format. See
[interactive tabs](interactive-tabs.md) for syntax, local-only imports,
licenses and acceptance checks. Code and 92 unit tests are complete; production
build and real-device playback checks remain with the owner.

Phase 13 adds one mutable 1–5 star rating per reader and arrangement, aggregate
scores, bounded comments, author removal, comment reporting and an audited
moderation queue. Authors cannot rate their own tabs. Community writes require
authentication, CSRF, a visible approved tab and the existing contribution rate
limit; suspended accounts cannot contribute. See [ratings and comments](community-ratings.md)
for schema and acceptance steps. Code and 94 unit tests are complete; no build,
schema application, backend restart, browser check or deployment was performed.

Phase 14 adds `/chord-listening/`, a private on-device chord practice tool for the
nine bundled standard-tuning shapes. A deterministic chroma/Goertzel classifier
requires three stable windows and rejects weak, noisy, incomplete or ambiguous
input. Correct/attempt counts, accuracy, streaks and skips remain session-only;
the target diagram can be hidden for memory practice. See [advanced learning and
recognition](advanced-learning.md) for limits and device acceptance. Code and
99 unit tests are complete; no build, typecheck or browser/device check ran.

Following phone feedback, the tuner amplitude gate is now 0.00002 RMS (about
−94 dBFS), with an input meter that displays this quieter range.
The v0.5.1 follow-up also filters high-frequency interference before YIN, uses
longer analysis windows and requires two consistent readings instead of three.
An isolated rejected frame preserves the candidate history without displaying a
stale pitch; two missing frames clear it. The YIN difference threshold is now 0.2.
Faint/noisy synthetic tests do not establish real-phone accuracy or solve all
poor signal-to-noise ratios. Microphone details show raw level and candidate Hz
to distinguish capture problems from pitch rejection.

### Run the full app locally

For accounts and community tabs, use `npm run local:start` and open
`https://localhost:8443`. First-time setup: `npm run local:setup`.
See [local development](local-development.md) for Docker, Google login and stopping.

### Run locally

Requires Node.js 22.12+ (tested with Node.js 24) and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000/tuner/`. Microphone access requires HTTPS outside
localhost. Allow microphone access, choose a tuning, and pluck one open string.

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

PWA testing uses `http://127.0.0.1:4173/` from `npm run preview`. Development mode
does not register a service worker. Keep the preview on its separate port to
avoid a production cache masking development changes.

The production build exports static files to `out/`, suitable for static HTTPS
hosting including Cloudflare. The anonymous guitar tools have no backend dependency, external font,
analytics or audio upload. `/` and `/tuner/` both open the tuner; `/metronome/`
opens the metronome. `/tunings/` lists presets, with direct links such as
`/tunings/standard/`, `/tunings/drop-d/` and `/tunings/drop-c/`.
Source is kept in this existing repository instead of adding monorepo tooling.

The implementation is ready for physical-device acceptance testing; domain
registration/DNS and real guitar/Android/iOS verification are not completed.
See [the validation checklist](validation.md) and
[deployment instructions](deployment.md). The v0.4 implementation and
offline preview are ready; a public deployment, DNS and physical-device
installation/audio acceptance are not claimed as completed.

TuneAndSlam is a free, browser-first guitar platform focused on practical tools, learning, song-specific tuning information, and later community-created tablature.

The project should start as a small, fast, offline-capable toolkit and grow into a broader guitar platform only after the core tools are reliable.

---

## 1. Product vision

TuneAndSlam should eventually combine the things a guitarist often needs across several different websites into one place:

- chromatic guitar tuner
- tuning presets
- custom tunings
- metronome
- chord library
- basic chord trainer
- song database
- song-specific tuning information
- one-click "Tune for this song"
- user accounts and favorites
- community-created tabs
- tab versioning, ratings, comments and moderation
- interactive tabs
- offline saving for selected content

The long-term idea is that a user can search for a song, see the required tuning, tune the guitar immediately, start the metronome, review chords, and eventually open an interactive tab without leaving TuneAndSlam.

Example user flow:

```text
Google search
    ↓
Foo Fighters - Everlong
    ↓
Tuning: Drop D
    ↓
Tune my guitar
    ↓
Start metronome
    ↓
View chords / tab
```

---

## 2. Core product principles

### 2.1 Free first

The core product should be free to use.

Do not require an account for:

- tuner
- metronome
- tuning presets
- chord library
- chord trainer
- song search

Require an account only when it provides obvious value, for example:

- save favorites
- save custom tunings to the cloud
- upload or edit tabs
- rate content
- comment
- contribute corrections

### 2.2 Browser first

The primary product is a web application at:

```text
https://tuneandslam.com
```

It should work well on:

- Android
- iPhone / iPad
- Windows
- macOS
- Linux
- modern desktop and mobile browsers

### 2.3 Offline-capable core tools

The most important tools should work without an internet connection after the app has been loaded/cached once.

Target offline support:

| Feature | Offline target |
|---|---|
| Tuner | Yes |
| Tuning presets | Yes |
| Metronome | Yes |
| Chord library | Yes |
| Chord trainer | Yes |
| Custom local tunings | Yes |
| Song search | No |
| Account sync | No |
| Comments | No |
| Community search | No |
| Previously downloaded tabs | Later |

This is one of the main reasons to make TuneAndSlam a PWA.

### 2.4 Client-side audio processing

Microphone audio used for tuning should stay on the user's device.

The tuner should not upload raw microphone audio to the server.

Benefits:

- lower hosting cost
- lower latency
- better privacy
- offline support
- easier scaling

---

## 3. Brand

### Name

**TuneAndSlam**

Preferred technical spelling:

```text
TuneAndSlam
```

Possible visual spelling:

```text
Tune&Slam
```

### Logo direction

The current visual direction is built around a **T&S monogram** with guitar-inspired elements:

- guitar neck / fretboard
- headstock / tuning pegs
- guitar pick
- energetic / rock-oriented styling

### Visual identity

Primary direction:

- black / near-black
- dark gray
- white
- strong red accent

The UI should feel modern, clean and musical rather than overly decorative.

### Tagline

Primary working tagline:

```text
Tune. Learn. Play.
```

Alternative marketing line for offline support:

```text
Tune anywhere. Even offline.
```

---

## 4. Domain

Primary domain:

```text
tuneandslam.com
```

Use `.com` as the canonical domain.

Additional domains such as `.app` or `.io` are optional and are not required for launch.

Recommended domain configuration:

- auto-renew enabled
- registrar lock enabled
- 2FA enabled on registrar account
- DNSSEC if available
- HTTPS everywhere

---

## 5. Technology stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- Web Audio API
- PWA / Service Worker
- IndexedDB for richer offline storage where needed
- localStorage only for small simple preferences

### Backend

- ASP.NET Core Web API
- C#
- Entity Framework Core

### Database

- PostgreSQL

Initial hosted database option:

- Supabase PostgreSQL

### Hosting target

Initial low-cost architecture:

```text
Cloudflare
    │
    ├── Next.js frontend / static content
    │
    └── DNS / CDN / HTTPS

ASP.NET Core API
    │
    └── Azure Container Apps

PostgreSQL
    │
    └── Supabase
```

The architecture should remain provider-independent enough that the backend and database can later move to a VPS if needed.

Possible later migration target:

```text
Cloudflare
    ↓
Hetzner VPS
    ├── Reverse proxy
    ├── Next.js
    ├── ASP.NET Core API
    └── PostgreSQL
```

---

## 6. High-level architecture

```text
                           ┌─────────────────────┐
                           │   tuneandslam.com   │
                           └──────────┬──────────┘
                                      │
                              Next.js / React
                                      │
              ┌───────────────────────┼───────────────────────┐
              │                       │                       │
              ▼                       ▼                       ▼
           Tuner                  Metronome               UI / SEO
              │                       │                       │
       Web Audio API            Web Audio API                 │
              │                       │                       │
              └────────────── local / offline ───────────────┘
                                      │
                                      │ only when online data is needed
                                      ▼
                              ASP.NET Core API
                                      │
                                      ▼
                                  PostgreSQL
```

The tuner and metronome must not depend on the API for normal operation.

---

## 7. Repository strategy

Recommended starting repositories:

```text
TuneAndSlam.Web
TuneAndSlam.Api
```

This keeps frontend and backend responsibilities clear while the project is still small.

Alternative later structure if a monorepo becomes more convenient:

```text
TuneAndSlam/
├── apps/
│   ├── web/
│   └── api/
├── docs/
└── infra/
```

Do not introduce unnecessary monorepo tooling before it solves a real problem.

---

## 8. Development order

The order below is intentional.

Do **not** start with accounts, community features or a large database schema.

```text
Tuner
  ↓
Tuning presets
  ↓
Metronome
  ↓
PWA + offline
  ↓
Public release
  ↓
Chord library
  ↓
Chord trainer
  ↓
Song database
  ↓
Tune-for-song
  ↓
Accounts / favorites
  ↓
Tabs
  ↓
Community
  ↓
Advanced learning / recognition
```

---

# 9. Phase 1 — Tuner MVP

This is the first real product milestone.

## Goal

A user should be able to open TuneAndSlam in a modern browser, allow microphone access and accurately tune a guitar.

## Audio pipeline

```text
Microphone
    ↓
getUserMedia
    ↓
Web Audio API
    ↓
Audio buffer
    ↓
Pitch detection
    ↓
Detected frequency in Hz
    ↓
Nearest musical note
    ↓
Cents offset
    ↓
Tuner UI
```

## Pitch detection

Start with the **YIN algorithm**.

Possible later alternatives / experiments:

- McLeod Pitch Method
- autocorrelation-based methods
- WASM-based DSP implementation if performance becomes an issue

Avoid premature optimization.

## Core calculations

### Frequency to MIDI note

Using A4 = 440 Hz:

```text
midi = 69 + 12 * log2(frequency / 440)
```

Nearest note:

```text
roundedMidi = round(midi)
```

### Cents offset

```text
cents = 1200 * log2(frequency / targetFrequency)
```

Display a useful range, for example:

```text
-50 ... 0 ... +50 cents
```

## Tuner UI requirements

Display at minimum:

- detected note name
- detected frequency
- cents offset
- clear flat / in-tune / sharp indication
- microphone status

Example:

```text
             E2

          82.34 Hz

    -50  -25   0   +25  +50
               ▲

          +3 cents

           IN TUNE
```

## Tuner modes

Initial modes:

- Chromatic
- Guitar

Later:

- Bass
- Ukulele
- other string instruments

## Important implementation requirements

- microphone processing happens locally
- do not record or upload audio
- handle microphone permission denial gracefully
- handle unsupported browser / device states gracefully
- stabilize noisy pitch readings
- avoid rapid note flickering
- consider smoothing / confidence threshold
- ignore very low-confidence frames
- test with real guitar audio, not only generated tones

---

# 10. Phase 2 — Tuning presets

## Initial presets

At minimum:

```text
Standard
E2 A2 D3 G3 B3 E4

Drop D
D2 A2 D3 G3 B3 E4

Half Step Down
Eb2 Ab2 Db3 Gb3 Bb3 Eb4

D Standard
D2 G2 C3 F3 A3 D4

Drop C
C2 G2 C3 F3 A3 D4

Open G
D2 G2 D3 G3 B3 D4
```

## UX goal

When a user chooses a preset, the tuner should help tune individual strings to expected target notes rather than only behaving as a generic chromatic tuner.

Example:

```text
Drop D

6th string → D2 ✓
5th string → A2 ✓
4th string → D3
3rd string → G3
2nd string → B3
1st string → E4
```

## Custom tunings

Allow users to create custom tunings.

Before accounts exist, save custom tunings locally.

Later, signed-in users can sync them to the backend.

---

# 11. Phase 3 — Metronome

## MVP requirements

- BPM range roughly 40–240
- start / stop
- tap tempo
- 4/4 support
- accented first beat

Shortly after MVP:

- 2/4
- 3/4
- 6/8
- configurable subdivisions
- sound selection
- visual beat indicator

Example UI:

```text
120 BPM

4 / 4

● ○ ○ ○
```

## Timing requirement

Do **not** rely on plain `setInterval()` for musical timing.

Use Web Audio scheduling and schedule beats slightly ahead of playback time.

The audio clock should be the source of truth.

---

# 12. Phase 4 — PWA and offline support

PWA/offline support should be implemented before or around the first public release.

## Cache offline

At minimum cache:

- application shell
- tuner code
- tuner assets
- tuning preset data
- metronome code and sounds
- basic chord data once added

## Expected user experience

1. User visits TuneAndSlam while online.
2. Required resources are cached.
3. User can install/add the PWA to the home screen.
4. Later, with no internet connection, tuner and metronome still open and work.

## Offline storage

Use:

- localStorage for tiny settings such as theme or last selected tuning
- IndexedDB for structured local data and downloaded content

Later add:

```text
Save for offline
```

for selected tabs or song content.

---

# 13. First public release

The first public release should happen when these are good enough:

- tuner
- tuning presets
- metronome
- responsive layout
- PWA/offline basics

Do not wait for accounts or tabs.

Initial public routes:

```text
/
/tuner
/metronome
/tunings
/tunings/standard
/tunings/drop-d
/tunings/drop-c
```

---

# 14. Phase 5 — Chord library

## Routes

```text
/chords
/chords/c-major
/chords/a-minor
/chords/e-minor
...
```

## Chord page content

- chord name
- fretboard diagram
- finger numbers
- notes in the chord
- string/fret representation
- playback button
- alternate fingerings later

Example representation:

```text
E minor

E A D G B E
0 2 2 0 0 0
```

The chord library should be useful both for humans and SEO.

---

# 15. Phase 6 — Basic chord trainer

Do not begin with machine learning.

Initial trainer example:

```text
G → D → Em → C

80 BPM
Change every 4 beats
```

Features:

- choose chord set
- random chord mode
- progression mode
- BPM
- number of beats before switch
- visual countdown
- integrate with metronome engine

Later work beyond v2.0:

- difficulty levels
- durable practice history across sessions
- expanded chord vocabulary and alternate-voicing recognition

---

# 16. Backend introduction

The backend becomes important when dynamic shared data is introduced.

Do not make tuner availability dependent on backend health.

## Initial backend responsibilities

- song database
- artists
- shared tunings
- user accounts
- favorites
- cloud custom tunings

Later:

- tabs
- tab versions
- ratings
- comments
- reports
- moderation

---

# 17. Initial data model

This is a starting point, not a frozen schema.

## User

```text
Id
DisplayName
Email
CreatedAt
UpdatedAt
```

## Artist

```text
Id
Name
Slug
CreatedAt
UpdatedAt
```

## Song

```text
Id
ArtistId
Title
Slug
TuningId
Bpm nullable
Key nullable
Capo nullable
Difficulty nullable
CreatedAt
UpdatedAt
```

## Tuning

```text
Id
Name
Slug
InstrumentType
StringCount
IsSystemPreset
CreatedByUserId nullable
CreatedAt
UpdatedAt
```

## TuningString

```text
Id
TuningId
StringNumber
Note
Octave
TargetFrequency optional/derived
```

## Favorite

```text
Id
UserId
EntityType
EntityId
CreatedAt
```

A polymorphic favorite model may later be replaced with typed join tables if that is cleaner.

---

# 18. Song database

This is expected to become one of the largest SEO and discovery drivers.

Example route:

```text
/songs/foo-fighters/everlong
```

Example content:

```text
Everlong
Foo Fighters

Tuning
Drop D
D A D G B E

[Tune my guitar]

Tempo
158 BPM

[Start metronome]
```

## Song page target fields

- artist
- title
- tuning
- BPM
- key
- capo
- difficulty
- notes / verification status
- related tabs later

---

# 19. Signature feature — Tune for this song

This should become a key TuneAndSlam interaction.

From a song page:

```text
Tune my guitar
```

should open the tuner with the song's tuning preset already selected.

The feature should be linkable, for example conceptually:

```text
/tuner?tuning=drop-d
```

or an equivalent internal route/state strategy.

---

# 20. SEO strategy

SEO matters because many users will discover the product through searches such as:

```text
Everlong guitar tuning
Drop D tuner
Metallica tuning
E minor chord
120 bpm metronome
```

Important indexable route groups:

```text
/tunings/*
/chords/*
/songs/*
/artists/*
```

## Requirements

- server-rendered or statically generated metadata where practical
- unique title and description per page
- canonical URLs
- sitemap
- robots.txt
- structured data where appropriate
- fast Core Web Vitals
- accessible semantic HTML
- internal linking

Examples:

```text
/tunings/drop-d
/artists/foo-fighters
/songs/foo-fighters/everlong
/chords/e-minor
```

A tuning page should later link to songs that use the tuning.

An artist page should list songs and their tunings.

---

# 21. Accounts

Accounts should be introduced after the anonymous product is already useful.

## Account-required actions

- favorite song
- favorite tuning
- save custom tuning to cloud
- upload tab
- edit tab
- comment
- rate content

## Authentication

Initial target:

- Google login
- optional email/password login later

Do not block anonymous access to the core product.

---

# 22. User profiles

Possible profile structure:

```text
@username

Favorite songs
Favorite tunings
Custom tunings
Saved tabs
Uploaded tabs
```

Later profile settings may include:

- preferred instrument
- skill level
- genres

These are optional enhancements, not MVP requirements.

---

# 23. Community tablature

Tabs are intentionally a later feature because they introduce significant product, moderation and copyright complexity.

## Initial tab features

- create tab
- edit tab
- view tab
- version history
- contributor identity
- rating
- report
- moderation status

Possible entities:

```text
Tab
TabVersion
TabSection
TabRating
TabComment
TabReport
```

## Important design requirement

Never overwrite community edits without version history.

Every published change should be traceable to a user and version.

---

# 24. Interactive tabs

Do not build a full notation renderer from scratch unless there is a strong reason.

Evaluate existing libraries such as alphaTab before implementation.

Desired later features:

- tablature rendering
- standard notation where useful
- playback
- moving cursor
- speed controls
- looping selected bars
- Guitar Pro import
- MusicXML import

Example:

```text
▶ Play

0.50x   0.75x   1.00x

Loop bars 12-16
```

Always review third-party library licensing before committing it to the product.

---

# 25. Community features

Only add these once there is enough user activity to justify them:

- ratings
- comments
- corrections
- contributor reputation
- following
- playlists
- shared collections

Avoid building an empty social network before the core tools have users.

---

# 26. Moderation

Community content requires moderation from day one of community launch.

## Roles

```text
User
TrustedUser
Moderator
Admin
```

## Admin capabilities

- inspect reports
- hide/delete content
- suspend users
- review tab edits
- handle spam
- process copyright reports
- audit moderation actions

---

# 27. Copyright / legal considerations

The tuner, metronome and general music theory tools are low-risk compared with user-submitted copyrighted song material.

Community tabs must not be launched without a basic legal and moderation process.

At minimum plan for:

- uploader declaration
- copyright report flow
- takedown process
- repeat infringement handling
- moderator tooling
- content ownership / terms of service

Do not assume that user-created tablature is automatically free of copyright issues.

Before a large public tab platform launch, obtain proper legal advice for the target markets.

---

# 28. Security requirements

Before accounts/community launch implement appropriate protections.

At minimum:

- HTTPS only
- secure auth cookies/tokens
- rate limiting
- server-side validation
- authorization checks
- CSRF protection where relevant
- XSS prevention
- SQL injection prevention through parameterized ORM usage
- upload type/size validation
- anti-spam controls
- email verification where needed
- audit logging for privileged actions
- secrets stored outside source control
- dependency updates
- backups

Never trust frontend validation as a security boundary.

---

# 29. Privacy

The tuner should explicitly follow a local-processing model.

Recommended product statement:

```text
Microphone audio is processed locally in your browser and is not uploaded for tuning.
```

If analytics or advertising are later introduced, add appropriate:

- Privacy Policy
- Cookie Policy
- consent management
- analytics consent
- advertising consent

Especially account for EU/EEA requirements.

---

# 30. Monetization

The product should remain free to use.

Potential monetization:

- unobtrusive display advertising
- possibly sponsorships later

Do not damage the main utility UX with ads.

Avoid placing ads directly inside the core tuner interaction.

Better placements:

- desktop sidebar
- below tool content
- between informational sections
- related content sections

Do not prioritize monetization before useful traffic exists.

---

# 31. Analytics

Track product usage, not only raw pageviews.

Useful events:

```text
tuner_started
tuner_note_detected
tuner_session_completed
tuning_selected
custom_tuning_created
metronome_started
metronome_tap_tempo_used
chord_opened
chord_practice_started
song_searched
song_opened
tune_for_song_started
tab_opened
account_created
favorite_added
```

Privacy-respecting analytics are preferred.

---

# 32. CI/CD

Target workflow:

```text
git push
    ↓
GitHub Actions
    ↓
lint
    ↓
tests
    ↓
build
    ↓
deploy
```

Suggested branches:

```text
main     → production
develop  → staging
```

Keep the workflow simple until the team/project size requires more complexity.

---

# 33. Testing strategy

## Frontend

- unit tests for note/frequency calculations
- unit tests for cents calculations
- unit tests for tuning preset logic
- metronome scheduling tests where practical
- component tests for important UI states
- Playwright or equivalent for critical flows later

## Backend

- unit tests for domain logic
- integration tests for API/database behavior
- authorization tests

## Real-device testing

The tuner must be tested on actual devices:

- Android phone
- iPhone if available
- Windows desktop/laptop
- different microphones
- acoustic guitar
- electric guitar through room audio
- noisy environment

Generated sine waves alone are not sufficient validation.

---

# 34. Performance goals

The core tools should feel instant.

Focus on:

- fast initial load
- small JavaScript bundles
- lazy loading non-critical features
- no unnecessary API dependency
- no server round trip during tuning
- no server round trip during metronome playback
- efficient audio processing

The tuner should remain smooth on lower-end mobile hardware.

---

# 35. Accessibility

Minimum expectations:

- keyboard accessible controls
- readable contrast
- labels for buttons and form elements
- do not communicate tuning state through color only
- support screen readers where practical
- responsive text sizing
- reduced motion support where useful

For tuner state, combine color with text/icons:

```text
FLAT
IN TUNE
SHARP
```

---

# 36. Suggested frontend structure

Example only; adjust as implementation evolves.

```text
src/
├── app/
│   ├── page.tsx
│   ├── tuner/
│   ├── metronome/
│   ├── tunings/
│   ├── chords/
│   ├── songs/
│   └── artists/
│
├── components/
│   ├── tuner/
│   ├── metronome/
│   ├── chords/
│   ├── layout/
│   └── common/
│
├── audio/
│   ├── pitch/
│   ├── tuner/
│   └── metronome/
│
├── lib/
│   ├── music/
│   ├── storage/
│   └── api/
│
├── data/
│   └── tunings/
│
└── types/
```

Keep DSP/music-domain logic separated from React UI components.

---

# 37. Suggested backend structure

Example:

```text
TuneAndSlam.Api/
├── Controllers/
├── Application/
├── Domain/
├── Infrastructure/
├── Persistence/
├── Contracts/
└── Program.cs
```

Do not over-engineer a full enterprise architecture at the start.

The most important goal is clear separation of responsibilities and testable domain logic.

---

# 38. API style

Start with REST.

Possible later endpoints:

```text
GET    /api/tunings
GET    /api/tunings/{slug}

GET    /api/artists/{slug}
GET    /api/artists/{artistSlug}/songs

GET    /api/songs/{artistSlug}/{songSlug}
GET    /api/songs/search?q=...

GET    /api/me/favorites
POST   /api/me/favorites
DELETE /api/me/favorites/{id}

GET    /api/tabs/{id}
POST   /api/tabs
POST   /api/tabs/{id}/versions
```

Do not create endpoints until the corresponding feature exists.

---

# 39. Music-domain utilities

Create reusable, UI-independent utilities for:

- note name ↔ MIDI
- MIDI ↔ frequency
- frequency ↔ nearest note
- cents difference
- enharmonic note handling
- tuning validation
- string ordering

Example conceptual API:

```ts
frequencyToMidi(frequency)
midiToFrequency(midi)
frequencyToNote(frequency)
centsOff(frequency, targetFrequency)
```

These utilities should have strong unit test coverage.

---

# 40. Logging and monitoring

Before serious production traffic, monitor:

- frontend exceptions
- API exceptions
- API latency
- database latency
- failed auth attempts
- uptime
- deployment failures
- storage usage

Do not collect microphone audio or unnecessary sensitive user data for diagnostics.

---

# 41. Release roadmap

| Version | Main scope |
|---|---|
| 0.1 | Chromatic / guitar tuner |
| 0.2 | Tuning presets + custom local tuning |
| 0.3 | Metronome |
| 0.4 | PWA + offline + first public release |
| 0.5 | Chord library |
| 0.6 | Chord trainer |
| 0.7 | Song database |
| 0.8 | Tune-for-song |
| 0.9 | Accounts + favorites |
| 1.0 | Stable public platform |
| 1.1 | Community tabs |
| 1.2 | Interactive tabs |
| 1.3 | Ratings / comments / community improvements |
| 2.0 | Advanced learning + audio recognition |

Versions are conceptual milestones, not contractual semantic-versioning commitments.

---

# 42. Immediate implementation backlog

Start here.

## Sprint 1

```text
1. Register/configure tuneandslam.com
2. Create TuneAndSlam.Web repository
3. Create Next.js + TypeScript project
4. Add Tailwind CSS
5. Add base TuneAndSlam theme and layout
6. Add responsive navigation
7. Implement microphone permission flow
8. Create Web Audio input layer
9. Implement YIN pitch detection
10. Implement frequency → note conversion
11. Implement cents calculation
12. Build basic tuner UI
13. Add Standard guitar tuning
14. Add Drop D tuning
15. Test on a real guitar and real mobile browser
16. Deploy first preview build
```

## Sprint 1 Definition of Done

A user can:

- open the deployed app on phone or desktop
- allow microphone access
- pluck a guitar string
- see the detected note
- see whether the string is flat or sharp
- tune to Standard tuning
- switch to Drop D

No account, backend or database is required for Sprint 1.

---

# 43. Things explicitly NOT to build first

Avoid these until the core product works:

- large account system
- comments
- ratings
- social feed
- admin dashboard
- AI/ML chord recognition
- huge PostgreSQL schema
- complex microservices
- Kubernetes
- paid subscriptions
- native iOS/Android apps
- full tablature editor

The first goal is not infrastructure sophistication.

The first goal is:

```text
https://tuneandslam.com/tuner
```

and it should be genuinely good.

---

# 44. Future ideas

After the core roadmap is successful, consider:

- bass-specific tools
- ukulele support
- scale library
- fretboard trainer
- interval trainer
- ear training
- expanded chord and alternate-voicing recognition
- durable practice statistics
- backing tracks
- setlists
- playlists
- Guitar Pro import
- MusicXML import
- interactive playback
- practice section looping
- tempo reduction
- localization
- optional native wrappers/apps

Do not let future ideas delay the MVP.

---

# 45. Trademark / brand protection

Once the MVP exists and the project is definitely staying under the TuneAndSlam name, investigate trademark registration before serious marketing spend.

Priority should be the word mark:

```text
TuneAndSlam
```

The graphical T&S logo can be considered separately once the final visual identity is stable.

Before filing, perform a proper similarity search for relevant marks, not only a normal web search.

Likely relevant trademark categories should be reviewed with professional guidance before filing, especially software, online software/service and music education-related categories.

---

# 46. Product success criteria

The project should first prove that people find the utility useful.

Early success metrics:

- tuner sessions
- completed tuning sessions
- repeat users
- tuning preset usage
- metronome sessions
- organic search impressions
- organic clicks
- average sessions per returning user

Later:

- song searches
- song page traffic
- tune-for-song usage
- registered users
- favorites
- tab contributions
- community retention

---

# 47. Codex / AI development instructions

When an AI coding agent works on this repository, follow these rules:

1. Read this README before making architectural changes.
2. Prioritize the current roadmap phase only.
3. Do not introduce backend dependencies into tuner/metronome logic.
4. Keep audio processing local to the browser.
5. Keep DSP/music logic independent from React components.
6. Prefer simple, testable implementations over premature abstractions.
7. Add tests for music math and critical tuner logic.
8. Preserve offline capability.
9. Do not add accounts/community infrastructure before it is required.
10. Do not expose microphone audio or sensitive user data to the backend.
11. Keep mobile UX a first-class requirement.
12. Update this README when major architectural decisions change.

When beginning implementation, start with **Sprint 1** unless explicitly instructed otherwise.

---

# 48. Current project summary

TuneAndSlam should launch as a fast, free, offline-capable guitar toolkit and gradually become a community guitar platform.

The core technical strategy is:

```text
Next.js + TypeScript
        +
Web Audio API
        +
PWA / offline
        +
ASP.NET Core API later
        +
PostgreSQL later
```

The core product strategy is:

```text
Make the tuner excellent first.
Ship early.
Build the platform around real usage.
```
