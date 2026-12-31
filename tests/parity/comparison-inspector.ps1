# Present full application screenshots in the same coordinate space, unscaled.
param([switch]$Guides,[switch]$Overlays)
$ErrorActionPreference='Stop'
$batch=if($Overlays){'overlays'}elseif($Guides){'guides'}else{'inspector'}
$caption=if($Overlays){'Planos'}elseif($Guides){'Grade'}else{'Fluxo'}
Add-Type -AssemblyName System.Drawing
$dir=Join-Path $env:OFICINA_UI_EVIDENCE $batch
$ledger=Get-Content -Raw -Encoding utf8 (Join-Path $dir 'comparison.json')|ConvertFrom-Json
if($ledger.rows.Count -ne 9){throw 'Missing comparisons'}
$font=[Drawing.Font]::new('Segoe UI',11)
$head=[Drawing.Font]::new('Segoe UI',13,[Drawing.FontStyle]::Bold)
$ink=[Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(17,35,54))
foreach($mode in 'classic','landscape','portrait'){
    $layout=@{classic='Clássico';landscape='Tablet em paisagem';portrait='Tablet em retrato'}[$mode]
    $hostId=@{classic='windows';landscape='auto';portrait='absent'}[$mode]
    $hostName=@{windows='Windows nativo · egui / wgpu fora da tela';auto='Wasm · egui / Edge WebGPU';absent='Wasm · egui / Edge WebGL2'}[$hostId]
    $src="artifacts/131/generate-control/measured/$mode-after.png"
    $dst="artifacts/131/$batch/$hostId-$mode-draft.png"
    foreach($p in $src,$dst){
        if((Get-FileHash $p).Hash -ne $ledger.files.$p){throw 'Invalid capture'}
    }
    $a=[Drawing.Bitmap]::new((Resolve-Path $src).Path)
    $b=[Drawing.Bitmap]::new((Resolve-Path $dst).Path)
    if($a.Size -ne $b.Size){throw 'Different size'}
    $w=$a.Width
    $h=$a.Height
    $sheet=[Drawing.Bitmap]::new([int](2*$w+48),[int]($h+126))
    $g=[Drawing.Graphics]::FromImage($sheet)
    $g.Clear([Drawing.Color]::FromArgb(246,248,251))
    $g.DrawString("Oficina CAM    /    $layout    ·    $w × $h    ·    DPR 1    ·    Faceamento XYZ Ø 6,5 mm após Calcular",$head,$ink,14,10)
    $g.DrawString('main · fe9df17 · Edge, pt-BR',$font,$ink,14,43)
    $g.DrawString("Bancada Rust parcial    /    $hostName",$font,$ink,($w+30),43)
    $g.DrawImageUnscaled($a,16,71)
    $g.DrawImageUnscaled($b,($w+32),71)
    $note=if($Overlays){'Planos, eixos e zero em Rust. Ângulos da referência. Áreas vazias ainda sem porte. Paridade em aberto.'}elseif($Guides){'Grade e bloco projetados em Rust. Ângulos da referência. Áreas vazias ainda sem porte. Paridade em aberto.'}else{'Edição, comando e desenho reais. Áreas vazias ainda não portadas. Câmera da referência, sem aceite de paridade.'}
    $g.DrawString($note,$font,$ink,14,($h+85))
    $g.Dispose()
    $out=Join-Path $dir "Oficina-CAM-131-$caption-$mode.png"
    $sheet.Save($out,[Drawing.Imaging.ImageFormat]::Png)
    $sheet.Dispose()
    $a.Dispose()
    $b.Dispose()
    (Get-FileHash $out).Hash
}
$font.Dispose()
$head.Dispose()
$ink.Dispose()
