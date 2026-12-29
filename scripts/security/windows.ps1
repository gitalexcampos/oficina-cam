# Run only on a disposable Windows runner. Never launch either installer.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Directory,
    [Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+$')][string]$Version,
    [string]$Application
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

. (Join-Path $PSScriptRoot 'windows-tools.ps1')

$root = (Resolve-Path -LiteralPath $Directory).Path
$work = Join-Path $env:RUNNER_TEMP ('oficina-scan-' + [guid]::NewGuid().ToString('N'))
[void](New-Item -ItemType Directory -Path $work)
$name = "Oficina-CAM_$($Version)_windows-x64"
$hashes = @{}
foreach ($extension in 'exe','msi') {
    $source = Join-Path $root "$name.$extension"
    $hashes[$extension] = Get-SecurityDigest $source
    Copy-Item -LiteralPath $source -Destination $work
}
if ($Application) {
    $appHash = Get-SecurityDigest $Application
    Copy-Item -LiteralPath $Application -Destination (Join-Path $work 'oficina-cam.exe')
}
$defender = Join-Path $env:ProgramFiles 'Windows Defender\MpCmdRun.exe'
Invoke-CheckedProgram $defender @('-SignatureUpdate','-MMPC')
$health = Get-MpComputerStatus
if (!$health.AMServiceEnabled -or !$health.AntivirusEnabled -or !$health.AntivirusSignatureVersion -or
    !$health.AntivirusSignatureLastUpdated -or $health.AntivirusSignatureLastUpdated -lt (Get-Date).AddHours(-48)) {
    throw 'Defender unavailable or security intelligence older than 48 hours.'
}
Write-Host "Defender $($health.AMEngineVersion), signatures $($health.AntivirusSignatureVersion)"
$nsis = @(Expand-CheckedPackage (Join-Path $work "$name.exe") (Join-Path $work 'nsis'))
$msi = @(Expand-CheckedPackage (Join-Path $work "$name.msi") (Join-Path $work 'msi'))
if (!$Application) {
    $common = @($nsis | Where-Object { $msi -contains $_ } | Sort-Object -Unique)
    if ($common.Count -ne 1) { throw 'Could not identify the shared application in the reference packages.' }
    $appHash = $common[0]
}
if ($nsis -notcontains $appHash -or $msi -notcontains $appHash) { throw 'Embedded application differs from the build.' }
# On-demand custom scan ignores configured exclusions and scans archives in this mode.
# Never change Defender preferences or restore anything from quarantine.
Invoke-CheckedProgram $defender @('-Scan','-ScanType','3','-File',$work,'-DisableRemediation')
foreach ($extension in 'exe','msi') {
    $file = "$name.$extension"
    if ((Get-SecurityDigest (Join-Path $work $file)) -ne $hashes[$extension] -or
        (Get-SecurityDigest (Join-Path $root $file)) -ne $hashes[$extension]) { throw 'Package changed during scan.' }
}
if ($Application -and (Get-SecurityDigest (Join-Path $work 'oficina-cam.exe')) -ne $appHash) { throw 'Application changed.' }
foreach ($entry in $hashes.GetEnumerator()) {
    "$($entry.Key)=$($entry.Value)" | Out-File -FilePath $env:GITHUB_OUTPUT -Encoding utf8 -Append
    Write-Host "$($entry.Key) SHA256 $($entry.Value)"
}
Write-Host "Shared application SHA256 $appHash"
