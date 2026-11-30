# Pets v2: 8 columns, 11 rows, transparent 192 x 208 cells.
$petRows = @(
    @(280,110,110,140,140,320), @(120,120,120,120,120,120,120,220),
    @(120,120,120,120,120,120,120,220), @(140,140,140,280), @(180,220,500,260,240),
    @(140,140,140,140,140,140,140,240), @(150,150,150,150,150,260),
    @(120,120,120,120,120,220), @(150,150,150,150,150,280)
)
$petFrames = @{}
$petAtlas = $null
$atlasPath = Join-Path $assets 'gemini-argon-v2.png'
if (Test-Path -LiteralPath $atlasPath) {
    try {
        $sheet = Read-Frame $atlasPath
        if ($sheet.PixelWidth -eq 1536 -and $sheet.PixelHeight -eq 2288) {
            for ($row = 0; $row -lt 11; $row++) {
                $count = if ($row -lt 9) { $petRows[$row].Count } else { 8 }
                for ($col = 0; $col -lt $count; $col++) {
                    $rect = [System.Windows.Int32Rect]::new($col * 192, $row * 208, 192, 208)
                    $crop = [System.Windows.Media.Imaging.CroppedBitmap]::new($sheet, $rect)
                    $crop.Freeze()
                    $petFrames[($row * 8 + $col)] = $crop
                }
            }
            $petAtlas = $sheet
        }
    } catch { $petAtlas = $null }
}

$petClock = [Diagnostics.Stopwatch]::StartNew()
$script:petRow = -1
$script:petNext = 0L
$script:petCol = 0
$script:petState = ''
$script:petDragging = $false
$script:petDragRow = 1
$script:petDragX = 0
$script:petGreeting = $true
$script:petCelebrating = $false
$atlasTimer = [System.Windows.Threading.DispatcherTimer]::new()
$atlasTimer.Interval = [TimeSpan]::FromMilliseconds(50)

function Update-AtlasPet {
    $state = $script:view.state
    $motion = [System.Windows.SystemParameters]::ClientAreaAnimation
    if ($state -ne $script:petState) {
        $script:petCelebrating = $state -eq 'completed' -and $motion
        $script:petState = $state
        $script:petRow = -1
    }
    $row = switch ($state) {
        'running' { 7 }
        'queued' { 6 }
        'interrupted' { 6 }
        'completed' { if ($script:petCelebrating) { 4 } else { 8 } }
        'failed' { 5 }
        default { 0 }
    }
    if ($row -ne 0 -or -not $motion) { $script:petGreeting = $false }
    if ($motion -and $script:petDragging) {
        $mouseX = [System.Windows.Forms.Cursor]::Position.X
        if ($mouseX -ne $script:petDragX) { $script:petDragRow = if ($mouseX -gt $script:petDragX) { 1 } else { 2 } }
        $script:petDragX = $mouseX
        $row = $script:petDragRow
    } elseif ($script:petGreeting) {
        $row = 3
    } elseif ($motion -and $row -eq 0 -and $face.IsLoaded) {
        $cursor = [System.Windows.Forms.Cursor]::Position
        $p = $face.PointFromScreen([System.Windows.Point]::new($cursor.X, $cursor.Y))
        $dx = $p.X - $face.ActualWidth / 2; $dy = $p.Y - $face.ActualHeight / 2
        $distance2 = $dx*$dx + $dy*$dy
        if ($distance2 -ge 18*18 -and $distance2 -lt 220*220) {
            # Clockwise from twelve o'clock, with a neutral zone at the center.
            $direction = ([int][Math]::Floor([Math]::Atan2($dx, -$dy) * 8 / [Math]::PI + 16.5)) % 16
            $sprite.Source = $petFrames[(72 + $direction)]
            $script:petRow = -1
            return
        }
    }
    $now = $petClock.ElapsedMilliseconds
    if ($row -ne $script:petRow) {
        $script:petRow = $row; $script:petCol = 0
        $script:petNext = $now + $petRows[$row][0]
    } elseif ($motion -and $now -ge $script:petNext) {
        $next = $script:petCol + 1
        if ($next -eq $petRows[$row].Count) {
            if ($row -eq 3) { $script:petGreeting = $false; return }
            if ($row -eq 4) { $script:petCelebrating = $false; return }
            # A drag is a directional glance. Hold the end pose until the
            # direction changes or the button is released, like review/failure.
            if ($row -in 1,2,5,8) { return }
            $next = 0
        }
        $script:petCol = $next
        $script:petNext += $petRows[$row][$next]
        if ($script:petNext -le $now) { $script:petNext = $now + $petRows[$row][$next] }
    }
    $sprite.Source = $petFrames[($row * 8 + $script:petCol)]
}
if ($petAtlas) {
    $face.Width = 144; $face.Height = 156
    [System.Windows.Media.RenderOptions]::SetBitmapScalingMode($sprite, 'HighQuality')
    $placeholder.Visibility = 'Collapsed'
    $atlasTimer.Add_Tick({ Update-AtlasPet })
    $atlasTimer.Start()
}
