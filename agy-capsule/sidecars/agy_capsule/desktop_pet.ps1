$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, System.Windows.Forms

# These streams are private pipes to server.mjs. Use explicit UTF-8 on PowerShell 5.1.
$utf8 = [Text.UTF8Encoding]::new($false)
$reader = [IO.StreamReader]::new([Console]::OpenStandardInput(), $utf8)
$writer = [IO.StreamWriter]::new([Console]::OpenStandardOutput(), $utf8)
$writer.AutoFlush = $true
function Send-PetAction($data) {
    try { $writer.WriteLine((ConvertTo-Json -InputObject $data -Compress)) } catch { if ($win.IsVisible) { $win.Close() } }
}

# Follow Windows' app theme. Colours are filled into the XAML below.
$light = $true
try { $light = [int](Get-ItemPropertyValue -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize' -Name AppsUseLightTheme) -ne 0 } catch { }
$theme = if ($light) {
    @{ SURFACE='#FFFFFF'; TEXT='#1F1F24'; SUB='#6E6E78'; LINE='#14000000'; HOVER='#10000000'; FIELD='#F3F3F5'; ACCENT='#1F1F24'; ACCENTFG='#FFFFFF'; SHADOW='0.18' }
} else {
    @{ SURFACE='#2C2C31'; TEXT='#F2F2F5'; SUB='#A3A3AD'; LINE='#26FFFFFF'; HOVER='#1CFFFFFF'; FIELD='#36363C'; ACCENT='#F2F2F5'; ACCENTFG='#1F1F24'; SHADOW='0.5' }
}
$xamlTemplate = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="agy-capsule Desktop Pet" WindowStyle="None" ResizeMode="NoResize"
        SizeToContent="WidthAndHeight" AllowsTransparency="True" Background="Transparent"
        Topmost="True" ShowInTaskbar="False" ShowActivated="False"
        FontFamily="Segoe UI Variable Text, Segoe UI, Microsoft YaHei UI" TextOptions.TextFormattingMode="Display">
  <Window.Resources>
    <DropShadowEffect x:Key="Lift" BlurRadius="22" ShadowDepth="3" Direction="270" Opacity="@@SHADOW@@" Color="#000000"/>
    <Style x:Key="IconButton" TargetType="Button">
      <Setter Property="Width" Value="40"/>
      <Setter Property="Height" Value="34"/>
      <Setter Property="FontFamily" Value="Segoe Fluent Icons, Segoe MDL2 Assets"/>
      <Setter Property="FontSize" Value="15"/>
      <Setter Property="Foreground" Value="@@TEXT@@"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Focusable" Value="True"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Border x:Name="Back" Background="Transparent" CornerRadius="17">
              <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="Back" Property="Background" Value="@@HOVER@@"/></Trigger>
              <Trigger Property="IsKeyboardFocused" Value="True"><Setter TargetName="Back" Property="Background" Value="@@HOVER@@"/></Trigger>
              <Trigger Property="IsEnabled" Value="False"><Setter Property="Opacity" Value="0.35"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style x:Key="SendButton" TargetType="Button">
      <Setter Property="Width" Value="32"/>
      <Setter Property="Height" Value="32"/>
      <Setter Property="FontFamily" Value="Segoe Fluent Icons, Segoe MDL2 Assets"/>
      <Setter Property="FontSize" Value="14"/>
      <Setter Property="Foreground" Value="@@ACCENTFG@@"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Border x:Name="Back" Background="@@ACCENT@@" CornerRadius="16">
              <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="Back" Property="Opacity" Value="0.85"/></Trigger>
              <Trigger Property="IsEnabled" Value="False"><Setter Property="Opacity" Value="0.3"/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
  </Window.Resources>
  <StackPanel Margin="18">
    <!-- Speech bubble: what the pet is following, and what it is doing. -->
    <Border Name="Bubble" Background="@@SURFACE@@" CornerRadius="22" Padding="18,10,22,11" MaxWidth="280"
            HorizontalAlignment="Left" BorderBrush="@@LINE@@" BorderThickness="1" Effect="{StaticResource Lift}" Margin="0,0,0,8">
      <StackPanel>
        <TextBlock Name="Title" Foreground="@@TEXT@@" FontSize="14" FontWeight="SemiBold" TextTrimming="CharacterEllipsis"/>
        <StackPanel Orientation="Horizontal" Margin="0,2,0,0">
          <Ellipse Name="StatusDot" Width="7" Height="7" Margin="0,1,7,0" VerticalAlignment="Center"/>
          <TextBlock Name="Status" Foreground="@@SUB@@" FontSize="13" TextTrimming="CharacterEllipsis"/>
        </StackPanel>
      </StackPanel>
    </Border>
    <!-- Near-invisible fill: in a layered window fully transparent pixels let the mouse through,
         which would hide the toolbar while the pointer crosses the gap below the pet. -->
    <StackPanel Background="#01000000" HorizontalAlignment="Left">
    <Border Name="Face" Width="80" Height="80" HorizontalAlignment="Left" Margin="64,0,0,0" Background="Transparent"
            Focusable="True" Cursor="Hand">
      <Grid>
        <Border Name="Placeholder" Background="@@FIELD@@" CornerRadius="24" Margin="12">
          <TextBlock Text="&#x25C6;" FontSize="39" Foreground="#8A6CF0" HorizontalAlignment="Center" VerticalAlignment="Center"/>
        </Border>
        <Image Name="Sprite" Stretch="Uniform" RenderOptions.BitmapScalingMode="NearestNeighbor"/>
      </Grid>
    </Border>
    <!-- Pill toolbar under the pet; it keeps its space so the window does not jump on hover. -->
    <Border Name="Toolbar" Background="@@SURFACE@@" CornerRadius="21" Padding="4" HorizontalAlignment="Left" Margin="28,6,0,0"
            BorderBrush="@@LINE@@" BorderThickness="1" Effect="{StaticResource Lift}" Opacity="0" IsHitTestVisible="False">
      <StackPanel Orientation="Horizontal">
        <Button Name="Compose" Style="{StaticResource IconButton}" Content="&#xE70F;"/>
        <Rectangle Width="1" Margin="2,9" Fill="@@LINE@@"/>
        <Button Name="Open" Style="{StaticResource IconButton}" Content="&#xE8A7;"/>
        <Button Name="Follow" Style="{StaticResource IconButton}" Content="&#xE895;"/>
        <Rectangle Width="1" Margin="2,9" Fill="@@LINE@@"/>
        <Button Name="Hide" Style="{StaticResource IconButton}" Content="&#xE921;"/>
      </StackPanel>
    </Border>
    </StackPanel>
    <!-- Composer card for a new chat. -->
    <Border Name="Composer" Width="330" Visibility="Collapsed" Margin="0,10,0,0" Background="@@SURFACE@@"
            BorderBrush="@@LINE@@" BorderThickness="1" CornerRadius="18" Padding="14,12,12,12" Effect="{StaticResource Lift}">
      <StackPanel>
        <TextBlock Name="Target" Foreground="@@SUB@@" FontSize="12" TextTrimming="CharacterEllipsis" Margin="2,0,0,6"/>
        <Grid>
          <TextBlock Name="PromptHint" Foreground="@@SUB@@" FontSize="14" Margin="4,3,0,0" IsHitTestVisible="False"/>
          <TextBox Name="Prompt" MinHeight="54" MaxHeight="140" MaxLength="4000" AcceptsReturn="True" TextWrapping="Wrap"
                   VerticalScrollBarVisibility="Auto" Background="Transparent" BorderThickness="0" Foreground="@@TEXT@@"
                   CaretBrush="@@TEXT@@" FontSize="14" Padding="0,2,0,0" AutomationProperties.Name="First message"/>
        </Grid>
        <Grid Margin="0,8,0,0">
          <TextBlock Name="Feedback" Foreground="@@SUB@@" FontSize="12" TextWrapping="Wrap" VerticalAlignment="Center" Margin="2,0,44,0"/>
          <Button Name="Send" Style="{StaticResource SendButton}" Content="&#xE74A;" HorizontalAlignment="Right"/>
        </Grid>
      </StackPanel>
    </Border>
  </StackPanel>
</Window>
'@
$xamlText = $xamlTemplate
foreach ($key in $theme.Keys) { $xamlText = $xamlText.Replace('@@' + $key + '@@', $theme[$key]) }
[xml]$xaml = $xamlText
$win = [System.Windows.Markup.XamlReader]::Load([System.Xml.XmlNodeReader]::new($xaml))
$face = $win.FindName('Face')
$sprite = $win.FindName('Sprite')
$placeholder = $win.FindName('Placeholder')
$bubble = $win.FindName('Bubble')
$title = $win.FindName('Title')
$status = $win.FindName('Status')
$statusDot = $win.FindName('StatusDot')
$toolbar = $win.FindName('Toolbar')
$composer = $win.FindName('Composer')
$target = $win.FindName('Target')
$prompt = $win.FindName('Prompt')
$promptHint = $win.FindName('PromptHint')
$compose = $win.FindName('Compose')
$send = $win.FindName('Send')
$open = $win.FindName('Open')
$follow = $win.FindName('Follow')
$hide = $win.FindName('Hide')
$feedback = $win.FindName('Feedback')

$strings = @{
    en = @{
        idle='Idle'; unknown='Checking…'; queued='Queued'; running='Thinking'; completed='Done'; failed='Something went wrong'; interrupted='Stopped'
        send='Send (Ctrl+Enter)'; compose='New chat'; open='Open chat'; follow='Follow selected chat'; hide='Hide'; target='Project · '; current='Current chat'; hint='Ask anything…'
        noProject='Open the agy-capsule sidebar in a project to set the target.'
        sending='Starting a chat…'; unconfirmed='Could not confirm the send. Check Antigravity before trying again.'
        projectChanged='The project changed. Check the target and send again.'
        invalidPrompt='Enter a first message.'
        openUnavailable='Could not open that chat. Check the Antigravity window and its debugging connection.'
    }
    'zh-CN' = @{
        idle='空闲'; unknown='正在确认…'; queued='排队中'; running='正在思考'; completed='已完成'; failed='出错了'; interrupted='已中断'
        send='发送（Ctrl+Enter）'; compose='新建对话'; open='打开对话'; follow='跟随当前对话'; hide='隐藏'; target='项目 · '; current='当前对话'; hint='想做点什么？'
        noProject='请在项目中打开 agy-capsule 侧栏，以确定发送目标。'
        sending='正在新建对话…'; unconfirmed='未能确认消息是否发出，请先到 Antigravity 检查。'
        projectChanged='项目已切换，请确认目标后再发送。'
        invalidPrompt='请先输入第一条消息。'
        openUnavailable='未能打开该对话，请检查 Antigravity 窗口及调试连接。'
    }
    'zh-TW' = @{
        idle='閒置'; unknown='正在確認…'; queued='排隊中'; running='正在思考'; completed='已完成'; failed='出錯了'; interrupted='已中斷'
        send='傳送（Ctrl+Enter）'; compose='新增對話'; open='開啟對話'; follow='跟隨目前對話'; hide='隱藏'; target='專案 · '; current='目前對話'; hint='想做點什麼？'
        noProject='請在專案中開啟 agy-capsule 側欄，以選定傳送目標。'
        sending='正在新增對話…'; unconfirmed='無法確認訊息是否送出，請先到 Antigravity 檢查。'
        projectChanged='專案已切換，請確認目標後再傳送。'
        invalidPrompt='請先輸入第一則訊息。'
        openUnavailable='無法開啟該對話，請檢查 Antigravity 視窗及偵錯連線。'
    }
}
$script:labels = $strings.en
$script:view = @{state='idle'; projectId=''; canOpen=$false; pinned=$false}
$script:busy = $false
$script:notice = ''
$script:parentClosed = $false
$script:dragStart = $null

$assets = Join-Path $PSScriptRoot 'pet-assets'
$frameCache = @{}
$script:frames = @()
$script:frameIndex = 0
$script:drawnState = ''
$frameTimer = [System.Windows.Threading.DispatcherTimer]::new()
$frameTimer.Interval = [TimeSpan]::FromMilliseconds(83)
function Read-Frame($file) {
    $image = [System.Windows.Media.Imaging.BitmapImage]::new()
    $image.BeginInit()
    $image.CacheOption = [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
    $image.UriSource = [Uri]::new($file)
    $image.EndInit()
    $image.Freeze()
    return $image
}
function Show-Sprite([string]$state) {
    if ($script:drawnState -eq $state) { return }
    $script:drawnState = $state
    $frameTimer.Stop()
    if (-not $frameCache.ContainsKey($state)) {
        $files = @(Get-ChildItem -LiteralPath $assets -Filter "$state-*.png" -File -ErrorAction SilentlyContinue |
            Where-Object Name -Match ('^' + $state + '-[0-9]{2}\.png$') | Sort-Object Name)
        if ($files.Count -eq 0) {
            $files = @(Get-Item -LiteralPath (Join-Path $assets "$state.png") -ErrorAction SilentlyContinue)
        }
        if ($files.Count -eq 0 -and $state -ne 'idle') {
            $files = @(Get-Item -LiteralPath (Join-Path $assets 'idle.png') -ErrorAction SilentlyContinue)
        }
        $frameCache[$state] = @(foreach ($file in $files) {
            try { Read-Frame $file.FullName } catch { }
        })
    }
    $script:frames = $frameCache[$state]
    $script:frameIndex = 0
    $sprite.Source = if ($script:frames.Count) { $script:frames[0] } else { $null }
    $placeholder.Visibility = if ($sprite.Source) { 'Collapsed' } else { 'Visible' }
    if ($script:frames.Count -gt 1 -and $state -notin 'idle', 'unknown' -and [System.Windows.SystemParameters]::ClientAreaAnimation) {
        $frameTimer.Start()
    }
}
$frameTimer.Add_Tick({
    if ($script:frameIndex -eq $script:frames.Count - 1 -and $script:drawnState -notin 'running', 'queued') {
        $frameTimer.Stop()
        return
    }
    $script:frameIndex = ($script:frameIndex + 1) % $script:frames.Count
    $sprite.Source = $script:frames[$script:frameIndex]
})

$brush = { param($hex) [System.Windows.Media.BrushConverter]::new().ConvertFromString($hex) }
function Update-Chrome {
    # The toolbar shows while the pointer is over the pet or the composer is open.
    $show = $win.IsMouseOver -or $composer.Visibility -eq 'Visible'
    $toolbar.Opacity = if ($show) { 1 } else { 0 }
    $toolbar.IsHitTestVisible = $show
    # The bubble stays while something is happening; when idle it only appears on hover.
    $bubble.Visibility = if ($script:view.state -notin 'idle', 'unknown' -or $show) { 'Visible' } else { 'Hidden' }
}
function Refresh-Pet {
    $status.Text = $script:labels[$script:view.state]
    $title.Text = if ($script:view.title) { $script:view.title } else { $script:labels.current }
    $face.ToolTip = $status.Text
    $statusDot.Fill = & $brush $(switch ($script:view.state) {
        'running' { '#3B82F6' }
        'queued' { '#F59E0B' }
        'completed' { '#22C55E' }
        'failed' { '#EF4444' }
        default { '#A0A0AA' }
    })
    $target.Text = if ($script:view.projectId) { $script:labels.target + $script:view.projectId } else { $script:labels.noProject }
    $promptHint.Text = $script:labels.hint
    $promptHint.Visibility = if ($prompt.Text.Length) { 'Collapsed' } else { 'Visible' }
    $compose.ToolTip = $script:labels.compose
    $send.ToolTip = $script:labels.send
    $open.ToolTip = $script:labels.open
    $follow.ToolTip = $script:labels.follow
    $hide.ToolTip = $script:labels.hide
    $send.IsEnabled = -not $script:busy -and [bool]$script:view.projectId
    $open.IsEnabled = -not $script:busy -and $script:view.canOpen
    $follow.Visibility = if ($script:view.pinned) { 'Visible' } else { 'Collapsed' }
    $feedback.Text = if ($script:notice) { $script:labels[$script:notice] } else { '' }
    Update-Chrome
    Show-Sprite $script:view.state
}
function Toggle-Composer {
    if ($composer.IsVisible) { $composer.Visibility = 'Collapsed'; return }
    $composer.Visibility = 'Visible'
    $win.UpdateLayout()
    $handle = [System.Windows.Interop.WindowInteropHelper]::new($win).Handle
    $work = [System.Windows.Forms.Screen]::FromHandle($handle).WorkingArea
    $topLeft = $win.PointFromScreen([System.Windows.Point]::new($work.Left, $work.Top))
    $bottomRight = $win.PointFromScreen([System.Windows.Point]::new($work.Right, $work.Bottom))
    $win.Left += [Math]::Max($topLeft.X, [Math]::Min(0, $bottomRight.X - $win.ActualWidth))
    $win.Top += [Math]::Max($topLeft.Y, [Math]::Min(0, $bottomRight.Y - $win.ActualHeight))
    $null = $prompt.Focus()
}
function Start-Chat {
    if (-not $send.IsEnabled) { return }
    if ([string]::IsNullOrWhiteSpace($prompt.Text)) {
        $script:notice = 'invalidPrompt'
        Refresh-Pet
        return
    }
    $script:busy = $true
    $prompt.IsReadOnly = $true
    $script:notice = 'sending'
    Refresh-Pet
    Send-PetAction @{action='send'; message=$prompt.Text; projectId=$script:view.projectId}
}
$face.Add_MouseLeftButtonDown({
    param($sender, $eventArgs)
    $script:dragStart = $eventArgs.GetPosition($face)
    $null = $face.CaptureMouse()
})
$face.Add_MouseMove({
    param($sender, $eventArgs)
    if ($null -eq $script:dragStart -or $eventArgs.LeftButton -ne 'Pressed') { return }
    $point = $eventArgs.GetPosition($face)
    if ([Math]::Abs($point.X - $script:dragStart.X) -lt [System.Windows.SystemParameters]::MinimumHorizontalDragDistance -and
        [Math]::Abs($point.Y - $script:dragStart.Y) -lt [System.Windows.SystemParameters]::MinimumVerticalDragDistance) { return }
    $script:dragStart = $null
    $face.ReleaseMouseCapture()
    try { $win.DragMove() } catch { }
})
$face.Add_MouseLeftButtonUp({
    if ($null -eq $script:dragStart) { return }
    $script:dragStart = $null
    $overFace = $face.IsMouseOver
    $face.ReleaseMouseCapture()
    if ($overFace) { Toggle-Composer; Update-Chrome }
})
$face.Add_LostMouseCapture({ $script:dragStart = $null })
$face.Add_KeyDown({ param($sender, $e) if ($e.Key -in 'Enter', 'Space') { Toggle-Composer; $e.Handled = $true } })
$win.Add_PreviewKeyDown({
    param($sender, $e)
    if ($composer.IsVisible -and $e.Key -eq 'Escape') { Toggle-Composer; Update-Chrome; $e.Handled = $true }
    if ($composer.IsVisible -and $e.Key -eq 'Enter' -and [System.Windows.Input.Keyboard]::Modifiers -eq 'Control') {
        Start-Chat
        $e.Handled = $true
    }
})
$send.Add_Click({ Start-Chat })
$compose.Add_Click({ Toggle-Composer; Update-Chrome })
$prompt.Add_TextChanged({ $promptHint.Visibility = if ($prompt.Text.Length) { 'Collapsed' } else { 'Visible' } })
$win.Add_MouseEnter({ Update-Chrome })
$win.Add_MouseLeave({ Update-Chrome })
$open.Add_Click({ Send-PetAction @{action='open'} })
$follow.Add_Click({ Send-PetAction @{action='follow'} })
$hide.Add_Click({ $win.Close() })

# StreamReader's asynchronous read keeps the window responsive while stdin is idle.
$script:nextLine = $reader.ReadLineAsync()
$pipeTimer = [System.Windows.Threading.DispatcherTimer]::new()
$pipeTimer.Interval = [TimeSpan]::FromMilliseconds(120)
$pipeTimer.Add_Tick({
    if (-not $script:nextLine.IsCompleted) { return }
    try { $line = $script:nextLine.GetAwaiter().GetResult() } catch { $line = $null }
    if ($null -eq $line) { $script:parentClosed = $true; $win.Close(); return }
    $script:nextLine = $reader.ReadLineAsync()
    $data = ConvertFrom-Json -InputObject $line
    if ($data.state) {
        $script:view = $data
        $script:labels = if ($data.language -and $strings.ContainsKey($data.language)) { $strings[$data.language] } else { $strings.en }
    } elseif ($data.result -in 'opened', 'openUnavailable') {
        $script:notice = if ($data.result -eq 'opened') { '' } else { $data.result }
        if ($data.result -eq 'opened') { $composer.Visibility = 'Collapsed' }
    } elseif ($data.result) {
        $script:busy = $false
        $prompt.IsReadOnly = $false
        $script:notice = if ($data.result -eq 'sent') { '' } else { $data.result }
        if ($data.result -eq 'sent') { $prompt.Clear(); $composer.Visibility = 'Collapsed' }
    }
    Refresh-Pet
})
$win.Add_Closed({
    $pipeTimer.Stop()
    $frameTimer.Stop()
    if (-not $script:parentClosed) { Send-PetAction @{action='hide'} }
    [System.Windows.Threading.Dispatcher]::CurrentDispatcher.BeginInvokeShutdown('Background')
})
$work = [System.Windows.SystemParameters]::WorkArea
$win.Left = [Math]::Max($work.Left, $work.Right - 380)
$win.Top = [Math]::Max($work.Top, $work.Bottom - 300)
Refresh-Pet
$pipeTimer.Start()
$win.Show()
[System.Windows.Threading.Dispatcher]::Run()
