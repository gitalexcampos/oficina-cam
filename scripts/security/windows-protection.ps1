# Strengthen only disposable GitHub VMs. The default image disables real-time
# inspection and excludes whole drives. Never install under those defaults.
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if (!$IsWindows -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows' -or
    $env:GITHUB_ACTIONS -ne 'true' -or $env:GITHUB_REPOSITORY -ne 'gitalexcampos/oficina-cam') {
    throw 'Requires an isolated GitHub-hosted Windows runner.'
}
$protection = @{
    DisableRealtimeMonitoring = $false
    DisableBehaviorMonitoring = $false
    DisableScriptScanning = $false
    DisableIOAVProtection = $false
    DisableArchiveScanning = $false
}
Set-MpPreference @protection -ErrorAction Stop
$defaults = Get-MpPreference -ErrorAction Stop
if ($defaults.ExclusionPath) { Remove-MpPreference -ExclusionPath $defaults.ExclusionPath -ErrorAction Stop }
if ($defaults.ExclusionExtension) { Remove-MpPreference -ExclusionExtension $defaults.ExclusionExtension -ErrorAction Stop }
if ($defaults.ExclusionProcess) { Remove-MpPreference -ExclusionProcess $defaults.ExclusionProcess -ErrorAction Stop }
$until = (Get-Date).AddSeconds(90)
do {
    Start-Sleep -Seconds 3
    $state = Get-MpComputerStatus -ErrorAction Stop
    if ($state.RealTimeProtectionEnabled -and $state.OnAccessProtectionEnabled -and $state.BehaviorMonitorEnabled) {
        Write-Host 'Real-time, on-access and behavior monitoring active on the disposable runner.'
        return
    }
} while ((Get-Date) -lt $until)
throw 'Unable to enable real-time Defender monitoring on this disposable runner.'
