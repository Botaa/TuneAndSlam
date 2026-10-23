# Ratings and comments — v1.3

## Reader features

Open an approved community tab on a song page. Signed-in readers can give one
rating from 1 to 5 stars, change it by choosing another value, or clear it. The
displayed average and count include the latest value from each account. A tab's
author cannot rate their own arrangement.

Signed-in users can post comments up to 1,000 characters. The latest 100 visible
comments are returned with the tab; the total visible count is shown separately.
Comment text is rendered as plain React text. Authors can remove their own
comments. Removal is a soft hide so existing reports and moderation history keep
their referential integrity.

Readers can report another user's comment with a 10–1,000 character reason. The
moderation page has a separate reported-comments queue. A moderator can dismiss
the reports, remove the comment, or remove it and suspend its author. These
actions are written to the existing tab audit log.

## Data and request boundaries

Apply `api/tabs-schema.sql` before using v1.3. It adds `TabRatings`, `TabComments`
and `TabCommentReports` without replacing existing tab data. Running the local
stack applies this idempotent schema automatically.

All writes require an authenticated same-origin session, a fresh CSRF token and
the contribution rate limit. Suspended users cannot create or change ratings or
comments. Ratings and comments can only be added to a visible tab with an
approved revision. One database row per tab/account makes rating updates
idempotent; an open comment report is also unique per comment/reporter.

Community responses remain private/no-store API data and are not placed in the
PWA cache or browser persistent storage.

## Manual acceptance

- With two accounts, rate one approved tab and confirm the average/count update.
  Change and clear the rating, and confirm the author cannot rate their own tab.
- Post multiline and boundary-length comments. Confirm empty, oversized and
  control-character bodies fail, and literal HTML remains harmless text.
- Remove an owned comment. Report another account's comment twice and confirm
  only one open report appears.
- As moderator, dismiss one comment report, remove another comment, and suspend
  a commenter. Confirm the action is audited and suspension blocks new community
  writes.
- Check anonymous, expired-session, missing-CSRF, forged-ID, rate-limit and
  concurrent rating/report cases against PostgreSQL.

The coding pass ran unit tests only. It did not run a production build, API
build, schema application, browser test, backend restart or deployment.
