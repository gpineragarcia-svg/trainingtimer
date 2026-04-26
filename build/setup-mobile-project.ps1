param(
  [string]$ProjectPath = ".\source\training-timer-mobile"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $ProjectPath)) {
  throw "Project path not found: $ProjectPath"
}

Push-Location $ProjectPath
try {
  npm install
}
finally {
  Pop-Location
}
