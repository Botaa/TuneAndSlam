# v2.0.0 validation

## Current milestone: advanced learning and chord recognition

99 unit tests pass in 13 files. New tests recognize all nine bundled chords from
decaying synthetic guitar-like strums, reject silence/noise/invalid input, require
stable windows and verify session accuracy/streak/skip accounting. No production
build, typecheck or browser/device microphone test ran. See [advanced learning](advanced-learning.md).

## Previous milestone: ratings, comments and community moderation

94 unit tests pass in 12 files. New coverage validates rating/comment boundaries,
fixed same-origin request routes and malformed community response rejection. No
production/API build, schema application, backend restart or browser/device check
ran. See [ratings and comments](community-ratings.md).

## Previous milestone: interactive tabs

92 unit tests pass in 12 files, including alphaTab parser tests across six tunings,
capo, notation validation, bar-loop boundaries, MusicXML parsing and file limits. No production
build or browser/device playback check ran. See [interactive tabs](interactive-tabs.md).

## Previous milestone: community tabs code and unit tests only

- All 81 tests across 11 files pass, including 20 tab tests for validation,
  request boundaries, CSRF, conflicts, cancellation and malformed responses.
- No frontend/API build, typecheck, schema application, browser/device checks or
  deployment ran. Backend authorization, concurrency and PostgreSQL integration
  still require the owner's acceptance checks in [community tabs](community-tabs.md).
- The preceding 1.0 code added error recovery/help and account snapshot hardening;
  its frontend unit suite passed 61 tests. Public stable-release acceptance was
  not performed.

## Previous milestone: v0.9 accounts code and unit tests only

- All 57 frontend/domain/worker unit tests pass. New coverage validates session
  responses, favorite target integrity, API credential/CSRF behavior, error and
  expiry responses, and service-worker bypass of account requests.
- No .NET restore/build, database setup, live Google sign-in, typecheck, frontend
  build or browser verification was run. These are explicitly left to the owner.
- See [account setup and manual acceptance](accounts.md). The live preview remains
  an older export until the owner builds and deploys the app.

## Previous milestone: v0.8.0 code and unit tests only

- All 50 unit tests pass, including six tune-for-song tests covering every
  catalogue link, saved-selection precedence, malformed/unknown links,
  conflicting tuning queries, explicit route priority, storage-free fallback
  and capo separation.
- Per the owner's request, no v0.8.0 build, typecheck, preview or browser/device
  verification was run. The previously exported preview is not this version.
- Manual acceptance after building: open Tune my guitar from Everlong and
  confirm Drop D and song context; reload the link with a custom tuning saved;
  repeat with blocked storage and offline after cache readiness. Try an invalid
  song/preset link, and change the tuning or switch to Chromatic then Restore.
  Confirm the microphone stays off until Start microphone and that Wonderwall
  tunes open strings in Standard before adding capo 2. Return to song details.

## Earlier milestones: verified before v0.8.0

- All 44 unit tests pass; TypeScript and the production static export pass.
- v0.7.0 catalogue browser checks passed: multiword/accent-insensitive search,
  combined tuning/artist filters, no-results and reset states, arrangement-specific
  Wonderwall details and source links. The update activated v0.7.0. With the
  preview stopped and port confirmed unavailable, a song reloaded, a previously
  unvisited artist page opened and search worked offline. List and detail views
  were checked at a 390px viewport override with no horizontal overflow.
- v0.6.0 trainer browser checks passed: progression changes, add/remove steps,
  random mode and chord selection, three-beat switching, start/stop, chord
  advancement and live tempo changes. The mobile layout has no horizontal
  overflow. With the preview stopped and its port confirmed unavailable, the
  trainer reloaded and started offline. Actual phone audio remains a manual check.
- v0.5.1 browser check: the existing v0.5 installation offered Update & reload
  and activated v0.5.1. After stopping the preview and confirming the port was
  unreachable, F major opened and reloaded offline. Playback entered its playing
  state, completed automatically, replayed and stopped manually. The barre diagram
  and fingering table were visually checked. This does not verify audible output.
- Browser check on `/` and `/tuner/`: preset selection, creating a custom tuning,
  persistence after reload, editing, invalid-note rejection, deletion and
  fallback to Standard all passed.
- The responsive single-column layout was visually inspected in the app browser.
- Metronome browser checks passed for start/stop, visual beat progression,
  live tempo changes, range clamping and returning from the tuner in a stopped
  state. Real audio listening and phone hardware checks remain manual.
- Production PWA: after “Ready offline”, stopped the preview server and
  independently confirmed it was unreachable. The tuner reloaded; the previously
  unvisited metronome opened and started; the tuning library and Drop C page
  opened with the correct target notes.
- A second production build was served on the same origin. “Update & reload”
  appeared; activating it reloaded the page and removed the update prompt.
- Real guitar accuracy, phone hardware and blocked-storage UI remain manual
  acceptance items; storage failure behavior is covered at the unit level.

## Automated checks

Run `npm test`, `npm run typecheck`, and `npm run build`.
The static export should contain `/index.html`, `/tuner/index.html` and
`/metronome/index.html`, `/tunings/index.html`, all six preset pages,
`/offline/index.html`, `/manifest.webmanifest` and `/sw.js`.
Unit tests cover the six preset definitions, string targeting, enharmonic notes,
signed cents, custom tuning validation, storage validation/failures, YIN pitch
detection at 44.1/48 kHz, and pitch stabilization.
Metronome tests cover audio-clock scheduling, jitter, missed beats, tempo changes,
40/240 BPM boundaries, tap averaging, double-tap rejection and tap reset.
Worker tests cover precaching, failed-install cleanup, explicit update activation,
cache ownership, offline navigation/query normalization, asset/RSC isolation and
fallback behavior. A failed cache installation must not claim offline readiness.

## PWA acceptance

- Build and run `npm run preview` on port 4173; do not test caching with `next dev`.
- Visit only the tuner, wait for “Ready offline”, stop the server and reload.
- Open metronome, tuning library and each preset without the server.
- Create/edit a local custom tuning offline and verify it after reload.
- Visit an unknown URL offline; the fallback must link to the saved core tools.
- Deploy a changed build, reopen while online, wait for “Update & reload”.
  Activating the update must refresh the page and retain saved custom tunings.
- Test blocked/quota-limited cache storage; first-install failure must show an error.
- On a physical Android/iOS device over HTTPS, install, close and reopen offline.
- Clearing site data or browser cache eviction requires a new online visit.

## Song catalogue acceptance

- Search by title, artist and tuning; combine dropdown filters and clear them.
- Confirm unmatched combinations show a useful empty state.
- Open song → artist → song, and follow the tuning information link.
- Confirm null tempo/key/capo values appear as Unverified, not zero or None.
- Check each source's supported fields and arrangement description. Source
  websites require network access; the app does not copy their lyrics or tabs.
- Confirm unique page titles, canonical URLs, JSON-LD, sitemap and robots export.
- After Ready offline, stop the preview, reload the catalogue, search, and open
  a previously unvisited detail or artist page.
- See [catalogue maintenance](song-catalogue.md) for the data source and scope.

## Chord trainer acceptance

- Open `/chord-trainer/` from Practice or the chord library. The default is
  G → D → Em → C, 80 BPM and four beats per chord.
- Edit each progression step; add/remove steps within the one-to-eight limit.
  Verify repeated chords are allowed and the sequence loops in displayed order.
- Choose random mode and a chord set. At least one must remain selected; with
  multiple choices, adjacent chords must differ. The next preview must match
  the next displayed chord.
- Check 1/2/3/4/6/8 beats per change and 40–240 BPM. Each change should coincide
  with the accented click. Tempo changes live; structural settings lock while
  running. Empty/invalid tempo input restores or clamps on blur.
- Stop/restart, navigate away and hide the page: release audio and restart at
  the beginning. A cancelled pending audio start must not later start playing.
- Reload offline after Ready offline; practice must still start. Settings reset
  on reload. No microphone access, recording or grading is involved.
- Unit coverage includes repeat/loop behavior, deterministic random previews,
  exclusion of adjacent duplicates, all switch intervals and scheduler stalls.

## Chord library acceptance

- Open `/chords/` and all nine detail pages, including C major, A minor and E minor.
- Confirm diagram direction (string 6 on the left), open/muted markers, finger
  numbers and F major's full first-fret barre. Tables provide the same information
  without requiring the diagram.
- Start and stop reference playback, wait for automatic completion, then replay.
  Navigating away or hiding the page stops playback; no microphone is needed.
- All fingerings are for Standard tuning, regardless of the tuner's last preset.
- After the new PWA version is ready, open a previously unvisited chord offline.
- Unit tests verify every fingering's pitch classes against its named triad,
  valid finger numbers and the exclusion of muted strings from playback.

## Metronome acceptance

- Open `/metronome/` directly and through the header.
- Start at 120 BPM: four quarter notes per bar, with a higher first click.
- Use the slider, number field and +/− buttons while playing; verify 40–240 limits.
- Clear the number field or enter an out-of-range value, then blur/press Enter:
  restore or clamp the tempo without invalid audio timing.
- Tap at least twice, continue tapping to average intervals, then pause more
  than two seconds and confirm that a new tap sequence starts.
- Stop/restart; playback should restart on beat one with no overlapping loops.
- Hide the tab, navigate to the tuner or interrupt audio: sound must stop.
- Check a phone's audio output and real listening accuracy at 40, 120 and 240 BPM.
- No microphone permission is needed. Offline reload works after the PWA cache is ready.

## Browser acceptance

- Visit `/` and `/tuner/`; use keyboard navigation and a narrow mobile viewport.
- Select each of the six presets and verify string order (6 to 1), notes and target Hz.
- Lock a string manually, then return to automatic selection.
- Create a named custom tuning with sharps/flats, select it, reload, and verify persistence.
- Edit its name and notes, reload, then delete it. Deleting the selected tuning returns to Standard.
- Cancel editing/deletion and verify the original tuning is unchanged.
- Submit malformed notes, a blank/duplicate name and notes outside E1–E6.
- Block browser storage and verify that changes work for this visit with a visible warning.
- Deny microphone permission and check the actionable error; allow it and retry.
- Cancel a pending microphone request; any stream arriving later must be stopped.
- Stop the microphone or hide the page; the browser microphone indicator must turn off.

## Physical-device acceptance — still required

Latest feedback: the input meter reaches roughly halfway on an iPhone 12 using
Safari with an unamplified electric guitar. v0.5.1 therefore targets pitch
recognition with low-pass preprocessing, longer windows and gap-tolerant
stabilization. See [the investigation](tuner-investigation.md) for sources,
limitations and the device retest. The earlier amplitude changes below are history.

An iPhone 12 / Safari test reported no detected plucks without an error.
The follow-up fix lowers the amplitude gate from 0.008 to 0.001 RMS, tests quiet
decaying harmonic signals, resumes/checks audio processing after capture opens,
connects the analysis graph through a zero-gain output, and displays an input
level meter, capture mute state and reported noise suppression setting.
Noise suppression, echo cancellation and automatic gain control are requested
off; browsers may not report or honor all constraints. The phone-specific cause
and fix still need confirmation on the user's device.

After partial improvement was confirmed on the phone, the amplitude gate was
lowered again to 0.0002 RMS (about −74 dBFS, five times lower amplitude than 0.001).
The YIN confidence threshold is unchanged. Regression tests cover faint decaying
notes with low background noise for all presets at 44.1/48 kHz, as well as quiet
broadband noise above the new gate that must still be rejected.

Further phone feedback requested more sensitivity. v0.5 lowers the gate to
0.00002 RMS (another 10× in amplitude), extends the input meter to −110 dBFS,
and tests very faint decaying signals with noise at both sample rates.
Actual usable distance from an iPhone still requires physical testing; a lower
gate does not improve the signal-to-noise ratio or force uncertain pitches through.

After rebuilding, reload the phone online and choose “Update & reload”.
Start the microphone: check whether the input meter responds to speech and
plucked strings, then check pitch detection. A stationary empty meter indicates
an input/capture issue rather than just pitch rejection. Confirm there is no
microphone playback/feedback, and that stopping/hiding the page releases capture.

Use real acoustic/electric guitars and microphones on Windows, Android and iOS.
Check Standard, Drop C, the flat-spelled preset and a custom tuning in quiet and
noisy rooms. Confirm stable readings and sensible flat/sharp directions. Hold a
string within ±5 cents for at least 600 ms to mark it tuned; reset and preset
changes clear the session marks. In automatic mode, very detuned strings may be
closer to another target; select a string manually when changing tuning.

Generated tones do not substitute for physical-device testing.
Domain/DNS and public deployment are not completed in this local implementation.
Once loaded, tuning and custom editing need no backend or network requests.
