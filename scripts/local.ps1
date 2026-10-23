param([ValidateSet('start','stop','database')][string]$Action = 'start')
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$composeArgs = @('compose','--env-file','.local/compose.env','-f','compose.local.yaml')
function Compose {
    & docker @composeArgs @args
    if ($LASTEXITCODE -ne 0) { throw 'Docker Compose failed. Check that Docker Desktop is running.' }
}
if (!(Test-Path .local/settings.json)) { throw 'Run npm run local:setup first.' }
if ($Action -eq 'stop') { & node scripts/local-stop.mjs; Compose stop; exit }
foreach ($port in @(3000,8443)) {
    if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
        throw "Port $port is already in use. Stop the existing development server first."
    }
}
& (Join-Path $PSScriptRoot 'setup-local.ps1') -ConfigureOnly
Compose up -d --wait db
foreach ($schema in @('api/schema.sql','api/tabs-schema.sql')) {
    Get-Content -LiteralPath $schema -Raw | & docker @composeArgs exec -T db psql -v ON_ERROR_STOP=1 -U tuneandslam -d tuneandslam
    if ($LASTEXITCODE -ne 0) { throw "Schema application failed: $schema" }
}
if ($Action -eq 'database') { exit }
Compose up -d api
Compose restart api
try { & node scripts/local-server.mjs }
finally { Compose stop }
