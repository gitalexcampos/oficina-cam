# Captures of the browser fixture, cropped from real frames. No manual assets or scaling.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
$base = Join-Path $env:OFICINA_UI_EVIDENCE 'comparison'
$web = Join-Path $env:OFICINA_UI_EVIDENCE 'web-editor'
$output = Join-Path $web 'Oficina-CAM-131-editor-WASM.png'
if (Test-Path -LiteralPath $output) { $output = Join-Path $web ('comparacao-' + [guid]::NewGuid() + '.png') }
$sheet = [Drawing.Bitmap]::new(754,491)
$g = [Drawing.Graphics]::FromImage($sheet)
$g.Clear([Drawing.Color]::FromArgb(248,249,251))
$ink = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(23,39,59))
$small = [Drawing.Font]::new('Segoe UI',10)
$bold = [Drawing.Font]::new('Segoe UI',11,[Drawing.FontStyle]::Bold)
$title = [Drawing.Font]::new('Segoe UI',14,[Drawing.FontStyle]::Bold)
try {
    $g.DrawString('Oficina CAM   /   Editor no navegador', $title,$ink,22,10)
    $g.DrawString('Diâmetro 4 → 6,5 mm    ·    Tab para Número de cortes    ·    Windows, escala 100%, pt-BR', $small,$ink,23,41)
    $g.DrawString('main   ·   fe9df17   ·   Edge', $bold,$ink,23,71)
    $g.DrawString('Rust / WASM   ·   egui e WebGPU', $bold,$ink,389,71)
    $y = 106
    foreach ($mode in 'classic','landscape','portrait') {
        $heading = @{ classic='Clássico    1440 × 900'; landscape='Tablet em paisagem    1024 × 768'; portrait='Tablet em retrato    768 × 1024' }[$mode]
        $g.DrawString($heading,$small,$ink,23,$y)
        $x = 25
        foreach ($kind in 'main','rust') {
            $source = if ($kind -eq 'main') { Join-Path $base "$mode-main.png" } else { Join-Path $web "auto-$mode.png" }
            $img = [Drawing.Image]::FromFile($source)
            try { $g.DrawImageUnscaled($img,$x,($y+23)) } finally { $img.Dispose() }
            $x += 366
        }
        $y += 115
    }
    $g.DrawString('Recortes 1∶1 no Edge. Toque emulado nos tablets. A cena 3D e a PWA instalada seguem pendentes.', $small,$ink,23,458)
    $sheet.Save($output,[Drawing.Imaging.ImageFormat]::Png)
} finally {
    foreach ($obj in $g,$ink,$small,$bold,$title,$sheet) { $obj.Dispose() }
}
