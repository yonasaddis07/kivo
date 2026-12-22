Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap 512, 512
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.Clear([System.Drawing.Color]::Transparent)
$g.ScaleTransform(8, 8)

# 2026 Rounded-Square Base (2,2 -> 62,62, rx=18)
$baseRect = New-Object System.Drawing.Rectangle 2, 2, 60, 60
$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $baseRect,
    [System.Drawing.ColorTranslator]::FromHtml('#141b2e'),
    [System.Drawing.ColorTranslator]::FromHtml('#060913'),
    45
)
$squircle = New-Object System.Drawing.Drawing2D.GraphicsPath
$squircle.AddArc(2, 2, 36, 36, 180, 90)
$squircle.AddArc(26, 2, 36, 36, 270, 90)
$squircle.AddArc(26, 26, 36, 36, 0, 90)
$squircle.AddArc(2, 26, 36, 36, 90, 90)
$squircle.CloseFigure()
$g.FillPath($bgBrush, $squircle)

# Subtle Violet Radial Glow clipped to squircle
$g.SetClip($squircle)
$glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$glowPath.AddEllipse(12, -20, 68, 68)
$glowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
$glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(135, 139, 92, 246)
$glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 67, 56, 202))
$g.FillPath($glowBrush, $glowPath)
$g.ResetClip()

# Luminous Hairline Bezel
$bezelPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(135, 196, 181, 253), 1.35)
$g.DrawPath($bezelPen, $squircle)

# Geometric "K" Monogram
# 1. Vertical Pill Stem (x=19, y=16, w=7.2, h=32, rx=3.6)
$stemPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$stemPath.AddArc(19, 16, 7.2, 7.2, 180, 180)
$stemPath.AddArc(19, 40.8, 7.2, 7.2, 0, 180)
$stemPath.CloseFigure()
$whiteBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.PointF(18, 16)),
    (New-Object System.Drawing.PointF(46, 48)),
    [System.Drawing.Color]::White,
    [System.Drawing.ColorTranslator]::FromHtml('#e0e7ff')
)
$g.FillPath($whiteBrush, $stemPath)

# 2. Upper Diagonal Violet Accent Arm (rounded capsule from (31.5, 31.8) to (44.4, 19.8))
$upperPen = New-Object System.Drawing.Pen(
    (New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.PointF(30, 16)),
        (New-Object System.Drawing.PointF(48, 34)),
        [System.Drawing.ColorTranslator]::FromHtml('#ddd6fe'),
        [System.Drawing.ColorTranslator]::FromHtml('#8b5cf6')
    )),
    7.2
)
$upperPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$upperPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$g.DrawLine($upperPen, 31.6, 31.8, 44.2, 19.6)

# 3. Lower Diagonal White Leg (rounded capsule from (31.6, 32.2) to (44.2, 44.4))
$lowerPen = New-Object System.Drawing.Pen($whiteBrush, 7.2)
$lowerPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$lowerPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$g.DrawLine($lowerPen, 31.6, 32.2, 44.2, 44.4)

$bmp.Save((Join-Path $PSScriptRoot 'public/road-icon-512.png'), [System.Drawing.Imaging.ImageFormat]::Png)
foreach ($size in @(192, 256)) {
    $small = New-Object System.Drawing.Bitmap $size, $size
    $sg = [System.Drawing.Graphics]::FromImage($small)
    $sg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $sg.DrawImage($bmp, 0, 0, $size, $size)
    if ($size -eq 192) {
        $small.Save((Join-Path $PSScriptRoot 'public/road-icon-192.png'), [System.Drawing.Imaging.ImageFormat]::Png)
    } else {
        $stream = New-Object System.IO.MemoryStream
        $small.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
        $bytes = $stream.ToArray()
        foreach ($iconName in @('road-icon.ico', 'app-icon.ico')) {
            $file = [System.IO.File]::Create((Join-Path $PSScriptRoot $iconName))
            $writer = New-Object System.IO.BinaryWriter $file
            $writer.Write([uint16]0); $writer.Write([uint16]1); $writer.Write([uint16]1)
            $writer.Write([byte]0); $writer.Write([byte]0); $writer.Write([byte]0); $writer.Write([byte]0)
            $writer.Write([uint16]1); $writer.Write([uint16]32)
            $writer.Write([uint32]$bytes.Length); $writer.Write([uint32]22)
            $writer.Write($bytes); $writer.Dispose()
        }
        $stream.Dispose()
    }
    $sg.Dispose(); $small.Dispose()
}

$lowerPen.Dispose(); $upperPen.Dispose(); $whiteBrush.Dispose(); $stemPath.Dispose()
$bezelPen.Dispose(); $glowBrush.Dispose(); $glowPath.Dispose()
$squircle.Dispose(); $bgBrush.Dispose(); $g.Dispose(); $bmp.Dispose()
Write-Output 'Kivo geometric K icons generated: 192px PNG, 512px PNG, and Windows ICO.'
