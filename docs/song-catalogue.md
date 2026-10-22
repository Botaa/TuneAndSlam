# Song catalogue — v0.7

The first catalogue is a read-only, typed dataset in `src/lib/songs.ts`, shipped
with the static export. It contains nine songs and seven artists. There is no
live database service, editor, account system or network search in this version.
This keeps the current local-preview and offline installation workflow intact.
ASP.NET Core/PostgreSQL remain the intended next step for shared editing and
live catalogue updates. The tuner never depends on catalogue availability.

## Adding an entry

1. Add a unique artist slug/name if needed. Keep published slugs stable.
2. Add a song with a unique artist/slug pair and a valid preset ID.
3. Record the specific arrangement or scope of the reference, source URLs,
   the fields they substantiate and the date you actually checked them.
4. Use `null` for unknown BPM, key, capo and difficulty. In particular, unknown
   capo placement is not equivalent to no capo. Do not turn roadmap example
   values into verified recording facts.
5. Keep notes original and brief. Do not copy lyrics, scores or recordings.
6. Run `npm test`, `npm run typecheck`, `npm run build`. Artist/song routes,
   search results and sitemap are generated from the dataset. Publish the full
   export and activate the PWA update to deliver changed entries.

Current sources were checked on 2026-10-21. Fender's tuning articles and lesson
substantiate the cited tuning assignments. The Wonderwall teaching PDF supports
its arrangement-specific standard tuning, capo 2 and 86 BPM; these are not
asserted as measurements of every recording. Links are included on each song
page. Third-party sources may change or require a subscription to view fully.

## Routes and behavior

- `/songs/`: case/accent/punctuation-insensitive search with AND terms across
  title, artist and tuning; tuning and artist filters also intersect.
- `/songs/{artist}/{slug}/`: static details, source links and unknown-field labels.
- `/artists/`, `/artists/{slug}/`: artist index and associated songs.
- `/sitemap.xml`, `/robots.txt`: generated for the intended `tuneandslam.com`
  origin. Change canonicals and these files before using a different public domain.
- Search and bundled pages work offline after cache readiness. Source websites
  require internet access. The initial small catalogue is fully precached; review
  that policy before expanding to a large database.
- Milestone 8 adds Tune my guitar links to /tuner/ with song and tuning query
  parameters. The separate tuning information link remains available.

Search state resets on a fresh page load. No browsing history or search query
is stored or transmitted by the app.
