function Invoke-CheckedProgram([string]$Program, [string[]]$Arguments) {
    & $Program @Arguments | Out-Host
    if ($LASTEXITCODE -ne 0) { throw "Security check failed ($LASTEXITCODE): $Program" }
}

function Get-SecurityDigest([string]$File) {
    $item = Get-Item -LiteralPath $File -Force
    if ($item.PSIsContainer -or $item.Length -eq 0 -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Expected a nonempty regular file.'
    }
    return (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant()
}

# Tauri CLI 2.13.0, crates/tauri-bundler/src/bundle.rs::patch_binary.
# Hash the original build representation without modifying the extracted file or bytes.
function Test-BundledApplication([byte[]]$Bytes, [ValidateSet('NSS','MSI')][string]$Kind, [string]$SourceHash) {
    $prefix = '__TAURI_BUNDLE_TYPE_VAR_'
    $token = $prefix + $Kind
    $unpacked = [Text.Encoding]::ASCII.GetBytes('UNK')
    $text = [Text.Encoding]::Latin1.GetString($Bytes)
    $pos = $text.IndexOf($token, [StringComparison]::Ordinal)
    $firstUnknown = $text.IndexOf($prefix + 'UNK', [StringComparison]::Ordinal)
    # A token may also occur as a literal. Only the exact original SHA-256 proves the match.
    for ($n = 0; $pos -ge 0 -and $n -lt 8; $n++) {
        if ($firstUnknown -ge 0 -and $firstUnknown -lt $pos) { return $false }
        $offset = $pos + $prefix.Length
        $after = $pos + $token.Length
        $hash = [Security.Cryptography.IncrementalHash]::CreateHash([Security.Cryptography.HashAlgorithmName]::SHA256)
        try {
            $hash.AppendData($Bytes, 0, $offset)
            $hash.AppendData($unpacked)
            $hash.AppendData($Bytes, $after, ($Bytes.Length - $after))
            if ([Convert]::ToHexString($hash.GetHashAndReset()) -eq $SourceHash) { return $true }
        } finally { $hash.Dispose() }
        $pos = $text.IndexOf($token, $after, [StringComparison]::Ordinal)
    }
    return $false
}

function Expand-CheckedPackage([string]$Package, [string]$Target, [string]$SourceHash) {
    $kind = if ($Package.EndsWith('.msi')) { 'MSI' } else { 'NSS' }
    $sevenZip = Join-Path $env:ProgramFiles '7-Zip\7z.exe'
    Invoke-CheckedProgram $sevenZip @('x', '-y', '-bso0', "-o$Target", '--', $Package)
    # Some versions of 7-Zip expose the embedded MSI cabinet as a stream.
    if ($Package.EndsWith('.msi')) {
        $index = 0
        foreach ($stream in @(Get-ChildItem -LiteralPath $Target -File -Recurse -Force)) {
            $bytes = Get-Content -LiteralPath $stream.FullName -AsByteStream -TotalCount 4
            if (($bytes -join ',') -eq '77,83,67,70') {
                $index++
                Invoke-CheckedProgram $sevenZip @('x', '-tcab', '-y', '-bso0', "-o$Target\cab$index", '--', $stream.FullName)
            }
        }
    }
    $files = @(Get-ChildItem -LiteralPath $Target -Force -Recurse)
    if ($files | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }) { throw 'Unexpected link in package.' }
    foreach ($file in $files) {
        if (!$file.PSIsContainer -and $file.Length -gt 1MB) {
            $header = Get-Content -LiteralPath $file.FullName -AsByteStream -TotalCount 2
            if (($header -join ',') -eq '77,90') {
                $digest = Get-SecurityDigest $file.FullName
                Write-Host "Embedded PE ($([IO.Path]::GetExtension($Package))) $($file.Length) bytes SHA256 $digest"
                if (Test-BundledApplication ([IO.File]::ReadAllBytes($file.FullName)) $kind $SourceHash) {
                    $SourceHash
                }
            }
        }
    }
}

# Pure checks are shared by the isolated install job and its inert regression tests.
function Assert-DefenderProtection($State) {
    if (!$State.AMServiceEnabled -or !$State.AntivirusEnabled -or !$State.RealTimeProtectionEnabled -or
        !$State.BehaviorMonitorEnabled -or !$State.OnAccessProtectionEnabled -or !$State.AntivirusSignatureVersion -or
        !$State.AntivirusSignatureLastUpdated -or $State.AntivirusSignatureLastUpdated -lt (Get-Date).AddHours(-48)) {
        throw 'Defender monitoring is unavailable, incomplete or out of date. Installation verification is inconclusive.'
    }
}

function Assert-DefenderRecord([int]$Id, [long]$Record) {
    if ($Id -in 1006,1007,1008,1009,1116,1117,1118,1119,1121,1123) {
        throw "Defender detection or action during installation check (event $Id, record $Record)."
    }
    if ($Id -in 5001,5008,5010,5012) {
        throw "Defender monitoring interrupted (event $Id, record $Record)."
    }
}

function Assert-InstallPayload([string]$Path, [string]$Kind, [string]$SourceHash) {
    $item = Get-Item -LiteralPath (Split-Path -Parent $Path) -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected installation directory link.' }
    $digest = Get-SecurityDigest $Path
    if (!(Test-BundledApplication ([IO.File]::ReadAllBytes($Path)) $Kind $SourceHash)) {
        throw 'The installed executable differs from the verified build.'
    }
    return $digest
}
