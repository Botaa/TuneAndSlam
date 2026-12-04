<div align="center">
  <img src="public/icons/icon.svg" alt="TuneAndSlam logo" width="88" height="88" />
  <h1>TuneAndSlam</h1>
  <p><strong>Tune. Learn. Play.</strong></p>
  <p>A browser-based guitar toolkit that brings tuning, practice and songs together.</p>
  <p>
    <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js_16-111111?style=flat-square&logo=nextdotjs&logoColor=white" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="ASP.NET Core 10" src="https://img.shields.io/badge/ASP.NET_Core_10-512BD4?style=flat-square&logo=dotnet&logoColor=white" />
    <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" />
  </p>
  <p><a href="#what-you-can-do">Features</a> · <a href="#under-the-hood">Engineering</a> · <a href="#run-locally">Run locally</a> · <a href="#documentation">Documentation</a></p>
</div>

---

## Why TuneAndSlam?

Practicing guitar often means switching between a tuner, a metronome, chord diagrams and song tabs. TuneAndSlam brings these tools into one place, so players can move from getting in tune to learning a song with less interruption.

The core tools work without an account, process microphone audio on the device and support offline practice once the app is ready offline. Accounts add saved favorites and community contributions.

**A typical session:** find a song → load its tuning → tune your guitar → practice chords and rhythm → explore tabs.

## What you can do

| | Feature | What it offers |
| :---: | --- | --- |
| 🎸 | **Tune your guitar** | Real-time chromatic and guitar tuning, six presets, custom tunings and clear flat / in-tune / sharp feedback. |
| 🥁 | **Keep your rhythm** | A 40–240 BPM metronome with tap tempo, an accented first beat and a visual beat indicator. |
| 🎼 | **Learn and practice chords** | Nine chord shapes with fretboard diagrams and reference audio, plus looping progressions and randomized chord practice. |
| 🎧 | **Practice by listening** | On-device chord recognition with session accuracy and streaks for the nine supported standard-tuning shapes. |
| 🔎 | **Find your next song** | A curated, searchable song catalogue with artist pages, tuning information and one-click “Tune my guitar” links. |
| ▶️ | **Play interactive tabs** | Notation and playback powered by alphaTab, with speed controls, bar loops and local Guitar Pro / MusicXML imports. |
| 🤝 | **Save and contribute** | Google sign-in, private favorites, community tabs, revision history, ratings, comments and moderation. |
| 📱 | **Take core tools offline** | An installable PWA with cached tuning, metronome, chord practice and bundled catalogue pages. |

Community features require the API and a connection. Interactive tab player offline support is not guaranteed. Chord recognition is a focused practice aid for the supported shapes, with accuracy dependent on the instrument, microphone and environment.

## Under the hood

A full-stack application combining browser audio processing with a separate account and community API.

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Audio & notation | Web Audio API, YIN pitch detection, chroma/Goertzel chord recognition, alphaTab |
| Backend | ASP.NET Core 10, Entity Framework Core, PostgreSQL |
| Authentication | Google OAuth, cookie sessions, CSRF protection |
| Offline & delivery | Static export, versioned service worker, PWA manifest |
| Development & checks | Vitest, GitHub Actions, Docker Compose, local HTTPS proxy |

### Engineering highlights

- **Audio stays on the device.** Pitch detection and chord recognition run locally. Microphone samples are not uploaded to the API.
- **Timing follows the audio clock.** The metronome schedules clicks ahead with Web Audio; delayed JavaScript timers skip missed beats instead of playing a burst.
- **Core tools run independently.** The static frontend supports anonymous practice without a database or account service. The API handles accounts and community content.
- **Music logic is separated from the UI.** Pitch analysis, note conversion, tuning validation and practice logic live in dedicated modules with unit tests.
- **Offline behavior is explicit.** A generated service worker caches the static app, while account and community data stay outside the offline cache.
- **Community contributions have a review workflow.** Owner-scoped edits, revision approval, reports and an audit trail support content moderation.

```text
src/app/          Pages and routes
src/components/   UI and interactive tools
src/audio/        Audio capture, pitch detection and timing
src/lib/          Music utilities, catalogue and application logic
src/pwa/          Service worker
api/              ASP.NET Core API and database schemas
scripts/          Local development, static preview and PWA tooling
```

## Run locally

### Core guitar tools

Requires **Node.js 22.12+** and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000/tuner](http://localhost:3000/tuner/). Allow microphone access to use the tuner or listening practice. Microphone access requires HTTPS outside localhost.

### Full app with accounts and community tabs

The Windows setup uses Docker Desktop in Linux-container mode, PowerShell 7 and an installed .NET SDK for the local HTTPS certificate.

After installing npm dependencies:

```powershell
npm run local:setup
npm run local:start
```

Open [localhost:8443](https://localhost:8443). Google sign-in also requires OAuth credentials; follow the [local development guide](docs/local-development.md) for configuration and shutdown instructions.

### Development commands

| Command | Purpose |
| --- | --- |
| `npm test` | Run the frontend unit tests |
| `npm run typecheck` | Check TypeScript types |
| `npm run build` | Export the frontend to `out/` and generate the PWA assets |
| `npm run preview` | Serve the production export at `http://127.0.0.1:4173/` |

Use the production preview to check offline behavior; development mode does not register a service worker.

## Project status

The features above are implemented in the repository. Public deployment and real-device audio acceptance remain separate validation steps; this README does not claim a verified production release. The song catalogue is a curated, build-time collection, and listening practice supports the nine bundled chord shapes.

## Documentation

- [Local development](docs/local-development.md) · [Deployment](docs/deployment.md) · [Validation checklist](docs/validation.md)
- [Accounts and authentication](docs/accounts.md)
- [Community tabs and moderation](docs/community-tabs.md) · [Ratings and comments](docs/community-ratings.md)
- [Interactive tabs and third-party licenses](docs/interactive-tabs.md)
- [Chord recognition and its scope](docs/advanced-learning.md) · [Song catalogue](docs/song-catalogue.md)
- [Historical implementation notes and roadmap](docs/project-history.md)
