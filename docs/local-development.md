# Local full-stack development (Windows)

Prerequisites: Docker Desktop running in Linux-container mode, Node/npm,
PowerShell 7 (`pwsh`), and an installed .NET SDK for creating the local HTTPS
certificate. The API itself uses the official .NET 10 SDK Docker image, so the
host does not need a .NET 10 installation.

First setup (already performed on this machine):

```powershell
cd F:\Projects\TuneAndSlam
npm run local:setup
```

Start everything:

```powershell
npm run local:start
```

Open **https://localhost:8443**. Use this exact hostname/port for Google sign-in.
The launcher starts PostgreSQL, applies the two additive schema scripts, starts
and compiles the API, starts Next development mode, and proxies both behind local
HTTPS. First launch downloads Docker images/NuGet packages. No frontend production
build runs. API compilation is necessary to execute the backend.

Stop with **Ctrl+C** in the launch terminal, or from another terminal:

```powershell
npm run local:stop
```

The database and data-protection keys persist in Docker volumes. Stopping does
not erase accounts or tabs. Do not use `docker compose down -v` unless you intend
to erase the local database. All listeners bind to loopback; this configuration
does not publish the app on the internet or make it reachable from a phone.
The development database uses its own Docker network and has no host port.

## Google login

The private `.local/settings.json` file stores GoogleClientId and
GoogleClientSecret alongside random local database/certificate passwords and
ModeratorIds. `.local/` is ignored by Git. Do not commit or share these files.
Never put the Google secret in a `NEXT_PUBLIC_*` variable.

Create a Google OAuth **Web application** client in the TuneAndSlam Cloud project.
The required authorized redirect URI is exactly:

```text
https://localhost:8443/api/auth/google-callback
```

Use testing mode and add your Google account as a test user if required. No Google
API access beyond basic sign-in is needed. Fill the two Google fields locally,
then restart with `npm run local:stop` and `npm run local:start`. The generated
`.local/api.json` is mounted read-only in the API container.
Without credentials, anonymous tools and public tab reads work, but the Google
login endpoint returns a clear configuration error. Production still requires
OAuth configuration at startup.

After the first successful sign-in, configure moderator access using the internal
user ID (not Google subject/email) in ModeratorIds, then restart the local stack.
Keep production credentials/database separate from this development setup.

## Components

- `compose.local.yaml`: dedicated PostgreSQL 17 and .NET 10 API containers.
- `scripts/setup-local.ps1`: random secrets and trusted localhost certificate.
- `scripts/local.ps1`: database schema application, startup and shutdown.
- `scripts/local-server.mjs`: HTTPS reverse proxy plus Next development server.
- `scripts/local-stop.mjs`: authenticated loopback-only frontend shutdown.

The proxy validates the backend certificate against the exported local
certificate and preserves the HTTPS Host for Google callback generation. It does
not disable TLS verification. Proxy 8443 and Next 3000 must be free at startup.
The standard `npm run dev` remains frontend-only. The static preview and PWA
production build remain separate from this development setup.

If you downloaded Google's client JSON, import it without copying secrets into
chat or source files:

```powershell
pwsh -NoProfile -File scripts/import-local-google.ps1 -Path 'C:\path\to\client.json'
```

After the first sign-in, grant the intended account local moderator access:

```powershell
pwsh -NoProfile -File scripts/set-local-moderator.ps1 -UserId 'INTERNAL-USER-UUID'
```

This validates that the internal user exists, preserves other configured
moderators and restarts the API. The moderator page is `/moderation/`.
