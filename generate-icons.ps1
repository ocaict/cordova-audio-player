Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\oluegwuc\.gemini\antigravity\brain\ee954457-20e9-40b4-ab09-4b7fe4d040e6\ocatech_app_icon_1773883835823.png"
$projectRoot = "C:\Users\oluegwuc\Desktop\projects\cordova\audio-player"

$sizes = @(
    @{ size = 48;  name = "icon-48.png";  density = "mdpi" },
    @{ size = 72;  name = "icon-72.png";  density = "hdpi" },
    @{ size = 96;  name = "icon-96.png";  density = "xhdpi" },
    @{ size = 144; name = "icon-144.png"; density = "xxhdpi" },
    @{ size = 192; name = "icon-192.png"; density = "xxxhdpi" },
    @{ size = 512; name = "icon-512.png"; density = "store" },
    @{ size = 288; name = "splash-icon.png"; density = "splash" }
)

$iconOutDir    = Join-Path $projectRoot "res\icon\android"
$splashOutDir  = Join-Path $projectRoot "res\screen\android"

New-Item -ItemType Directory -Force -Path $iconOutDir | Out-Null
New-Item -ItemType Directory -Force -Path $splashOutDir | Out-Null

$srcImg = [System.Drawing.Image]::FromFile($srcPath)

foreach ($s in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($s.size, $s.size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.DrawImage($srcImg, 0, 0, $s.size, $s.size)
    $g.Dispose()

    if ($s.density -eq "splash") {
        $outPath = Join-Path $splashOutDir $s.name
    } else {
        $outPath = Join-Path $iconOutDir $s.name
    }

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "  OK $($s.density): $($s.size)x$($s.size) -> $($s.name)"
}

$srcImg.Dispose()
Write-Host "`nAll assets generated successfully!"
