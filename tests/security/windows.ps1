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
# Actions propagates the last native exit code. End with the verified positive case.
Invoke-CheckedProgram $pwsh @('-NoProfile','-NonInteractive','-Command','exit 0')
Write-Output 'Scanner error codes, missing files and digest checks passed.'
