param([Parameter(Mandatory=$true)][guid]$UserId)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$composeArgs = @('compose','--env-file','.local/compose.env','-f','compose.local.yaml')
$sql = 'SELECT COUNT(*) FROM "Users" WHERE "Id" = ''' + $UserId.ToString() + ''';'
$found = $sql | & docker @composeArgs exec -T db psql -v ON_ERROR_STOP=1 -tA -U tuneandslam -d tuneandslam
if ($LASTEXITCODE -ne 0 -or "$found".Trim() -ne '1') { throw 'That user has not signed in to this local database.' }
$settings = Get-Content .local/settings.json -Raw | ConvertFrom-Json
$ids = @($settings.ModeratorIds -split ',' | Where-Object { $_ })
$settings.ModeratorIds = (@($ids + $UserId.ToString()) | Select-Object -Unique) -join ','
$settings | ConvertTo-Json | Set-Content .local/settings.json
& (Join-Path $PSScriptRoot 'setup-local.ps1') -ConfigureOnly
& docker @composeArgs restart api
if ($LASTEXITCODE -ne 0) { throw 'Could not restart the API.' }
Write-Host 'Local moderator access configured.'
