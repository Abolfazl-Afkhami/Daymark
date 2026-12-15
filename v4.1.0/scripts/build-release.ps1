<#
.SYNOPSIS
  Builds Daymark v4.1.0 Windows desktop artifacts (NSIS installer + standalone portable binary)
  and stages them into v4.1.0/releases/windows-<arch>/ with SHA-256 checksums.

.PARAMETER Arch
  Target architecture: x64 (default) or arm64.

.PARAMETER Offline
  Pass --offline to Cargo (useful in restricted SSL/offline environments with cached crates).
#>
param(
  [ValidateSet('x64', 'arm64')]
  [string]$Arch = 'x64',

  [switch]$Offline
)

$ErrorActionPreference = 'Stop'

$RootDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$PkgJson = Get-Content (Join-Path $RootDir 'package.json') -Raw | ConvertFrom-Json
$Version = $PkgJson.version
$TargetTriple = if ($Arch -eq 'arm64') { 'aarch64-pc-windows-msvc' } else { 'x86_64-pc-windows-msvc' }
$OutDir = Join-Path $RootDir "releases\windows-$Arch"

Write-Host "[Daymark v$Version] Building Windows ($Arch / $TargetTriple)..." -ForegroundColor Cyan

Push-Location $RootDir
try {
  # 1. Verify Rust target is installed
  $installedTargets = rustup target list --installed
  if (-not ($installedTargets -contains $TargetTriple)) {
    throw "Rust target '$TargetTriple' is not installed. Run: rustup target add $TargetTriple"
  }

  # 2. Ensure icons exist
  if (-not (Test-Path (Join-Path $RootDir 'src-tauri\icons\icon.ico'))) {
    pnpm icons:generate
    if ($LASTEXITCODE -ne 0) { throw "Icon generation failed." }
  }

  # 3. Build frontend + Tauri NSIS bundle (portable exe is also produced in target/<triple>/release)
  $tauriArgs = @('tauri', 'build', '--target', $TargetTriple, '--bundles', 'nsis', '--', '--locked')
  if ($Offline -or $env:CARGO_NET_OFFLINE -eq 'true') {
    $env:CARGO_NET_OFFLINE = 'true'
    $tauriArgs += '--offline'
  }

  pnpm @tauriArgs
  if ($LASTEXITCODE -ne 0) { throw "Tauri build failed for $TargetTriple (exit $LASTEXITCODE)." }

  # 4. Stage verified artifacts into releases/windows-<arch>/
  if (Test-Path $OutDir) { Remove-Item -Recurse -Force $OutDir }
  New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

  $TargetReleaseDir = Join-Path $RootDir "src-tauri\target\$TargetTriple\release"
  $PortableExe = Join-Path $TargetReleaseDir 'daymark.exe'
  $NsisDir = Join-Path $TargetReleaseDir 'bundle\nsis'

  $stagedFiles = @()

  if (Test-Path $PortableExe) {
    $destPortable = Join-Path $OutDir "Daymark_${Version}_windows-${Arch}_portable.exe"
    Copy-Item -Force $PortableExe $destPortable
    $stagedFiles += $destPortable
  }

  if (Test-Path $NsisDir) {
    Get-ChildItem -Path $NsisDir -Filter '*.exe' | ForEach-Object {
      $destSetup = Join-Path $OutDir "Daymark_${Version}_windows-${Arch}_setup.exe"
      Copy-Item -Force $_.FullName $destSetup
      $stagedFiles += $destSetup
    }
  }

  if ($stagedFiles.Count -eq 0) {
    throw "No release artifacts were found in $TargetReleaseDir"
  }

  # 5. Generate SHA256SUMS.txt
  $checksumLines = @()
  foreach ($file in $stagedFiles) {
    $hash = (Get-FileHash -Path $file -Algorithm SHA256).Hash.ToLowerInvariant()
    $name = Split-Path -Leaf $file
    $checksumLines += "$hash  $name"
  }
  $checksumLines | Set-Content -Encoding UTF8 (Join-Path $OutDir 'SHA256SUMS.txt')

  Write-Host "[Daymark v$Version] Staged Windows ($Arch) release artifacts in: $OutDir" -ForegroundColor Green
  Get-ChildItem $OutDir | Format-Table Name, Length -AutoSize
} finally {
  Pop-Location
}
