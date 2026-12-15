param(
  [string]$PreviewDir = ""
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$iconPath = Join-Path $repoRoot "src-tauri\icons\icon.png"
$outDir = Join-Path $repoRoot "src-tauri\nsis"

if (-not (Test-Path $iconPath)) {
  throw "Icon file not found: $iconPath"
}

if (-not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

if ($PreviewDir -and -not (Test-Path $PreviewDir)) {
  New-Item -ItemType Directory -Path $PreviewDir -Force | Out-Null
}

function New-RoundedRectPath {
  param([float]$X, [float]$Y, [float]$W, [float]$H, [float]$R)
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $R * 2
  $path.AddArc($X, $Y, $d, $d, 180, 90)
  $path.AddArc($X + $W - $d, $Y, $d, $d, 270, 90)
  $path.AddArc($X + $W - $d, $Y + $H - $d, $d, $d, 0, 90)
  $path.AddArc($X, $Y + $H - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Save-24BitBmp {
  param(
    [System.Drawing.Bitmap]$SourceBitmap,
    [string]$BmpPath,
    [string]$PreviewPngPath = ""
  )

  $bmp24 = New-Object System.Drawing.Bitmap($SourceBitmap.Width, $SourceBitmap.Height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g24 = [System.Drawing.Graphics]::FromImage($bmp24)
  $g24.Clear([System.Drawing.Color]::White)
  $g24.DrawImageUnscaled($SourceBitmap, 0, 0)
  $g24.Dispose()

  $bmp24.Save($BmpPath, [System.Drawing.Imaging.ImageFormat]::Bmp)
  $bmp24.Dispose()

  if ($PreviewPngPath) {
    $SourceBitmap.Save($PreviewPngPath, [System.Drawing.Imaging.ImageFormat]::Png)
  }
}

$iconImg = [System.Drawing.Image]::FromFile($iconPath)

try {
  # -------------------------------------------------------------------------
  # 1. Sidebar Image (164 x 314) - Welcome & Finish pages
  # -------------------------------------------------------------------------
  $sbW = 164
  $sbH = 314
  $sbBmp = New-Object System.Drawing.Bitmap($sbW, $sbH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($sbBmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  # Obsidian vertical gradient
  $bgRect = New-Object System.Drawing.Rectangle(0, 0, $sbW, $sbH)
  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $bgRect,
    [System.Drawing.Color]::FromArgb(255, 7, 11, 19),
    [System.Drawing.Color]::FromArgb(255, 8, 13, 24),
    [System.Drawing.Drawing2D.LinearGradientMode]::Vertical
  )
  $blend = New-Object System.Drawing.Drawing2D.ColorBlend
  $blend.Colors = @(
    [System.Drawing.Color]::FromArgb(255, 7, 11, 19),
    [System.Drawing.Color]::FromArgb(255, 15, 23, 42),
    [System.Drawing.Color]::FromArgb(255, 8, 13, 24)
  )
  $blend.Positions = @(0.0, 0.35, 1.0)
  $bgBrush.InterpolationColors = $blend
  $g.FillRectangle($bgBrush, $bgRect)
  $bgBrush.Dispose()

  # Subtle hardware grid (16px)
  $gridPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(12, 56, 189, 248), 1)
  for ($gx = 16; $gx -lt $sbW; $gx += 16) {
    $g.DrawLine($gridPen, $gx, 0, $gx, $sbH)
  }
  for ($gy = 16; $gy -lt $sbH; $gy += 16) {
    $g.DrawLine($gridPen, 0, $gy, $sbW, $gy)
  }
  $gridPen.Dispose()

  # Radial cyan glow behind upper hero
  $glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $glowPath.AddEllipse(12, 4, 140, 140)
  $glowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
  $glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(36, 56, 189, 248)
  $glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 56, 189, 248))
  $g.FillPath($glowBrush, $glowPath)
  $glowBrush.Dispose()
  $glowPath.Dispose()

  # Frosted dark-glass squircle tile for icon
  $tilePath = New-RoundedRectPath -X 48 -Y 36 -W 68 -H 68 -R 14
  $tileBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(232, 11, 18, 32))
  $g.FillPath($tileBrush, $tilePath)
  $tileBrush.Dispose()

  $tilePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(115, 56, 189, 248), 1.2)
  $g.DrawPath($tilePen, $tilePath)
  $tilePen.Dispose()
  $tilePath.Dispose()

  # App icon inside squircle
  $g.DrawImage($iconImg, 56, 44, 52, 52)

  # Typography: PC TRACKER + tagline
  $centerFmt = New-Object System.Drawing.StringFormat
  $centerFmt.Alignment = [System.Drawing.StringAlignment]::Center

  $titleFont = New-Object System.Drawing.Font("Segoe UI", 12.5, [System.Drawing.FontStyle]::Bold)
  $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $g.DrawString("PC TRACKER", $titleFont, $whiteBrush, [float]($sbW / 2.0), [float]118, $centerFmt)
  $titleFont.Dispose()
  $whiteBrush.Dispose()

  # Thin cyan accent bar
  $cyanBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 56, 189, 248))
  $g.FillRectangle($cyanBrush, 64, 144, 36, 2)
  $cyanBrush.Dispose()

  $subFont = New-Object System.Drawing.Font("Segoe UI", 8.5, [System.Drawing.FontStyle]::Regular)
  $slateBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 148, 163, 184))
  $g.DrawString("Hardware Lifecycle", $subFont, $slateBrush, [float]($sbW / 2.0), [float]154, $centerFmt)
  $g.DrawString("& System Care", $subFont, $slateBrush, [float]($sbW / 2.0), [float]170, $centerFmt)
  $subFont.Dispose()
  $slateBrush.Dispose()
  $centerFmt.Dispose()

  # Subtle divider above badges
  $divPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(28, 255, 255, 255), 1)
  $g.DrawLine($divPen, 22, 218, 142, 218)
  $divPen.Dispose()

  # Bottom minimal badges
  $badgeFont = New-Object System.Drawing.Font("Segoe UI", 8.0, [System.Drawing.FontStyle]::Regular)
  $badgeTextBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 203, 213, 225))
  $badges = @(
    @{ Label = "Local-First"; Color = [System.Drawing.Color]::FromArgb(255, 56, 189, 248); Y = 232 },
    @{ Label = "Zero Telemetry"; Color = [System.Drawing.Color]::FromArgb(255, 16, 185, 129); Y = 254 },
    @{ Label = "Windows Desktop"; Color = [System.Drawing.Color]::FromArgb(255, 100, 116, 139); Y = 276 }
  )
  foreach ($b in $badges) {
    $dotBrush = New-Object System.Drawing.SolidBrush($b.Color)
    $g.FillEllipse($dotBrush, 24, ($b.Y + 4), 6, 6)
    $dotBrush.Dispose()
    $g.DrawString($b.Label, $badgeFont, $badgeTextBrush, [float]36, [float]$b.Y)
  }
  $badgeFont.Dispose()
  $badgeTextBrush.Dispose()

  # Crisp 1px right accent border
  $edgePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(95, 56, 189, 248), 1)
  $g.DrawLine($edgePen, ($sbW - 1), 0, ($sbW - 1), $sbH)
  $edgePen.Dispose()

  $g.Dispose()

  $sbOut = Join-Path $outDir "installer-sidebar.bmp"
  $sbPrev = if ($PreviewDir) { Join-Path $PreviewDir "installer-sidebar.png" } else { "" }
  Save-24BitBmp -SourceBitmap $sbBmp -BmpPath $sbOut -PreviewPngPath $sbPrev
  $sbBmp.Dispose()

  # -------------------------------------------------------------------------
  # 2 & 3. Header Images (150 x 57) - Installer & Uninstaller inner pages
  # -------------------------------------------------------------------------
  function New-HeaderBitmap {
    param(
      [string]$SubLabel,
      [System.Drawing.Color]$AccentColor,
      [string]$BmpPath,
      [string]$PreviewPngPath
    )

    $hdW = 150
    $hdH = 57
    $hdBmp = New-Object System.Drawing.Bitmap($hdW, $hdH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $hg = [System.Drawing.Graphics]::FromImage($hdBmp)
    $hg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $hg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $hg.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    # Pure white base so left edge blends seamlessly with NSIS white header
    $hg.Clear([System.Drawing.Color]::White)

    # Angled dark obsidian ribbon on the right
    $pts = @(
      (New-Object System.Drawing.PointF(22, 0)),
      (New-Object System.Drawing.PointF($hdW, 0)),
      (New-Object System.Drawing.PointF($hdW, $hdH)),
      (New-Object System.Drawing.PointF(6, $hdH))
    )
    $ribbonPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $ribbonPath.AddPolygon($pts)

    $ribbonRect = New-Object System.Drawing.Rectangle(-1, -1, ($hdW + 2), ($hdH + 2))
    $ribbonBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
      $ribbonRect,
      [System.Drawing.Color]::FromArgb(255, 10, 16, 29),
      [System.Drawing.Color]::FromArgb(255, 17, 27, 46),
      [System.Drawing.Drawing2D.LinearGradientMode]::Horizontal
    )
    $ribbonBrush.WrapMode = [System.Drawing.Drawing2D.WrapMode]::TileFlipXY
    $hg.FillPath($ribbonBrush, $ribbonPath)
    $ribbonBrush.Dispose()
    $ribbonPath.Dispose()

    # 2px diagonal accent line
    $slashPen = New-Object System.Drawing.Pen($AccentColor, 2.0)
    $hg.DrawLine($slashPen, [float]22, [float]0, [float]6, [float]$hdH)
    $slashPen.Dispose()

    # App icon inside dark ribbon
    $hg.DrawImage($iconImg, 25, 15, 26, 26)

    # Brand & subtitle
    $hdTitleFont = New-Object System.Drawing.Font("Segoe UI", 8.5, [System.Drawing.FontStyle]::Bold)
    $hdWhiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $hg.DrawString("PC TRACKER", $hdTitleFont, $hdWhiteBrush, [float]56, [float]13)
    $hdTitleFont.Dispose()
    $hdWhiteBrush.Dispose()

    $hdSubFont = New-Object System.Drawing.Font("Segoe UI", 7.2, [System.Drawing.FontStyle]::Bold)
    $hdAccentBrush = New-Object System.Drawing.SolidBrush($AccentColor)
    $hg.DrawString($SubLabel, $hdSubFont, $hdAccentBrush, [float]57, [float]29)
    $hdSubFont.Dispose()
    $hdAccentBrush.Dispose()

    $hg.Dispose()

    Save-24BitBmp -SourceBitmap $hdBmp -BmpPath $BmpPath -PreviewPngPath $PreviewPngPath
    $hdBmp.Dispose()
  }

  $ihOut = Join-Path $outDir "installer-header.bmp"
  $ihPrev = if ($PreviewDir) { Join-Path $PreviewDir "installer-header.png" } else { "" }
  New-HeaderBitmap -SubLabel "SETUP" -AccentColor ([System.Drawing.Color]::FromArgb(255, 56, 189, 248)) -BmpPath $ihOut -PreviewPngPath $ihPrev

  $uhOut = Join-Path $outDir "uninstaller-header.bmp"
  $uhPrev = if ($PreviewDir) { Join-Path $PreviewDir "uninstaller-header.png" } else { "" }
  New-HeaderBitmap -SubLabel "UNINSTALL" -AccentColor ([System.Drawing.Color]::FromArgb(255, 244, 63, 94)) -BmpPath $uhOut -PreviewPngPath $uhPrev

  Write-Output "Generated 24-bit NSIS BMP assets in $outDir"
}
finally {
  $iconImg.Dispose()
}
