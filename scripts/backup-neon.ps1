param(
    [string]$OutputDirectory = ".\backups"
)

$ErrorActionPreference = "Stop"

if (-not $env:DATABASE_URL) {
    throw "Set DATABASE_URL in this PowerShell session before running the backup."
}
if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
    throw "pg_dump was not found. Install PostgreSQL command-line tools and try again."
}

New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupFile = Join-Path $OutputDirectory "whatsapp-catalog-$timestamp.dump"

pg_dump --format=custom --no-owner --no-acl --file $backupFile $env:DATABASE_URL
if ($LASTEXITCODE -ne 0) {
    Remove-Item $backupFile -ErrorAction SilentlyContinue
    throw "pg_dump failed. No usable backup was created."
}

Write-Host "Backup created: $backupFile"
