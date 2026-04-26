param(
  [string]$AvdName = "Medium_Phone_API_36.1"
)

$ErrorActionPreference = "Stop"

powershell -ExecutionPolicy Bypass -File ".\build\launch-android-phone.ps1" -AvdName $AvdName
