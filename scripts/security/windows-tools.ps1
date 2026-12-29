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

function Expand-CheckedPackage([string]$Package, [string]$Target) {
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
                $digest
            } else {
                Write-Host "Other extracted payload ($([IO.Path]::GetExtension($Package))) $($file.Length) bytes"
            }
        }
    }
}
