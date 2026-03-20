$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $root 'logs\remotion'
$statusPath = Join-Path $logDir 'studio-status.json'

if (-not (Test-Path $statusPath)) {
  Write-Output 'No studio status file found.'
  Write-Output "Expected: $statusPath"
  exit 1
}

try {
  $status = Get-Content $statusPath -Raw | ConvertFrom-Json
} catch {
  Write-Output 'Failed to parse studio status file.'
  Write-Output $_.Exception.Message
  exit 1
}

$running = $false
if ($status.pid) {
  $process = Get-Process -Id $status.pid -ErrorAction SilentlyContinue
  if ($process) {
    $running = $true
  }
}

$reachable = $false
try {
  $response = Invoke-WebRequest -Uri $status.url -UseBasicParsing -TimeoutSec 3
  $reachable = $response.StatusCode -eq 200
} catch {
}

Write-Output "PID: $($status.pid)"
Write-Output "Started: $($status.startedAt)"
Write-Output "Running: $running"
Write-Output "Reachable: $reachable"
Write-Output "URL: $($status.url)"
Write-Output "STDOUT: $($status.stdout)"
Write-Output "STDERR: $($status.stderr)"

if ($status.error) {
  Write-Output "Last Error: $($status.error)"
}
