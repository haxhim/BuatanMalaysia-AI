#requires -Version 5.1

function Write-StudioAccent([string]$Text, [ConsoleColor]$Color) {
    if (-not [Console]::IsOutputRedirected -and $null -eq $env:NO_COLOR -and $env:TERM -ne 'dumb') {
        Write-Host $Text -ForegroundColor $Color
    } else {
        Write-Host $Text
    }
}

function Show-StudioMascot([string]$Root) {
    foreach ($relative in @('studio/public/brand/mascot-cli.txt', 'local-dist/brand/mascot-cli.txt')) {
        $file = Join-Path $Root $relative
        $rows = @(Get-Content -LiteralPath $file -Encoding ASCII -ErrorAction SilentlyContinue)
        if (-not ($rows -match '#') -or ($rows -match '[^# ]')) { continue }
        foreach ($row in $rows) { Write-StudioAccent $row Yellow }
        return
    }
}

function Show-StudioHelp {
    Write-Host 'BuatanMalaysia AI by Hex'
    Write-StudioAccent '-----------------------' DarkCyan
    Write-Host 'Usage / Cara guna: .\install.cmd [install|start|stop|off|restart|status|logs|shortcut|launch|help]'
    Write-Host '  install   Install prerequisites if needed, build and open Studio (default).'
    Write-Host '  start     Start Studio and open its browser address.'
    Write-Host '  shortcut  Create a Buma AI desktop shortcut for this folder.'
    Write-Host '  launch    Start from the shortcut with Buma progress.'
    Write-Host '  stop/off  Stop Studio and retain its projects, settings and database.'
    Write-Host '  restart   Restart Studio with its existing data.'
    Write-Host '  status    Show the service state and its published address.'
    Write-Host '  logs      Show recent Studio logs.'
    Write-Host 'Set STUDIO_PORT in the .env beside compose.yaml to choose a port.'
}

function Get-StudioApplication([string]$Name) {
    $application = Get-Command $Name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($application) { return $application.Source }
}

function Get-DesktopRoots {
    if ($env:LOCALAPPDATA) { Join-Path $env:LOCALAPPDATA 'Programs\DockerDesktop' }
    foreach ($base in @($env:ProgramW6432, $env:ProgramFiles)) {
        if ($base) { Join-Path $base 'Docker\Docker' }
    }
    foreach ($hive in @('HKCU:', 'HKLM:')) {
        $key = "$hive\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\Docker Desktop"
        $registered = Get-ItemProperty -LiteralPath $key -Name InstallLocation -ErrorAction SilentlyContinue
        if ($registered -and $registered.InstallLocation) { $registered.InstallLocation }
    }
}

function Get-StudioDocker {
    $cli = Get-StudioApplication 'docker.exe'
    if ($cli) { return $cli }
    foreach ($base in Get-DesktopRoots) {
        $file = Join-Path $base 'resources\bin\docker.exe'
        if (Test-Path -LiteralPath $file -PathType Leaf) { return $file }
    }
}

function Get-StudioDesktop {
    foreach ($base in Get-DesktopRoots) {
        $file = Join-Path $base 'Docker Desktop.exe'
        if (Test-Path -LiteralPath $file -PathType Leaf) { return $file }
    }
}

# Only fixed tokens supplied below enter native arguments. Paths are passed separately as
# the executable or the working directory, including directories containing spaces.
function Invoke-StudioProbe([string]$File, [string[]]$Tokens, [int]$Seconds = 8) {
    $process = New-Object System.Diagnostics.Process
    $timer = [Diagnostics.Stopwatch]::StartNew()
    try {
        $process.StartInfo.FileName = $File
        $process.StartInfo.Arguments = $Tokens -join ' '
        $process.StartInfo.WorkingDirectory = (Get-Location).ProviderPath
        $process.StartInfo.UseShellExecute = $false
        $process.StartInfo.CreateNoWindow = $true
        $process.StartInfo.RedirectStandardOutput = $true
        $process.StartInfo.RedirectStandardError = $true
        [void]$process.Start()
        $output = $process.StandardOutput.ReadToEndAsync()
        $errors = $process.StandardError.ReadToEndAsync()
        if (-not $process.WaitForExit($Seconds * 1000)) {
            try { $process.Kill() } catch {}
            return [pscustomobject]@{ Code = 124; Text = '' }
        }
        # A detached child may still hold inherited output handles after the CLI exits.
        $remaining = [Math]::Max(0, $Seconds * 1000 - [int]$timer.ElapsedMilliseconds)
        if (-not [Threading.Tasks.Task]::WaitAll([Threading.Tasks.Task[]]@($output, $errors), $remaining)) {
            return [pscustomobject]@{ Code = 124; Text = '' }
        }
        # Native tools such as wsl.exe can write UTF-16 to redirected stdout.
        $text = $output.GetAwaiter().GetResult().Replace([string][char]0, '').Trim()
        [void]$errors.GetAwaiter().GetResult()
        return [pscustomobject]@{ Code = $process.ExitCode; Text = $text }
    } finally {
        $process.Dispose()
    }
}

function Invoke-StudioNative([string]$File, [string[]]$Tokens, [int]$Seconds, [switch]$Elevated) {
    $process = New-Object System.Diagnostics.Process
    try {
        $process.StartInfo.FileName = $File
        $process.StartInfo.Arguments = $Tokens -join ' '
        $process.StartInfo.WorkingDirectory = (Get-Location).ProviderPath
        $process.StartInfo.UseShellExecute = [bool]$Elevated
        if ($Elevated) { $process.StartInfo.Verb = 'runas' }
        [void]$process.Start()
        if (-not $process.WaitForExit($Seconds * 1000)) {
            try { $process.Kill() } catch {}
            throw 'The command timed out. Check any open installer window, then rerun .\install.cmd.'
        }
        return $process.ExitCode
    } finally {
        $process.Dispose()
    }
}

function Stop-StudioWithError([string]$Message, [int]$Code = 1) {
    $failure = [System.InvalidOperationException]::new($Message)
    $failure.Data['StudioExitCode'] = $Code
    throw $failure
}

function Test-StudioReboot([int]$Code) {
    # Win32/Microsoft Installer and WinGet's corresponding reboot-required results.
    $hex = $Code.ToString('X8')
    return $Code -in @(1641, 3010) -or $hex -in @('8A150109', '8A15010A', '8A15010B')
}

function Get-StudioWsl {
    if ($env:SystemRoot -and [Environment]::Is64BitOperatingSystem -and -not [Environment]::Is64BitProcess) {
        $native = Join-Path $env:SystemRoot 'Sysnative\wsl.exe'
        if (Test-Path -LiteralPath $native -PathType Leaf) { return $native }
    }
    return Get-StudioApplication 'wsl.exe'
}

function Get-StudioWslVersion([string]$Wsl) {
    $result = Invoke-StudioProbe $Wsl @('--version')
    if ($result.Code -eq 0 -and $result.Text -match '(?m)^[^\r\n]*?(\d+\.\d+\.\d+(?:\.\d+)?)') {
        return [version]$Matches[1]
    }
}

function Initialize-StudioWsl {
    $wsl = Get-StudioWsl
    if (-not $wsl) {
        throw 'Enable Windows Subsystem for Linux on a supported Windows client, restart if Windows requests it, then rerun .\install.cmd. https://learn.microsoft.com/windows/wsl/install'
    }
    $installed = Get-StudioWslVersion $wsl
    if ($installed -and $installed -ge [version]'2.1.5') { return }
    $tokens = if ($installed) { @('--update') } else { @('--install', '--no-distribution') }
    Write-Host ('Preparing WSL 2 for Linux containers. Windows may request administrator approval for wsl ' + ($tokens -join ' ') + '.')
    $code = Invoke-StudioNative $wsl $tokens 900 -Elevated
    if (Test-StudioReboot $code) {
        Stop-StudioWithError 'Windows requires a restart. Save your work, restart Windows, then rerun .\install.cmd.' 3010
    }
    if ($code -ne 0) {
        Stop-StudioWithError ('WSL setup exited with code ' + $code + '. Run wsl ' + ($tokens -join ' ') + ' in an administrator terminal, follow Windows prompts and rerun .\install.cmd. https://learn.microsoft.com/windows/wsl/install') $code
    }
    $updated = Get-StudioWslVersion $wsl
    if (-not $updated -or $updated -lt [version]'2.1.5') {
        throw 'WSL 2.1.5 or newer is required for the default Docker Desktop backend. Complete any requested Windows restart, run wsl --update and rerun .\install.cmd.'
    }
}

function Get-StudioWindowsType {
    $os = Get-ItemProperty -LiteralPath 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' -ErrorAction SilentlyContinue
    if ($os) { return $os.InstallationType }
}

function Install-StudioDesktop {
    $windowsType = Get-StudioWindowsType
    if ($windowsType -and $windowsType -ne 'Client') {
        throw 'Docker Desktop requires a supported Windows client. Use the Linux installer on a Linux host, or use an existing supported Linux container engine. https://docs.docker.com/desktop/setup/install/windows-install/'
    }
    $winget = Get-StudioApplication 'winget.exe'
    if (-not $winget) {
        throw 'Install Microsoft App Installer (WinGet) and rerun .\install.cmd, or install Docker Desktop from Docker and rerun it. https://learn.microsoft.com/windows/package-manager/winget/ | https://docs.docker.com/desktop/setup/install/windows-install/'
    }
    Initialize-StudioWsl
    Write-Host 'Installing Docker Desktop with WinGet. Complete the Windows installer and review Docker Desktop terms when prompted.'
    # The WinGet manifest adds automatic licence acceptance in its Custom switches.
    # Override those switches with Docker's interactive install command.
    $code = Invoke-StudioNative $winget @('install','--id','Docker.DockerDesktop','--exact','--source','winget','--interactive','--override','install') 1800
    if (Test-StudioReboot $code) {
        Stop-StudioWithError 'Docker Desktop setup requires a Windows restart. Restart Windows, then rerun .\install.cmd.' 3010
    }
    if ($code -ne 0) {
        Stop-StudioWithError ('WinGet exited with code ' + $code + '. Review its message or finish setup in Docker Desktop, then rerun .\install.cmd. https://docs.docker.com/desktop/setup/install/windows-install/') $code
    }
}

function Get-StudioEngine([string]$Docker) {
    if (-not $Docker) { return '' }
    $result = Invoke-StudioProbe $Docker @('info','--format','{{.OSType}}') 5
    if ($result.Code -eq 0) { return $result.Text.Trim().ToLowerInvariant() }
    return ''
}

function Assert-StudioLocal([string]$Docker) {
    # The published loopback address belongs to the chosen Docker host.
    $endpoint = $env:DOCKER_HOST
    if (-not $endpoint -or $env:DOCKER_CONTEXT) {
        $context = Invoke-StudioProbe $Docker @('context','inspect','--format','{{.Endpoints.docker.Host}}')
        if ($context.Code -ne 0 -or -not $context.Text) {
            throw 'Docker could not resolve its active context. Run docker context ls, select your local engine, then retry.'
        }
        $endpoint = $context.Text
    }
    if ($endpoint -notmatch '(?i)^(npipe:/+(?:\.|localhost|127\.0\.0\.1)/pipe/|unix:/|tcp://(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?/?$)') {
        throw 'The active Docker context targets another host. Select your local Docker Desktop context with docker context use, then rerun this command.'
    }
}

function Start-StudioEngine([string]$Action) {
    $docker = Get-StudioDocker
    if ($docker) { Assert-StudioLocal $docker }
    $engine = Get-StudioEngine $docker
    if ($engine -eq 'windows') {
        throw 'Switch Docker Desktop to Linux containers from its tray menu, then rerun this command.'
    }
    if ($engine -eq 'linux') { return $docker }
    if ($Action -notin @('install','start','restart')) {
        throw 'The local Docker engine is unavailable. Start Docker Desktop to inspect or control Studio.'
    }
    $desktop = Get-StudioDesktop
    $hasDesktopCommand = $docker -and (Invoke-StudioProbe $docker @('desktop','version')).Code -eq 0
    if (-not $desktop -and -not $hasDesktopCommand) {
        if ($Action -ne 'install') { throw 'Docker Desktop is unavailable. Run .\install.cmd to install the prerequisites.' }
        Install-StudioDesktop
        $docker = Get-StudioDocker
        $desktop = Get-StudioDesktop
        if ($docker) { Assert-StudioLocal $docker }
        $hasDesktopCommand = $docker -and (Invoke-StudioProbe $docker @('desktop','version')).Code -eq 0
    }
    Write-Host 'Starting Docker Desktop. Complete its first-run terms and any Windows prompts.'
    if ($desktop) {
        Start-Process -FilePath $desktop -ErrorAction Stop
    } elseif ($hasDesktopCommand) {
        $started = Invoke-StudioProbe $docker @('desktop','start','--detach') 10
        if ($started.Code -ne 0) { throw 'Open Docker Desktop from the Windows Start menu, complete setup and rerun .\install.cmd.' }
    } else {
        throw 'Open Docker Desktop from the Windows Start menu, complete setup, then open a new terminal and rerun .\install.cmd.'
    }
    $deadline = [DateTime]::UtcNow.AddSeconds(120)
    do {
        if (-not $docker) { $docker = Get-StudioDocker }
        $engine = Get-StudioEngine $docker
        if ($engine -eq 'linux') { Assert-StudioLocal $docker; return $docker }
        if ($engine -eq 'windows') { throw 'Switch Docker Desktop to Linux containers from its tray menu and rerun .\install.cmd.' }
        Start-Sleep -Seconds 2
    } while ([DateTime]::UtcNow -lt $deadline)
    throw 'Docker has not started its Linux engine. Open Docker Desktop, review its terms, check firmware virtualization and wsl --version (2.1.5+). Run wsl --update when needed, complete any requested restart, then rerun .\install.cmd. https://docs.docker.com/desktop/setup/install/windows-install/'
}

function Get-StudioUrl([string]$Docker, [string[]]$Compose) {
    $mapping = Invoke-StudioProbe $Docker ($Compose + @('port','studio','4173'))
    if ($mapping.Code -ne 0) { throw 'Studio has no published port. Check .\install.cmd status and .\install.cmd logs.' }
    foreach ($line in ($mapping.Text -split '\r?\n')) {
        if ($line.Trim() -match '^(127\.0\.0\.1|localhost|0\.0\.0\.0|\[::\]|\[::1\]):(\d{1,5})$') {
            $port = [int]$Matches[2]
            if ($port -ge 1 -and $port -le 65535) {
                $address = if ($Matches[1] -eq '[::1]' -or $Matches[1] -eq '[::]') { '[::1]' } else { '127.0.0.1' }
                return 'http://' + $address + ':' + $port + '/'
            }
        }
    }
    throw 'Docker did not report a local browser binding for Studio. Inspect docker compose port studio 4173.'
}

function Open-StudioBrowser([string]$Url, [bool]$Launch = $false) {
    if ([Environment]::UserInteractive -and [Diagnostics.Process]::GetCurrentProcess().SessionId -gt 0 -and -not $env:CI -and
        $env:BMAI_NO_BROWSER -ne '1' -and ($Launch -or (-not [Console]::IsInputRedirected -and -not [Console]::IsOutputRedirected))) {
        try { Start-Process -FilePath $Url -ErrorAction Stop } catch { Write-Host 'Open the address above in your browser.' }
    }
}

function Write-BumaProgress([string]$Directory, [string]$Step, [string]$Url = '') {
    if (-not $Directory) { return }
    try {
        $next = Join-Path $Directory 'next.css'
        $target = Join-Path $Directory 'status.css'
        [IO.File]::WriteAllText($next, (':root{--stage:' + $Step + ';--studio:"' + $Url + '"}'), [Text.Encoding]::ASCII)
        if ([IO.File]::Exists($target)) { [IO.File]::Replace($next, $target, ($target + '.bak')) }
        else { [IO.File]::Move($next, $target) }
    } catch { Write-Warning 'Use the terminal to check progress.' }
}

function Get-BumaAssets([string]$Root) {
    $assets = Join-Path $Root 'studio/scripts'
    if (-not [IO.File]::Exists((Join-Path $assets 'buma-setup.html'))) { $assets = Join-Path $Root 'scripts' }
    return $assets
}

function New-BumaShortcut([string]$Root, [string]$Desktop = [Environment]::GetFolderPath('DesktopDirectory')) {
    if (-not [IO.Directory]::Exists($Desktop)) { throw 'Desktop folder unavailable.' }
    $file = Join-Path $Desktop 'Buma AI.lnk'
    if (Test-Path -LiteralPath $file) { Write-Host ('Already exists, kept unchanged: ' + $file); return }
    $cmd = Join-Path $Root 'install.cmd'
    $icon = Join-Path (Get-BumaAssets $Root) 'buma.ico'
    if (-not [IO.File]::Exists($cmd) -or -not [IO.File]::Exists($icon)) { throw 'Missing Studio launcher files.' }
    # Windows resolves the target path separately from the fixed action.
    $shell = New-Object -ComObject WScript.Shell
    $temporaryLink = Join-Path $Desktop ('Buma-' + [Guid]::NewGuid().ToString('N') + '.lnk')
    $link = $shell.CreateShortcut($temporaryLink)
    $link.TargetPath = $cmd
    $link.Arguments = 'launch'
    $link.WorkingDirectory = $Root
    $link.IconLocation = $icon + ',0'
    $link.WindowStyle = 7
    $link.Description = 'Open Buma AI Studio'
    $link.Save()
    [IO.File]::Move($temporaryLink, $file)
    Write-Host ('Pintasan / Shortcut: ' + $file)
}

function Start-BumaProgress([string]$Root, [bool]$Launch = $false) {
    if (-not [Environment]::UserInteractive -or [Diagnostics.Process]::GetCurrentProcess().SessionId -eq 0 -or
        $env:CI -or $env:SSH_CONNECTION -or $env:BMAI_NO_BROWSER -eq '1' -or
        (-not $Launch -and ([Console]::IsInputRedirected -or [Console]::IsOutputRedirected))) { return }
    try {
        $assets = Get-BumaAssets $Root
        $page = Join-Path $assets 'buma-setup.html'
        $png = Join-Path $assets 'buma.png'
        if (-not [IO.File]::Exists($page) -or -not [IO.File]::Exists($png)) { return }
        $dir = Join-Path ([IO.Path]::GetTempPath()) ('buma-setup-' + [Guid]::NewGuid().ToString('N'))
        [void][IO.Directory]::CreateDirectory($dir)
        $name = if ($Launch) { 'launch.html' } else { 'index.html' }
        $index = Join-Path $dir $name
        [IO.File]::Copy($page, $index)
        [IO.File]::Copy($png, (Join-Path $dir 'buma.png'))
        Write-BumaProgress $dir 'docker'
        Start-Process -FilePath $index -ErrorAction Stop
        return $dir
    } catch { Write-Warning 'Use the terminal to check progress.' }
}

function Invoke-StudioInstaller([string]$Action, [string]$Root) {
    $ErrorActionPreference = 'Stop'
    if ($Action -in @('help','--help','-h','/?')) { Show-StudioHelp; return }
    if ($Action -notin @('install','start','stop','off','restart','status','logs','shortcut','launch')) {
        Stop-StudioWithError 'Unknown command. Run .\install.cmd help for usage.' 2
    }
    Write-Host 'BuatanMalaysia AI by Hex'
    if ($Action -eq 'install') { Show-StudioMascot $Root }
    if (-not (Test-Path -LiteralPath (Join-Path $Root 'compose.yaml') -PathType Leaf)) {
        throw 'Place install.cmd and install.ps1 beside compose.yaml in the Studio folder, then retry.'
    }
    if ($Action -eq 'shortcut') { New-BumaShortcut $Root; return }
    $launch = $Action -eq 'launch'
    if ($launch) { $Action = 'start' }
    $progressDir = $null
    if ($Action -eq 'install' -or $launch) { $progressDir = Start-BumaProgress $Root $launch }
    Push-Location -LiteralPath $Root
    try {
        $docker = Start-StudioEngine $Action
        if ((Invoke-StudioProbe $docker @('compose','version','--short')).Code -ne 0) {
            throw 'Docker Compose v2 is required. Update Docker Desktop and rerun this command.'
        }
        $compose = @('compose','--project-directory','.','-f','compose.yaml')
        if ($Action -eq 'status') {
            $state = Invoke-StudioProbe $docker ($compose + @('ps','--all','--format','{{.State}}/{{.Health}}','studio'))
            if ($state.Code -ne 0) { Stop-StudioWithError 'Docker Compose could not read the Studio service state.' $state.Code }
            if (-not $state.Text) { Write-Host 'Studio has no container. Run .\install.cmd to start it.'; return }
            Write-Host ('Studio: ' + $state.Text)
            if ($state.Text -match '(?m)^running/') { Write-Host (Get-StudioUrl $docker $compose) }
            return
        }
        if ($Action -eq 'logs') { $operation = @('logs','--tail','100','studio') }
        elseif ($Action -in @('stop','off','restart')) { $operation = @('stop','studio') }
        else { $operation = @() }

        if ($operation.Count -gt 0) {
            $code = Invoke-StudioNative $docker ($compose + $operation) 180
            if ($code -ne 0) { Stop-StudioWithError ('Docker Compose ' + $operation[0] + ' exited with code ' + $code + '.') $code }
            if ($Action -eq 'logs') { return }
            if ($Action -ne 'restart') { Write-Host 'Studio stopped. Project data is retained. / Studio dihentikan. Data projek disimpan.'; return }
        }
        Write-BumaProgress $progressDir 'build'
        $up = @('up','-d','--wait','--wait-timeout','150')
        if ($Action -eq 'install') { $up += '--build' }
        if ($launch) { $up += '--no-recreate' }
        Write-Host 'Memulakan Studio / Starting Studio and waiting for its health check...'
        $code = Invoke-StudioNative $docker ($compose + $up + 'studio') 1800
        if ($code -ne 0) { Stop-StudioWithError ('Studio did not start (Docker Compose exit ' + $code + '). Run .\install.cmd logs. For a port conflict, set STUDIO_PORT in the .env beside compose.yaml and rerun .\install.cmd.') $code }
        Write-BumaProgress $progressDir 'health'
        $url = Get-StudioUrl $docker $compose
        Write-Host ('Studio is ready / Studio sedia: ' + $url)
        if ($Action -eq 'install' -and $progressDir -and $env:BMAI_NO_SHORTCUT -ne '1') {
            try { New-BumaShortcut $Root }
            catch { Write-Warning 'Studio is ready. To add a shortcut later, run .\install.cmd shortcut.' }
        }
        if ($progressDir) { Write-BumaProgress $progressDir 'ready' $url }
        elseif ($Action -in @('install','start')) { Open-StudioBrowser $url $launch }
    } catch {
        Write-BumaProgress $progressDir 'failed'
        throw
    } finally {
        Pop-Location
    }
}

if ($MyInvocation.InvocationName -ne '.') {
    try {
        if ($args.Count -gt 1) { Stop-StudioWithError 'Use one command. Run .\install.cmd help for usage.' 2 }
        $action = if ($args.Count -eq 1) { [string]$args[0] } else { 'install' }
        Invoke-StudioInstaller $action $PSScriptRoot
        exit 0
    } catch {
        [Console]::Error.WriteLine($_.Exception.Message)
        if ($null -ne $_.Exception.Data['StudioExitCode']) { exit [int]$_.Exception.Data['StudioExitCode'] }
        exit 1
    }
}
