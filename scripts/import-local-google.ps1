param([Parameter(Mandatory=$true)][string]$Path)
$ErrorActionPreference = 'Stop'
$source = Get-Content -LiteralPath $Path -Raw | ConvertFrom-Json
$client = $source.web
if (!$client.client_id -or !$client.client_secret) { throw 'Choose the JSON download for a Google Web application OAuth client.' }
if ('https://localhost:8443/api/auth/google-callback' -notin $client.redirect_uris) { throw 'The required localhost redirect URI is missing from this client.' }
Set-Location (Join-Path $PSScriptRoot '..')
$settings = Get-Content .local/settings.json -Raw | ConvertFrom-Json
$settings.GoogleClientId = $client.client_id
$settings.GoogleClientSecret = $client.client_secret
$settings | ConvertTo-Json | Set-Content .local/settings.json
& (Join-Path $PSScriptRoot 'setup-local.ps1') -ConfigureOnly
Write-Host 'Google credentials saved locally. Restart the local stack to activate them.'
