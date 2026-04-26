param(
  [ValidateSet("preview", "production")]
  [string]$Profile = "preview",
  [string]$ProjectPath = ".\source\training-timer-mobile"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $ProjectPath)) {
  throw "Project path not found: $ProjectPath"
}

Push-Location $ProjectPath
try {
  npx eas build --platform android --profile $Profile
}
finally {
  Pop-Location
}
