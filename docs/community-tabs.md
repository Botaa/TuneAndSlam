# Community tabs — v1.1

## Using the feature

Open a song in `/songs/`, sign in, and choose **Add a tab**. Enter a section/title,
choose the arrangement's tuning and capo, paste plain-text tablature, inspect the
preview, confirm permission, and submit. The contributor sees the pending version;
other visitors see it only after a moderator approves it. The contributor's account
display name is public. Only the author can submit edits. Each edit is a new,
immutable text revision; moderation status may change. The previous approved
version remains public until another revision is approved. Readers can select
approved historical versions. Authors and moderators can also see pending/rejected
history. Hiding a tab removes all versions from public reads.

The original 1.1 milestone did not include interactive playback or file import;
these are now covered by [interactive tabs in 1.2](interactive-tabs.md). Ratings
and comments are covered by [v1.3](community-ratings.md); adding new catalogue
songs remains separate work. Unknown capo
values initially use 0 in the editor: the contributor must set the actual arrangement.
Text is rendered with React escaping in a horizontally scrollable `pre`, never HTML.
No tab data or draft is written to browser persistent storage or the service worker.
Drafts survive a successful same-account focus refresh, but are discarded if the
account changes or becomes unavailable. Keep a separate text copy before leaving.

## Operator setup (not executed by the coding agent)

1. Complete [accounts setup](accounts.md), including same-origin HTTPS and PostgreSQL.
2. Apply `api/schema.sql` if this is a fresh installation, then apply
   `api/tabs-schema.sql`. The latter is an additive, transactional schema update
   for existing installations too. Back up production before schema changes.
3. Set `Community__ModeratorIds` to comma-separated internal `Users.Id` UUIDs.
   Look these up in the database after the intended moderators have signed in.
   Never use Google IDs, email addresses or browser-supplied roles. An empty list
   means nobody can approve submissions; submissions remain private/pending.
4. Deploy the updated API and frontend. Open `/moderation/` with a configured
   moderator account and load the queue. Approve/reject revisions, inspect reports,
   take down entire tabs, dismiss reports, or suspend repeat contributors.
5. Review `/tab-guidelines/` and establish an operator-owned contact and complaint
   handling process before public launch. In-app reports currently require an
   account. The included guidelines are product copy, not jurisdiction-specific
   legal terms. Set the actual terms/contact process before inviting public uploads.

Moderation actions are recorded in `TabAudits`, including actor, tab, revision/action
and timestamp. Suspension prevents further tab submissions and edits; favorites and
existing unrelated published contributions remain accessible. Suspension plus hiding
is applied to the selected tab. Review the contributor's other tabs separately.
There is intentionally no one-click restore or unsuspend action in this release.

Limits: 8,000 UTF-16 characters per revision, 80-character titles, capo 0–12, six
catalogue tuning presets, up to 100 revisions per tab; lists/queues return at most
100 entries. Moderators process batches oldest-first and refresh. Song listings
show the 100 most recently updated visible entries. Request bodies are capped at
64 KiB (including JSON escaping). Contribution/review writes are limited to 10 per
minute per network address in addition to the existing global limiter. Apply the
trusted-proxy guidance in accounts.md; a proxy address shared by everyone affects
limits unless forwarding is explicitly configured by the operator.

## API

- `GET /api/tabs?song={artist/slug}`: approved public entries plus the caller's own
  latest submissions. No private owner IDs are returned to readers.
- `GET /api/tabs/{id}`: visible revision history. Hidden/pending-only tabs return
  404 to unrelated users; author and moderator can inspect them.
- `POST /api/tabs`: create a pending tab, requires authentication and CSRF.
- `POST /api/tabs/{id}/versions`: owner-only edit, expectedRevision prevents stale
  edits; hidden tabs are locked. Revisions are capped at 100.
- `POST /api/tabs/{id}/reports`: authenticated report, reason 10–1,000 characters;
  repeated open reports by the same reporter are normally ignored.
- `GET /api/moderation/tabs`: moderator-only pending/reports queue.
- `POST /api/moderation/tabs/{id}`: moderator-only approve/reject/hide/resolve/suspend.

All API responses are no-store; the service worker bypasses `/api/`. The browser
cancels obsolete requests and limits request time to 10 seconds. Server checks
catalogue membership, content bounds, rights confirmation, authentication,
ownership and moderation rights. Text revisions and their tab update save together
in a database transaction; EF concurrency tokens guard conflicting updates.

## Owner acceptance after building

- Configure two normal accounts plus a moderator; create a tab with account A.
  Verify pending data is invisible anonymously and to B, and B cannot edit it.
- Approve v1, submit v2, verify anonymous readers still see v1. Approve v2 and
  verify both approved versions are selectable. Reject another version and check
  it remains private. Try stale expectedRevision and simultaneous edits.
- Report as B; inspect its full history as moderator, take down, verify all public
  reads return 404 and revisions disappear from the pending queue. Verify the
  audit row and report resolution. Suspend and verify further submissions fail.
- Check missing CSRF, forged IDs, oversized bodies, invalid presets, negative capo,
  rate limits, and HTML/script text displayed literally. Test under PostgreSQL,
  not only a database substitute; race and authorization tests remain to be run.
- Verify iPhone editing, horizontal tab scrolling, same-account focus refresh,
  session expiration/account changes, failed saves preserving editor contents,
  offline failures, and anonymous tuner/metronome operation.

No frontend or API build, database migration, browser check or deployment was run
for this milestone. The frontend/domain unit suite is the automated check performed.
