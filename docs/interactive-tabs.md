# Interactive tabs — v1.2

## Try it

- Open `/tab-player/`, click **Open interactive tab & player**, then Play.
- Choose 25–150% speed. Use the two playback-bar fields and **Loop selected bars**.
  Clear range / loop restores the entire score. Clicking a note seeks; dragging
  selects a playback range. Repeated bars count as separate playback occurrences.
- Open a local Guitar Pro (`gp`, `gp3`, `gp4`, `gp5`, `gpx`) or MusicXML
  (`xml`, `musicxml`, `mxl`) file. Imports stay in memory on this device; they are
  not uploaded or published. Files are limited to 5 MB, 500 bars and 16 tracks.
  Actual compatibility depends on alphaTab's support for the file's notation.
- In a song's Add a tab / Edit latest version form, select **Interactive timed
  notes (alphaTex)**. Insert the original practice example or enter timed notes:

```text
:4 0.6 2.5 2.4 0.3 | 0.2 0.1 2.1 3.1
```

`fret.string` uses string 1 for the thinnest string. `:4` sets quarter notes, `:8`
eighth notes, `r` a rest, and `|` separates bars. Tuning/capo come from the form;
base tempo is 100 BPM and playback speed adjusts it. Use **Update interactive
preview**, then open its player. After edits, explicitly update the preview again.
Submit for moderation as before. Moderators can preview interactive submissions.
Full alphaTex metadata/track directives are intentionally excluded from this
single-guitar authoring mode. Local file imports retain their original tempo,
tracks, tuning and capo; the visible-track selector does not solo audio.

Old ASCII tabs remain readable. Their spacing does not reliably encode musical
rhythm, so they are not automatically converted into timed playback. Authors can
create a timed revision without destroying the previous text version.

## Architecture and licenses

Uses the unmodified `@coderline/alphatab` **1.8.4** distribution, MPL-2.0. Bundled
Bravura fonts use the SIL Open Font License; SONiVOX soundfont uses Apache-2.0.
License notices and the upstream source link are shipped beside the assets.
See [alphaTab installation](https://alphatab.net/docs/getting-started/installation-web/)
and [upstream source](https://github.com/CoderLine/alphaTab/tree/v1.8.4).

`prepare-alphatab.mjs` copies versioned assets from the pinned npm dependency into
ignored `public/vendor/alphatab/1.8.4/`. It runs after npm install, before dev,
local:start and production build. The player loads its script, font and soundfont
from the app's own origin only after opening a player; no CDN is required.
No notation engine is built from scratch and no Next bundler plugin is needed:
the UMD distribution supplies its own renderer worker/audio worklet entrypoint.

Community timed notes use a `#!alphatex` first-line marker in the existing revision
body. No database migration or backend restart is needed for this milestone.
Existing owner checks, moderation and revision history apply unchanged. The API
continues to store bounded text, not execute notation; the client parses timed
submissions before saving, and handles invalid externally submitted notation as
an error when opening the player. Raw text remains readable for moderation.

Visibility changes, page navigation, version replacement and unmount stop/pause
playback. Late library/file loads are ignored after teardown. Audio starts only
from an explicit Play action. Runtime errors preserve the original source.
Optional player assets are excluded from mandatory PWA precache so a large soundfont
does not block offline tuner/metronome installation. Player offline support is not
claimed; community tabs still need the API. Local imports require the player
assets to be accessible too.

## Validation

92 unit tests pass across 12 files. The new tests use alphaTab's real parser on
all six tunings and capo, and cover legacy text preservation, unsafe/invalid
notation, playback tick ranges, MusicXML parsing and local import size/type limits.
No production build, browser/device playback test or backend restart was run.
Owner checks: iPhone Safari audio start/pause/stop, speed while playing, loop
boundaries, seeks, local GP/MusicXML import, broken file errors, switching versions,
app backgrounding, and a timed contribution through moderator approval.
