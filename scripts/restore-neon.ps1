param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile
)

$ErrorActionPreference = "Stop"

if (-not $env:DATABASE_URL) {
    throw "Set DATABASE_URL to the intended restore target before running restore."
}
if (-not (Get-Command pg_restore -ErrorAction SilentlyContinue)) {
    throw "pg_restore was not found. Install PostgreSQL command-line tools and try again."
}
if (-not (Test-Path -LiteralPath $BackupFile -PathType Leaf)) {
    throw "Backup file does not exist: $BackupFile"
}

Write-Warning "This operation can replace objects in the target database."
$confirmation = Read-Host "Type RESTORE to continue"
if ($confirmation -cne "RESTORE") {
    throw "Restore cancelled."
}

pg_restore --clean --if-exists --no-owner --no-acl --dbname $env:DATABASE_URL $BackupFile
if ($LASTEXITCODE -ne 0) {
    throw "pg_restore reported an error. Inspect the target database before retrying."
}

Write-Host "Restore command completed. Verify application data and constraints before using the database."
