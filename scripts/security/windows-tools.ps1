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
