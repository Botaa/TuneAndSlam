# v0.5 validation

## Verified in this implementation

- All 32 unit tests pass; TypeScript and the production static export pass.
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
