$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $root 'logs\remotion'
$statusPath = Join-Path $logDir 'studio-status.json'

if (-not (Test-Path $statusPath)) {
  Write-Output 'No studio status file found.'
  exit 1
}

try {
  $status = Get-Content $statusPath -Raw | ConvertFrom-Json
} catch {
  Write-Output 'Failed to parse studio status file.'
  Write-Output $_.Exception.Message
  exit 1
}

if (-not $status.pid) {
  Write-Output 'No PID found in studio status file.'
  exit 1
}

$process = Get-Process -Id $status.pid -ErrorAction SilentlyContinue

if (-not $process) {
  Write-Output "Process $($status.pid) is not running."
  exit 0
}

Stop-Process -Id $status.pid -Force

Write-Output "Stopped Remotion Studio process $($status.pid)."
