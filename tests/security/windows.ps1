# Exercise failure handling with ephemeral, inert fixtures. No real scans or changes to local Defender.
$ErrorActionPreference = 'Stop'
$source = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot '../../scripts/security/windows.ps1')
$tokens = $null
$errors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseInput($source,[ref]$tokens,[ref]$errors)
if ($errors.Count) { throw $errors[0] }
. (Join-Path $PSScriptRoot '../../scripts/security/windows-tools.ps1')
function Assert-Refused([scriptblock]$Action) {
    try { & $Action } catch { return }
    throw 'Unexpected success'
}
$pwsh = (Get-Process -Id $PID).Path
foreach ($code in 1,2,3,5) {
    Assert-Refused { Invoke-CheckedProgram $pwsh @('-NoProfile','-NonInteractive','-Command',"exit $code") }
}
Assert-Refused { Get-SecurityDigest (Join-Path $PSScriptRoot 'does-not-exist') }
$expected = (Get-FileHash -LiteralPath $PSCommandPath -Algorithm SHA256).Hash.ToLowerInvariant()
if ((Get-SecurityDigest $PSCommandPath) -ne $expected) { throw 'Incorrect digest' }
# Inert data: verify the exact package marker, all surrounding bytes and read-only behavior.
$original = [Text.Encoding]::ASCII.GetBytes('before__TAURI_BUNDLE_TYPE_VAR_UNKafter')
$expectedHash = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($original))
foreach ($format in 'NSS','MSI') {
    $sample = [Text.Encoding]::ASCII.GetBytes("before__TAURI_BUNDLE_TYPE_VAR_${format}after")
    $copy = [Convert]::ToHexString($sample)
    if (!(Test-BundledApplication $sample $format $expectedHash)) { throw 'Missing Tauri marker' }
    if ($copy -ne [Convert]::ToHexString($sample)) { throw 'Input changed' }
    $other = if ($format -eq 'NSS') { 'MSI' } else { 'NSS' }
    if (Test-BundledApplication $sample $other $expectedHash) { throw 'Wrong package type accepted' }
    foreach ($index in 0,7,($sample.Length - 1)) {
        $changed = $sample.Clone()
        $changed[$index] = $changed[$index] -bxor 1
        if (Test-BundledApplication $changed $format $expectedHash) { throw 'Changed payload accepted' }
    }
}
# Actions propagates the last native exit code. End with the verified positive case.
Invoke-CheckedProgram $pwsh @('-NoProfile','-NonInteractive','-Command','exit 0')
Write-Output 'Scanner error codes, missing files and digest checks passed.'

# Exercise the installation gate without launching any package or touching Defender.
$healthy = @{
    AMServiceEnabled = $true
    AntivirusEnabled = $true
    RealTimeProtectionEnabled = $true
    BehaviorMonitorEnabled = $true
    OnAccessProtectionEnabled = $true
    AntivirusSignatureVersion = '1.2.3'
    AntivirusSignatureLastUpdated = Get-Date
}
Assert-DefenderProtection $healthy
foreach ($key in $healthy.Keys) {
    $missing = $healthy.Clone()
    $missing.Remove($key)
    Assert-Refused { Assert-DefenderProtection $missing }
}
$healthy.AntivirusSignatureLastUpdated = (Get-Date).AddHours(-49)
Assert-Refused { Assert-DefenderProtection $healthy }
Assert-DefenderRecord 1001 100
foreach ($id in 1006,1007,1008,1009,1116,1117,1118,1119,1121,1123,5001,5008,5010,5012) {
    Assert-Refused { Assert-DefenderRecord $id 101 }
}
foreach ($file in 'windows-install.ps1','windows-ready.ps1','windows-protection.ps1') {
    $src = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot "../../scripts/security/$file")
    [void][System.Management.Automation.Language.Parser]::ParseInput($src,[ref]$tokens,[ref]$errors)
    if ($errors.Count) { throw $errors[0] }
}
Write-Output 'Installation gate rejects missing monitoring, old definitions, detections and interruptions.'
