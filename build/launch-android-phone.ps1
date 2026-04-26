param(
  [string]$ProjectPath = ".\source\training-timer-mobile",
  [string]$AvdName = "Medium_Phone_API_36.1",
  [int]$BootTimeoutSeconds = 180,
  [int]$MetroPort = 8081
)

$ErrorActionPreference = "Stop"

function Get-NpxCommandPath {
  $npxCmd = Join-Path $env:ProgramFiles "nodejs\npx.cmd"
  if (Test-Path -LiteralPath $npxCmd) {
    return $npxCmd
  }
  $fallbackCommand = Get-Command npx.cmd -ErrorAction SilentlyContinue
  $fallback = $null
  if ($fallbackCommand) {
    $fallback = $fallbackCommand.Source
  }
  if ($fallback) {
    return $fallback
  }
  throw "npx.cmd not found. Install Node.js and ensure npx.cmd is available."
}

function Get-Java17Home {
  $candidates = @()
  if ($env:JAVA_HOME -and (Test-Path -LiteralPath $env:JAVA_HOME)) {
    $candidates += $env:JAVA_HOME
  }
  $candidates += (Get-ChildItem -Path "C:\Program Files\Microsoft\jdk-17*" -Directory -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName)
  $candidates += (Get-ChildItem -Path "C:\Program Files\Java\jdk-17*" -Directory -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName)
  $candidates += (Get-ChildItem -Path "C:\Program Files\Eclipse Adoptium\jdk-17*" -Directory -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName)

  foreach ($candidate in $candidates) {
    $javaExe = Join-Path $candidate "bin\java.exe"
    if (-not (Test-Path -LiteralPath $javaExe)) {
      continue
    }
    $versionOutput = & $javaExe --version
    if (($versionOutput | Out-String) -match '\b17\.') {
      return $candidate
    }
  }

  throw "Java 17 not found. Install a JDK 17 distribution and retry."
}

function Get-RunningEmulatorSerial {
  param([string]$AdbPath)
  $lines = & $AdbPath devices
  foreach ($line in $lines) {
    if ($line -match "^(emulator-\d+)\s+device$") {
      return $matches[1]
    }
  }
  return $null
}

function Wait-ForEmulatorBoot {
  param(
    [string]$AdbPath,
    [string]$Serial,
    [int]$TimeoutSeconds
  )
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  do {
    $boot = (& $AdbPath -s $Serial shell getprop sys.boot_completed 2>$null).Trim()
    if ($boot -eq "1") {
      return
    }
    Start-Sleep -Seconds 2
  } while ((Get-Date) -lt $deadline)

  throw "Emulator '$Serial' did not finish booting within timeout."
}

function Get-ListeningPidOnPort {
  param([int]$Port)
  $connection = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($connection) {
    return $connection.OwningProcess
  }
  return $null
}

if (-not (Test-Path -LiteralPath $ProjectPath)) {
  throw "Project path not found: $ProjectPath"
}

$npxCmd = Get-NpxCommandPath
$javaHome = Get-Java17Home
$env:JAVA_HOME = $javaHome
$env:Path = "$javaHome\bin;$env:Path"

$sdkRoot = Join-Path $env:LOCALAPPDATA "Android\Sdk"
$emulatorExe = Join-Path $sdkRoot "emulator\emulator.exe"
$adbExe = Join-Path $sdkRoot "platform-tools\adb.exe"

if (-not (Test-Path -LiteralPath $emulatorExe)) {
  throw "Android emulator executable not found: $emulatorExe"
}

if (-not (Test-Path -LiteralPath $adbExe)) {
  throw "adb executable not found: $adbExe"
}

$serial = Get-RunningEmulatorSerial -AdbPath $adbExe
if (-not $serial) {
  Start-Process -FilePath $emulatorExe -ArgumentList @("-avd", $AvdName)

  $deadline = (Get-Date).AddSeconds($BootTimeoutSeconds)
  do {
    Start-Sleep -Seconds 2
    $serial = Get-RunningEmulatorSerial -AdbPath $adbExe
    if ($serial) {
      $boot = (& $adbExe -s $serial shell getprop sys.boot_completed 2>$null).Trim()
      if ($boot -eq "1") {
        break
      }
    }
  } while ((Get-Date) -lt $deadline)

  if (-not $serial) {
    throw "No emulator became available within timeout."
  }
}
Wait-ForEmulatorBoot -AdbPath $adbExe -Serial $serial -TimeoutSeconds $BootTimeoutSeconds

$metroPid = Get-ListeningPidOnPort -Port $MetroPort
if ($metroPid) {
  Stop-Process -Id $metroPid -Force -ErrorAction SilentlyContinue
  Start-Sleep -Seconds 1
  $metroPid = Get-ListeningPidOnPort -Port $MetroPort
  if ($metroPid) {
    throw "Could not free Metro port $MetroPort (PID $metroPid)."
  }
}

if (-not $metroPid) {
  Start-Process -FilePath $npxCmd -WindowStyle Hidden -WorkingDirectory $ProjectPath -ArgumentList @(
    "expo",
    "start",
    "--dev-client",
    "--port",
    $MetroPort,
    "--localhost"
  ) | Out-Null

  $metroDeadline = (Get-Date).AddSeconds(90)
  do {
    Start-Sleep -Seconds 1
    $metroPid = Get-ListeningPidOnPort -Port $MetroPort
  } while ((-not $metroPid) -and ((Get-Date) -lt $metroDeadline))

  if (-not $metroPid) {
    throw "Metro did not start on port $MetroPort."
  }
}

Push-Location $ProjectPath
try {
  & $npxCmd expo run:android --no-bundler --device $AvdName
}
finally {
  Pop-Location
}
