# 1:1 crops of two distinct regions. No resampling or UI reconstruction.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$dir=Join-Path $env:OFICINA_UI_EVIDENCE 'command'
$src=Join-Path $env:OFICINA_UI_EVIDENCE 'generate-control/measured'
$report=Get-Content -Encoding utf8 -Raw (Join-Path $dir 'report.json') | ConvertFrom-Json
if($report.runs.Count -ne 6 -or ($report.runs|Where-Object {-not $_.passed})) {throw 'incomplete command runs'}
$regular=[Drawing.Font]::new('Segoe UI',10)
$bold=[Drawing.Font]::new('Segoe UI',11,[Drawing.FontStyle]::Bold)
$ink=[Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(22,39,58))
$sheet=[Drawing.Bitmap]::new(1110,704)
$graphics=[Drawing.Graphics]::FromImage($sheet)
$graphics.Clear([Drawing.Color]::FromArgb(246,248,251))
$graphics.DrawString('Oficina CAM    /    Faceamento XYZ    ·    Ø 6,5 mm, Tab para Número de cortes, antes de Calcular',$bold,$ink,13,8)
$graphics.DrawString('Recortes separados do editor e do botão na posição da referência. Windows e Edge, pt-BR, escala 1, sem redimensionar.',$regular,$ink,13,35)
function Compare-RegionPixels($Reference,$Candidate,$Area) {
    $count=0
    for($line=$Area.Y; $line -lt $Area.Bottom; $line++){
        for($column=$Area.X; $column -lt $Area.Right; $column++){
            if($Reference.GetPixel($column,$line).ToArgb() -ne $Candidate.GetPixel($column,$line).ToArgb()){$count++}
        }
    }
    $count
}
$diffs=@()
$top=70
foreach($mode in 'classic','landscape','portrait'){
    $meta=Get-Content -Encoding utf8 -Raw (Join-Path $src "$mode-before.json") | ConvertFrom-Json
    $refPath=Join-Path $src "$mode-before.png"
    if((Get-FileHash $refPath).Hash -ne $meta.png -or $meta.sha -ne $report.sha -or $meta.focus -ne 'flutes' -or $meta.dpr -ne 1 -or $meta.diameter.value -ne '6.5'){throw 'different reference'}
    $ref=[Drawing.Bitmap]::new($refPath)
    $layout=@{classic='Clássico';landscape='Tablet em paisagem';portrait='Tablet em retrato'}[$mode]
    $graphics.DrawString("$layout    ·    $($ref.Width) × $($ref.Height)    /    $($meta.sha.Substring(0,7))",$bold,$ink,13,$top)
    $row=switch ($mode) {
        'classic'{[Drawing.Rectangle]::new(1090,346,341,70)}
        'landscape'{[Drawing.Rectangle]::new(715,307,303,78)}
        'portrait'{[Drawing.Rectangle]::new(459,307,303,78)}
    }
    $x,$y,$w,$h=$meta.button.box
    $btn=[Drawing.Rectangle]::new([int][Math]::Round($x),[int][Math]::Round($y),[int][Math]::Ceiling($w),[int]$h)
    $col=0
    foreach($target in 'main','windows','auto'){
        $left=15+$col*365
        $name=@{main='main · Edge';windows='Rust · Windows (egui / wgpu)';auto='Rust · Edge (egui / Wasm / WebGPU)'}[$target]
        $graphics.DrawString($name,$regular,$ink,$left,($top+23))
        if($target -eq 'main'){$image=$ref}else{
            $candidate=Join-Path $dir "$target-$mode.png"
            if($target -eq 'auto'){
                $record=$report.runs|Where-Object {$_.mode -eq $mode -and $_.route -eq $target}
                if($record.traces[0].image -ne (Get-FileHash $candidate).Hash){throw 'changed capture'}
            }
            $image=[Drawing.Bitmap]::new($candidate)
            if($image.Size -ne $ref.Size){throw 'different size'}
        }
        foreach($area in $row,$btn){
            $crop=$image.Clone($area,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
            $offset=if($area -eq $row){48}else{136}
            $graphics.DrawImageUnscaled($crop,$left,($top+$offset))
            $crop.Dispose()
        }
        if($target -ne 'main'){
            $diffs+=[pscustomobject]@{mode=$mode;target=$target;source=$meta.png;capture=(Get-FileHash $candidate).Hash;editor=(Compare-RegionPixels $ref $image $row);button=(Compare-RegionPixels $ref $image $btn)}
            $image.Dispose()
        }
        $col++
    }
    $gl=[Drawing.Bitmap]::new((Join-Path $dir "absent-$mode.png"))
    $diffs+=[pscustomobject]@{mode=$mode;target='absent';source=$meta.png;capture=(Get-FileHash (Join-Path $dir "absent-$mode.png")).Hash;editor=(Compare-RegionPixels $ref $gl $row);button=(Compare-RegionPixels $ref $gl $btn)}
    $gl.Dispose()
    $ref.Dispose()
    $top+=200
}
$graphics.DrawString('Bancada parcial. Os campos e o botão funcionam. A composição da tela e a paridade visual permanecem abertas.',$regular,$ink,13,676)
$graphics.Dispose()
$path=Join-Path $dir 'Oficina-CAM-131-Calcular.png'
$sheet.Save($path,[Drawing.Imaging.ImageFormat]::Png)
$sheet.Dispose()
$ink.Dispose()
$regular.Dispose()
$bold.Dispose()
$diffs | Format-Table mode,target,editor,button
[IO.File]::WriteAllText((Join-Path $dir 'pixels.json'),($diffs|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
(Get-FileHash $path).Hash
if($diffs|Where-Object {$_.editor -or $_.button}){throw 'Visual parity blocked'}
