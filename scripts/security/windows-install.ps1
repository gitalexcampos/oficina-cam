# Run only on a fresh GitHub-hosted VM after the separate static package check.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateSet('exe','msi')][string]$Format,
    [Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+$')][string]$Version,
    [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$PackageHash,
    [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$ApplicationHash,
    [switch]$Reference
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if (!$IsWindows -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows' -or
    $env:GITHUB_ACTIONS -ne 'true' -or $env:GITHUB_REPOSITORY -ne 'gitalexcampos/oficina-cam') {
    throw 'Requires an isolated GitHub-hosted Windows runner.'
}
. (Join-Path $PSScriptRoot 'windows-tools.ps1')
$logName = 'Microsoft-Windows-Windows Defender/Operational'
$scanner = Join-Path $env:ProgramFiles 'Windows Defender\MpCmdRun.exe'
function Confirm-Protection {
    $state = Get-MpComputerStatus -ErrorAction Stop
    Write-Host ("Defender {0}, signatures {1}, real-time {2}, behavior {3}, on-access {4}" -f
        $state.AMEngineVersion, $state.AntivirusSignatureVersion, $state.RealTimeProtectionEnabled,
        $state.BehaviorMonitorEnabled, $state.OnAccessProtectionEnabled)
    Assert-DefenderProtection $state
    $settings = Get-MpPreference -ErrorAction Stop
    if ($settings.ExclusionPath -or $settings.ExclusionExtension -or $settings.ExclusionProcess -or
        $settings.DisableRealtimeMonitoring -or $settings.DisableBehaviorMonitoring -or $settings.DisableIOAVProtection -or
        $settings.DisableScriptScanning -or $settings.DisableArchiveScanning) {
        throw 'Defender still has exclusions or disabled checks.'
    }
    if (!(Get-WinEvent -ListLog $logName).IsEnabled) { throw 'Defender event log is disabled.' }
}

function Confirm-History([long]$StartRecord) {
    # Require continuous evidence from the checkpoint. An empty, cleared or rolled log is not a pass.
    $filter = "*[System[EventRecordID >= $StartRecord]]"
    $events = @(Get-WinEvent -LogName $logName -FilterXPath $filter -Oldest -ErrorAction Stop)
    if (!$events.Count -or $events[0].RecordId -ne $StartRecord) { throw 'Defender event history unavailable.' }
    foreach ($event in $events | Select-Object -Skip 1) {
        Assert-DefenderRecord $event.Id $event.RecordId
    }
    if (@(Get-MpThreatDetection -ErrorAction Stop).Count) { throw 'Defender reports a threat on this fresh runner.' }
    Confirm-Protection
}

# Do not pass Git credentials, runner commands, output paths or tokens to the installer or app.
function Start-Isolated([string]$Path, [string[]]$Arguments) {
    $info = [Diagnostics.ProcessStartInfo]::new($Path)
    $info.UseShellExecute = $false
    $info.WorkingDirectory = Split-Path -Parent $Path
    $info.Environment.Clear()
    foreach ($name in 'SystemRoot','windir','SystemDrive','COMSPEC','PATH','PATHEXT','PROCESSOR_ARCHITECTURE',
        'PROGRAMFILES','PROGRAMFILES(X86)','ProgramW6432','ProgramData','ALLUSERSPROFILE','PUBLIC','CommonProgramFiles',
        'USERPROFILE','USERNAME','USERDOMAIN','APPDATA','LOCALAPPDATA','TEMP','TMP','HOMEDRIVE','HOMEPATH','OS') {
        $value = [Environment]::GetEnvironmentVariable($name)
        if ($value) { $info.Environment[$name] = $value }
    }
    foreach ($arg in $Arguments) { $info.ArgumentList.Add($arg) }
    return [Diagnostics.Process]::Start($info)
}

$nsis = $Format -eq 'exe'
$kind = if ($nsis) { 'NSS' } else { 'MSI' }
$root = if ($nsis) { $env:LOCALAPPDATA } else { $env:ProgramFiles }
$folder = Join-Path $root 'Oficina CAM'
$exe = Join-Path $folder 'oficina-cam.exe'
if ((Test-Path -LiteralPath $folder) -or (Get-Process -Name 'oficina-cam' -ErrorAction SilentlyContinue)) {
    throw 'A fresh runner is required.'
}
$name = "Oficina-CAM_$($Version)_windows-x64.$Format"
$package = Join-Path $env:RUNNER_TEMP $name
Invoke-CheckedProgram $scanner @('-SignatureUpdate','-MMPC')
Confirm-Protection
$checkpoint = (Get-WinEvent -LogName $logName -MaxEvents 1 -ErrorAction Stop).RecordId
try {
    if ($Reference) {
        if ($Version -ne '0.100.2') { throw 'Unknown reference.' }
        $base = 'https://github.com/gitalexcampos/oficina-cam/releases/download/v0.100.2'
        Invoke-WebRequest -Uri "$base/$name" -OutFile $package
    } else {
        Copy-Item -LiteralPath (Join-Path 'packages' $name) -Destination $package
    }
    if ((Get-SecurityDigest $package) -ne $PackageHash) { throw 'Unexpected installer hash.' }
    Write-Host "Verified $Format $Version package SHA256 $PackageHash"
    Invoke-CheckedProgram $scanner @('-Scan','-ScanType','3','-File',$package,'-DisableRemediation')
    Confirm-History $checkpoint
    if ((Get-SecurityDigest $package) -ne $PackageHash) { throw 'Installer changed before execution.' }
    $setup = if ($nsis) {
        Start-Isolated $package @('/S')
    } else {
        Start-Isolated (Join-Path $env:SystemRoot 'System32\msiexec.exe') @('/i',$package,'/qn','/norestart')
    }
    if (!$setup.WaitForExit(240000)) { throw 'Installer timed out.' }
    if ($setup.ExitCode -ne 0) { throw "Installer failed with exit code $($setup.ExitCode)." }
    Confirm-History $checkpoint
    $digest = Assert-InstallPayload $exe $kind $ApplicationHash
    Write-Host "Installed application SHA256 $digest"
    Invoke-CheckedProgram $scanner @('-Scan','-ScanType','3','-File',$folder,'-DisableRemediation')
    Confirm-History $checkpoint
    if ((Get-SecurityDigest $exe) -ne $digest) { throw 'Application changed before first launch.' }
    $app = Start-Isolated $exe @()
    # Windows PowerShell supplies UI Automation from the system .NET Framework.
    $probe = Join-Path $PSScriptRoot 'windows-ready.ps1'
    $powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    Invoke-CheckedProgram $powershell @('-NoProfile','-NonInteractive','-STA','-File',$probe,'-ProcessId',"$($app.Id)")
    Start-Sleep -Seconds 5
    $app.Refresh()
    if ($app.HasExited -or !$app.Responding -or $app.Path -ne $exe) { throw 'First launch failed.' }
    if (!$app.CloseMainWindow() -or !$app.WaitForExit(30000) -or $app.ExitCode -ne 0) { throw 'Unclean application exit.' }
    Invoke-CheckedProgram $scanner @('-Scan','-ScanType','3','-File',$folder,'-DisableRemediation')
    if ((Get-SecurityDigest $exe) -ne $digest -or (Get-SecurityDigest $package) -ne $PackageHash) {
        throw 'Package or application changed during the installation test.'
    }
} finally {
    # Also check for quarantines if installation or startup failed before the on-demand scan.
    Start-Sleep -Seconds 5
    Confirm-History $checkpoint
}
Write-Host "PASS: $Format installation, startup UI, exit, installed bytes and Defender monitoring."
