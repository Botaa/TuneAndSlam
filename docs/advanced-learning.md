# Advanced learning and chord recognition — v2.0

## Chord listening practice

Open `/chord-listening/`, choose the chords for the session and press **Start
listening**. The page shows a target from the nine bundled open chords. Strum it
once in standard tuning, let it ring, then let it fade before the next attempt.
The target shape can be hidden for a harder memory exercise.

A stable recognized chord counts as an attempt. Correct answers advance after a
short pause; incorrect answers keep the same target. The page shows correct
answers, accuracy, current streak, best streak and skips. Results are intentionally
session-only and reset when a new session starts or the page is reloaded.

## Recognition boundaries

The browser computes a 12-bin chroma profile over E2–E5 with a Hann window and
Goertzel frequency measurements, then compares it with the pitch classes of the
nine chord-library shapes. Broadband noise, weak input, incomplete pitch-class
coverage, close scores and unstable readings are rejected. Three consistent
analysis windows are required before a result is exposed.

This is deterministic signal processing, not a trained AI model. It is intended
as practice feedback and can be wrong with alternate voicings, non-standard
tuning, strong room noise, muted strings, poor intonation or a very quiet
unamplified instrument. Only the nine bundled standard-tuning shapes are in scope.

Microphone capture requests disabled echo cancellation, browser noise suppression
and automatic gain where the browser honors those constraints. Samples are read
from Web Audio in memory. Audio and results are never uploaded, stored or sent to
the account API. Capture stops on explicit stop, page hiding, navigation, input
disconnection or audio interruption.

## Manual acceptance

- On iPhone Safari and a desktop browser, allow the microphone and play each of
  C, D, E, F, G, A, Am, Dm and Em in standard tuning.
- Check correct, incorrect, skipped, streak and accuracy behavior; hide and reveal
  the diagram; change the selected chord set while stopped.
- Try silence, speech, claps, single notes, background music, noisy rooms and
  partially muted chords. Ambiguous input should normally remain ungraded.
- Cancel while permission is pending, disconnect the input, background the page,
  deny permission and interrupt Web Audio. Confirm capture and timers stop.
- After a production export, confirm `/chord-listening/` is included in the PWA
  cache and reopens offline; microphone permission still follows browser policy.

The coding pass ran unit tests only. It did not run a production build, typecheck,
browser/device microphone check or deployment.
