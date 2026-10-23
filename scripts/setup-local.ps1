param([switch]$ConfigureOnly)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
New-Item -ItemType Directory -Force .local | Out-Null
$settingsPath = Join-Path (Get-Location) '.local/settings.json'
if (!(Test-Path -LiteralPath $settingsPath)) {
    $settings = [ordered]@{
        DatabasePassword = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
        CertificatePassword = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
        GoogleClientId = ''
        GoogleClientSecret = ''
        ModeratorIds = ''
    }
    $settings | ConvertTo-Json | Set-Content -LiteralPath $settingsPath
}
$settings = Get-Content -LiteralPath $settingsPath -Raw | ConvertFrom-Json
if (!$ConfigureOnly) {
    & dotnet dev-certs https --export-path .local/localhost.pfx --password $settings.CertificatePassword
    if ($LASTEXITCODE -ne 0) { throw 'HTTPS certificate export failed.' }
    & dotnet dev-certs https --trust
    if ($LASTEXITCODE -ne 0) { throw 'Trust the localhost development certificate before starting.' }
    $certificate = [Security.Cryptography.X509Certificates.X509Certificate2]::new(
        (Join-Path (Get-Location) '.local/localhost.pfx'), $settings.CertificatePassword,
        [Security.Cryptography.X509Certificates.X509KeyStorageFlags]::EphemeralKeySet)
    $pem = "-----BEGIN CERTIFICATE-----`n" + [Convert]::ToBase64String($certificate.RawData, [Base64FormattingOptions]::InsertLineBreaks) + "`n-----END CERTIFICATE-----`n"
    Set-Content .local/localhost.pem $pem
    $certificate.Dispose()
}
@{
    ConnectionStrings = @{ Accounts = "Host=db;Database=tuneandslam;Username=tuneandslam;Password=$($settings.DatabasePassword)" }
    Authentication = @{ Google = @{ ClientId = $settings.GoogleClientId; ClientSecret = $settings.GoogleClientSecret } }
    DataProtection = @{ KeysPath = '/keys' }
    Community = @{ ModeratorIds = $settings.ModeratorIds }
    Kestrel = @{ Certificates = @{ Default = @{ Path = '/certs/localhost.pfx'; Password = $settings.CertificatePassword } } }
} | ConvertTo-Json -Depth 6 | Set-Content .local/api.json
Set-Content .local/compose.env "DB_PASSWORD=$($settings.DatabasePassword)"
Write-Host 'Local configuration ready. OAuth callback: https://localhost:8443/api/auth/google-callback'
if (!$settings.GoogleClientId) { Write-Host 'Google login awaits credentials in .local/settings.json.' }
