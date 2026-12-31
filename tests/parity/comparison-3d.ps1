# Assemble labelled validation sheets. No interpolation, image replacement, or app chrome.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$base = Join-Path $env:OFICINA_UI_EVIDENCE 'gpu-layers'
$refs = Join-Path $env:OFICINA_UI_EVIDENCE 'scene-reference/reference'
$report = Get-Content -Raw (Join-Path $base 'report.json') | ConvertFrom-Json
if ($report.runs.Count -ne 5 -or ($report.runs | Where-Object {$_.errors.Count -or $_.images.Count -ne 9})) {
    throw 'Incomplete layer captures'
}
foreach ($mode in 'classic','landscape','portrait') {
    $meta = Get-Content -Raw (Join-Path $refs "$mode-preview.json") | ConvertFrom-Json
    if ($meta.sha -ne $report.sha) {throw 'different SHA'}
    $w,$h = $meta.model.size
    $sheet = [Drawing.Bitmap]::new([int](2*$w+54),[int](2*$h+199))
    $g = [Drawing.Graphics]::FromImage($sheet)
    $g.Clear([Drawing.Color]::FromArgb(246,248,251))
    $ink = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(23,39,59))
    $bg = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(36,39,42))
    $text = [Drawing.Font]::new('Segoe UI',11)
    $bold = [Drawing.Font]::new('Segoe UI',12,[Drawing.FontStyle]::Bold)
    $head = [Drawing.Font]::new('Segoe UI',16,[Drawing.FontStyle]::Bold)
    try {
        $layout = @{classic='Clássico'; landscape='Tablet em paisagem'; portrait='Tablet em retrato'}[$mode]
        $g.DrawString("Oficina CAM    /    Faceamento XYZ    ·    Ø 6,5 mm", $head,$ink,15,10)
        $g.DrawString("$layout    ·    $($meta.viewport -join ' × ')    ·    DPR 1    ·    Camadas de $w × $h px, sem redimensionamento",$text,$ink,17,46)
        $i = 0
        foreach ($hostKey in 'main','windows','auto','absent') {
            $x = 18 + ($i%2)*($w+18)
            $y = [int](104 + [math]::Floor($i/2)*($h+51))
            $label = @{main='main  ·  fe9df17  ·  Edge / WebGL2';windows='Rust nativo  ·  Windows / Vulkan';auto='Rust WASM  ·  Edge / WebGPU';absent='Rust WASM  ·  Edge / WebGL2'}[$hostKey]
            $g.DrawString($label,$bold,$ink,$x,($y-28))
            $g.FillRectangle($bg,$x,$y,$w,$h)
            foreach ($layer in 'model','paths') {
                $key = "$mode-preview-$layer"
                if ($hostKey -eq 'main') {
                    $file = Join-Path $refs "$key.png"
                    $digest = $meta.$layer.hash
                } else {
                    $file = Join-Path $base "$hostKey-$key.png"
                    $digest = (($report.runs | Where-Object route -eq $hostKey).images | Where-Object key -eq $key).sha256
                }
                if ((Get-FileHash -LiteralPath $file).Hash -ne $digest) {throw 'different image'}
                $img = [Drawing.Image]::FromFile($file)
                try {
                    if ($img.Width -ne $w -or $img.Height -ne $h) {throw 'different layer size'}
                    $g.DrawImageUnscaled($img,[int]$x,[int]$y)
                } finally { $img.Dispose() }
            }
            $i++
        }
        $g.DrawString('Modelo e trajetórias em fundo uniforme de inspeção. Câmera e segmentos da referência. Paridade visual em aberto.', $text,$ink,16,($sheet.Height-34))
        $file = Join-Path $base "Oficina-CAM-131-3D-$mode.png"
        if (Test-Path $file) { $file = Join-Path $base ("$mode-" + [guid]::NewGuid() + '.png') }
        $sheet.Save($file,[Drawing.Imaging.ImageFormat]::Png)
        (Get-FileHash -LiteralPath $file).Hash
    } finally {
        foreach ($item in $g,$sheet,$ink,$bg,$text,$bold,$head) { $item.Dispose() }
    }
}
