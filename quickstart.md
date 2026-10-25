# TuneAndSlam quick start

This file starts the complete local development stack and exposes it through a
temporary Cloudflare quick tunnel. Run the commands in **PowerShell**.

## Start the application

Open the first PowerShell window and run:

```powershell
Start-Process -FilePath 'C:\Users\Botond\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe'

while ($true) {
  docker version *> $null
  if ($LASTEXITCODE -eq 0) { break }
  Start-Sleep -Seconds 2
}

Set-Location 'F:\Projects\TuneAndSlam'
npm run local:start
```

Leave this window open. The command starts PostgreSQL, applies the account and
community schemas, starts the ASP.NET API, Next.js and the local HTTPS proxy.
Wait for both of these messages:

```text
TuneAndSlam: https://localhost:8443
Ready
```

The local application is then available at:

- <https://localhost:8443/>
- <https://localhost:8443/chord-listening/>

## Start the Cloudflare tunnel

Open a **second** PowerShell window and run:

```powershell
& 'C:\Program Files (x86)\cloudflared\cloudflared.exe' tunnel `
  --url https://127.0.0.1:8443 `
  --no-tls-verify `
  --origin-server-name localhost
```

Leave this window open too. Copy the `https://...trycloudflare.com` address from:

```text
Your quick Tunnel has been created! Visit it at ...
```

Using `127.0.0.1` avoids intermittent IPv6 `localhost` connection failures. Keep
the public Host header unchanged so account cookies and Google OAuth use the
tunnel domain.

The currently running tunnel created on 2026-10-25 is:

<https://pubs-distributor-jobs-conscious.trycloudflare.com/>

This address is temporary and changes whenever a new quick tunnel is created.
Anyone who knows the current link can reach the application while the tunnel is
running. Each temporary hostname needs its own authorized Google OAuth callback.
For the current tunnel that callback is
`https://pubs-distributor-jobs-conscious.trycloudflare.com/api/auth/google-callback`.

## Tunnel IP addresses

The current hostname resolves through Cloudflare to these shared edge addresses:

```text
104.16.230.132
104.16.231.132
```

These are **not fixed TuneAndSlam server IPs**. Cloudflare may change them, and
the application should be opened with the hostname rather than an IP because TLS
and tunnel routing depend on the hostname. Check the current values with:

```powershell
Resolve-DnsName pubs-distributor-jobs-conscious.trycloudflare.com `
  -Server 1.1.1.1 -Type A
```

## Stop everything

From any PowerShell window:

```powershell
Stop-Process -Name cloudflared -ErrorAction SilentlyContinue
Set-Location 'F:\Projects\TuneAndSlam'
npm run local:stop
```

You can also press `Ctrl+C` in the tunnel window and then in the application
window. `npm run local:stop` is useful if a window was closed without cleanup.

## First-time setup only

These commands are not needed for normal restarts:

```powershell
winget install --id Docker.DockerDesktop -e
winget install --id Cloudflare.cloudflared -e

Set-Location 'F:\Projects\TuneAndSlam'
npm install
npm run local:setup
```

Google OAuth settings and secrets stay in the Git-ignored `.local` directory.
Never paste those secrets into this file or commit them.

## Quick troubleshooting

- **Docker API / daemon error:** start Docker Desktop and wait for the loop in the
  first command block to finish.
- **Port 3000 or 8443 already in use:** run `npm run local:stop`, then start again.
- **`cloudflared` is not recognized:** use the full executable path shown above.
- **Tunnel returns 421:** use the tunnel command above without
  `--http-host-header`; the proxy accepts Cloudflare quick-tunnel hostnames.
- **Tunnel name does not resolve immediately:** wait a few seconds or query
  `1.1.1.1` with the `Resolve-DnsName` command above.
