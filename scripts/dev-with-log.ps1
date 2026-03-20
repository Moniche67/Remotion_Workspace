$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $root 'logs\remotion'
$statusPath = Join-Path $logDir 'studio-status.json'
$stdoutPath = Join-Path $logDir 'studio-out.log'
$stderrPath = Join-Path $logDir 'studio-err.log'

New-Item -ItemType Directory -Force -Path $logDir | Out-Null

if (Test-Path $statusPath) {
  try {
    $existing = Get-Content $statusPath -Raw | ConvertFrom-Json
    if ($existing.pid) {
      $process = Get-Process -Id $existing.pid -ErrorAction SilentlyContinue
      if ($process) {
        Write-Output "Remotion Studio already running."
        Write-Output "PID: $($existing.pid)"
        Write-Output "URL: http://localhost:3000"
        Write-Output "STDOUT: $stdoutPath"
        Write-Output "STDERR: $stderrPath"
        exit 0
      }
    }
  } catch {
  }
}

if (Test-Path $stdoutPath) {
  Remove-Item $stdoutPath -Force
}

if (Test-Path $stderrPath) {
  Remove-Item $stderrPath -Force
}

$process = Start-Process `
  -FilePath 'npm.cmd' `
  -ArgumentList 'run', 'dev' `
  -WorkingDirectory $root `
  -RedirectStandardOutput $stdoutPath `
  -RedirectStandardError $stderrPath `
  -PassThru

Start-Sleep -Seconds 8

$running = $false
$reachable = $false
$errorMessage = $null

if (Get-Process -Id $process.Id -ErrorAction SilentlyContinue) {
  $running = $true
}

if ($running) {
  try {
    $response = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 5
    $reachable = $response.StatusCode -eq 200
  } catch {
    $errorMessage = $_.Exception.Message
  }
} else {
  $errorMessage = 'Studio process exited during startup.'
}

$status = [ordered]@{
  pid = $process.Id
  startedAt = (Get-Date).ToString('s')
  running = $running
  reachable = $reachable
  url = 'http://localhost:3000'
  stdout = $stdoutPath
  stderr = $stderrPath
  error = $errorMessage
}

$status | ConvertTo-Json | Set-Content -Path $statusPath -Encoding UTF8

Write-Output "PID: $($process.Id)"
Write-Output "Running: $running"
Write-Output "Reachable: $reachable"
Write-Output "Status: $statusPath"
Write-Output "STDOUT: $stdoutPath"
Write-Output "STDERR: $stderrPath"

if ($errorMessage) {
  Write-Output "Error: $errorMessage"
}
