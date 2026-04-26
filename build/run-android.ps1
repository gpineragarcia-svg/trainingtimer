param(
  [string]$ProjectPath = ".\source\training-timer-mobile"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $ProjectPath)) {
  throw "Project path not found: $ProjectPath"
}

Push-Location $ProjectPath
try {
  npx expo start --android
}
finally {
  Pop-Location
}
