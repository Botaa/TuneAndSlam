# Accounts and favorites — v0.9.0

## Implemented scope

- Google OAuth sign-in, secure HttpOnly cookie session and explicit sign-out.
- Private `/account/` UI listing favorite catalogue songs and system tunings.
- Save/remove controls on song detail pages and the tuner's selected system preset.
- PostgreSQL persistence, user-scoped queries and idempotent save/remove requests.
- No passwords, Google access/refresh tokens or microphone audio stored by the app.
- Anonymous guitar tools remain independent of the API. Cloud custom tunings,
  public usernames, account deletion UI and email/password login are later work.

The frontend is still a static export. The API lives in `api/`, using ASP.NET Core
10, EF Core and PostgreSQL. Account state exists only in memory in the frontend.
The session cookie lasts at most eight hours. Favorites load after authentication
and update only when the server confirms the write. Offline writes are not queued.
On session expiry or unavailable service, the app does not pretend saves succeeded.

## Owner setup (not executed by the coding agent)

1. Install a supported .NET 10 SDK/runtime and PostgreSQL. Restore the API's
   NuGet packages and review/update dependency patch versions before deployment.
2. Create a database and apply `api/schema.sql` with your migration/admin user.
   Use a separate runtime database user with only SELECT/INSERT/UPDATE/DELETE
   access to these two tables. The app does not create tables at startup.
3. Configure these environment variables for the API process, or use a secret
   manager. Never commit their values:

   ```text
   ConnectionStrings__Accounts=Host=...;Database=...;Username=...;Password=...
   Authentication__Google__ClientId=...
   Authentication__Google__ClientSecret=...
   DataProtection__KeysPath=/persistent/private/keys
   ASPNETCORE_URLS=https://localhost:7043
   ```

   Create the keys directory, restrict it to the service account and persist it
   across restarts. Back up the database and protect the key volume with storage
   encryption. All API instances must use the same keys and application name.
4. In Google Cloud, configure a Web OAuth client and consent screen. Register
   `https://YOUR-APP-HOST/api/auth/google-callback` as the exact redirect URI.
   For a local setup, use the exact HTTPS localhost origin/port of the proxy.
   Add test users while the Google application remains in testing mode.
5. Put the static frontend and `/api/*` behind ONE HTTPS origin. Route `/api/*`
   to the API, preserving the public Host and original path. Use a validated
   HTTPS upstream connection as well, so the backend sees HTTPS for callback
   generation and secure cookies. Serve all other paths from the static export
   (or proxy to the frontend development server for development).
   The stock `npm run preview` serves only static files; it does not supply an
   API or OAuth callback. A plain Cloudflare tunnel to port 4173 is not enough.
6. Do not cache `/api/*` in the proxy/CDN. The API emits `no-store`; the service
   worker bypasses the whole API namespace. Private responses must never fall
   back to the static app or offline HTML. No cross-origin/CORS setup is used.
7. Build/deploy both parts yourself. Commands, when ready:

   ```text
   dotnet restore api/TuneAndSlam.Api.csproj
   dotnet build api/TuneAndSlam.Api.csproj
   dotnet run --project api/TuneAndSlam.Api.csproj
   npm run typecheck
   npm run build
   ```

   The API deliberately does not blindly trust forwarded headers. If deploying
   behind an HTTP upstream instead, configure known proxy addresses and forwarded
   HTTPS/Host handling explicitly before enabling OAuth. Review the per-IP rate
   limit when a proxy shares its source IP; do not trust arbitrary client headers.

## API contract

| Method | Path | Behavior |
|---|---|---|
| GET | `/api/auth/session` | Current user or null, plus CSRF request token |
| GET | `/api/auth/google` | Google challenge, fixed return to `/account/` |
| GET | `/api/auth/google-callback` | OAuth middleware callback |
| POST | `/api/auth/logout` | End cookie session; CSRF required |
| GET | `/api/me/favorites` | Current user's `{kind,target}[]` |
| PUT | `/api/me/favorites` | Save `{kind,target}`; authenticated and CSRF-protected |
| DELETE | `/api/me/favorites` | Remove `{kind,target}`; authenticated and CSRF-protected |

`kind` is `song` or `tuning`. Song targets use `artist-slug/song-slug`; tuning
targets use a system preset ID. Writes never accept a user ID. The server derives
ownership from the protected session. `api/catalogue.json` is the allowed save
target list; a unit test checks that it matches the frontend catalogue. Removed
catalogue entries can still be removed from a user's favorites.

Mutations send `X-CSRF-Token` from a fresh session response and the same-origin
cookies. Session tokens and private favorites are not written to localStorage.
Account identity is keyed on Google's provider subject, not the email address.

## Validation still required

Only the frontend/domain unit suite was run for this milestone (57 tests).
No .NET restore/build, database migration, live OAuth, browser or deployment test
was executed, per the requested code-and-unit-tests scope.

Before launch, test with two separate Google accounts: their favorite lists must
remain independent, duplicate saves must yield one row, and one account must not
read or delete another's records. Verify absent/invalid CSRF tokens reject all
mutations, unauthenticated requests return 401, unknown targets return 400, and
sign-out invalidates access. Test expired sessions, Google cancellation, denied
consent, DB outages, offline navigation, multiple tabs, API rate limits and
restart with persisted data-protection keys. A failed request must not show a
successful favorite change. Test the deployment's HTTPS/proxy callback URL.

Implementation references:
- [Microsoft: external authentication without Identity](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/social/social-without-identity?view=aspnetcore-10.0)
- [Microsoft: Google login configuration](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/social/google-logins?view=aspnetcore-10.0)
- [Microsoft: CSRF protection](https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery?view=aspnetcore-10.0)

Community tabs extend this API in v1.1; see [tab setup](community-tabs.md).
The session endpoint returns user, CSRF token and favorites together in a single
authenticated snapshot; the client cancels obsolete refreshes.
