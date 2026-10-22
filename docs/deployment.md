# Deployment

## Accounts (v0.9 and later)

The public tools remain a static export. Accounts additionally need the API,
PostgreSQL and Google OAuth configuration described in [accounts.md](accounts.md).
Route /api/* to the API on the same HTTPS origin and bypass CDN caching for it.
The static-only instructions below do not enable Google login or cloud favorites.

## Static tools

Build with Node.js 22.12+ using `npm ci`, `npm test`, and `npm run build`.
Publish the complete `out/` directory at the root of an HTTPS origin.
The build command includes service-worker generation; running only `next build`
does not produce the offline worker. No API, server-side runtime or secrets are
required.

For Cloudflare Pages, use build command `npm run build` and output directory
`out`. The included `_headers` file prevents caching `/sw.js` and the manifest
and sets basic response headers. Other static hosts must apply equivalent
headers. Serve `.webmanifest` as `application/manifest+json`, `.js` as JavaScript,
and directory URLs from their `index.html`. Do not rewrite missing asset requests
to the home page.

Deploy the complete export atomically: the worker installation fetches every
listed resource and fails safely if any required file is absent. Keep the
previous deployment available until the new upload is complete. The old worker
remains usable when a new installation fails.

On first visit, wait for “Ready offline” before disconnecting. The service worker
uses an isolated cache name derived from the exported file contents. Updates
wait for user action or for all old tabs to close. “Update & reload” activates
the saved version, reloads controlled tabs and stops any active audio; save
custom tuning edits first. Activation removes only older `tuneandslam-` caches,
not custom tunings in localStorage or unrelated origin caches.

Routes use ordinary document navigation so their complete cached HTML and
JavaScript work offline; preserve this behavior or add RSC-aware caching before
switching navigation to client-prefetched Next.js links.

## Release checks still requiring the deployment owner

- Choose/configure the hosting project and publish `out/`.
- Connect `tuneandslam.com`, validate HTTPS and the service-worker headers.
- On Android and iOS, install/add to home screen, close and reopen offline.
- Test a real microphone/guitar and listen to metronome timing on phones.
- Verify a second deployment offers an update and retains saved custom tunings.

This implementation has not published a public deployment or changed DNS.
