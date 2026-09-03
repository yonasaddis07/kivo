Add-Type -AssemblyName System.Drawing

$bmp = New-Object System.Drawing.Bitmap 256, 256
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)

# Draw Rounded Box with Gradient / Purple
$rect = New-Object System.Drawing.Rectangle 12, 12, 232, 232
$brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.Color]::FromArgb(255, 147, 51, 234), # #9333ea
    [System.Drawing.Color]::FromArgb(255, 107, 33, 168), # #6b21a8
    [System.Drawing.Drawing2D.LinearGradientMode]::ForwardDiagonal
)

$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$d = 56
$path.AddArc(12, 12, $d, $d, 180, 90)
$path.AddArc(244 - $d, 12, $d, $d, 270, 90)
$path.AddArc(244 - $d, 244 - $d, $d, $d, 0, 90)
$path.AddArc(12, 244 - $d, $d, $d, 90, 90)
$path.CloseFigure()
$g.FillPath($brush, $path)

# Subtle border
$borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(60, 255, 255, 255), 4)
$g.DrawPath($borderPen, $path)

# White checkmark
$pen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, 24)
$pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

$p1 = New-Object System.Drawing.Point 78, 132
$p2 = New-Object System.Drawing.Point 112, 166
$p3 = New-Object System.Drawing.Point 178, 92

$points = [System.Drawing.Point[]]@($p1, $p2, $p3)
$g.DrawLines($pen, $points)

$targetIco = Join-Path $PSScriptRoot "app-icon.ico"
$hIcon = $bmp.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($hIcon)
$fs = New-Object System.IO.FileStream($targetIco, [System.IO.FileMode]::Create)
$icon.Save($fs)
$fs.Close()
$icon.Dispose()
$pen.Dispose()
$borderPen.Dispose()
$brush.Dispose()
$g.Dispose()
$bmp.Dispose()

Write-Host "Icon created at: $targetIco" -ForegroundColor Green
