#requires -Version 5.1
$ErrorActionPreference = 'Stop'
$repository = (Get-Item -LiteralPath (Join-Path $PSScriptRoot '..\..')).FullName
. (Join-Path $repository 'install.ps1')

$temporary = Join-Path ([IO.Path]::GetTempPath()) ('buatan-windows-' + [guid]::NewGuid())
$fixture = Join-Path $temporary 'Studio folder ! with spaces'
$elsewhere = Join-Path $temporary 'another working directory'
$savedLocation = Get-Location
$savedHost = $env:DOCKER_HOST
$savedContext = $env:DOCKER_CONTEXT
$numberOfTests = 0

function Check([bool]$Condition, [string]$Message) {
    if (-not $Condition) { throw $Message }
}

function Expect-Failure([scriptblock]$Attempt, [string]$Pattern, $Code = $null) {
    try { & $Attempt 6>$null } catch {
        Check ($_.Exception.Message -match $Pattern) ('Unexpected failure: ' + $_.Exception.Message)
        if ($null -ne $Code) { Check ($_.Exception.Data['StudioExitCode'] -eq $Code) 'Unexpected exit code' }
        return
    }
    throw ('Expected failure matching ' + $Pattern)
}

function Test-Case([string]$Name, [scriptblock]$Test) {
    & $Test
    $script:numberOfTests++
    Write-Host ('PASS ' + $Name)
}

# Each fake terminal gets a new set of counters and its own simulated software.
# All OS changes, CLI calls and browser launches are intercepted in this scope.
function Test-Machine([scriptblock]$Body) {
    $machine = @{
        Cli = $true; Desktop = $true; DesktopPlugin = $false; Engine = 'linux'
        WindowsType = 'Client'; WinGet = $true; Wsl = $true; WslVersion = '2.6.0'
        WslExit = 0; WingetExit = 0; ComposeExit = 0; VersionExit = 0; PortsExit = 0; StateExit = 0
        State = 'running/healthy'; Port = '127.0.0.1:55479'; Endpoint = 'npipe:////./pipe/docker_engine'
        Calls = [Collections.Generic.List[string]]::new()
    }
    function Get-StudioDocker { if ($machine.Cli) { 'mock-docker' } }
    function Get-StudioDesktop { if ($machine.Desktop) { 'mock-desktop' } }
    function Get-StudioWindowsType { $machine.WindowsType }
    function Get-StudioWsl { if ($machine.Wsl) { 'mock-wsl' } }
    function Get-StudioApplication([string]$Name) {
        Check ($Name -eq 'winget.exe') ('Unexpected application ' + $Name)
        if ($machine.WinGet) { 'mock-winget' }
    }
    function Invoke-StudioProbe([string]$File, [string[]]$Tokens, [int]$Seconds = 8) {
        $command = $Tokens -join ' '
        $machine.Calls.Add(($File + ' ' + $command))
        switch ($command) {
            'context inspect --format {{.Endpoints.docker.Host}}' { return @{ Code = 0; Text = $machine.Endpoint } }
            'info --format {{.OSType}}' { return @{ Code = [int](-not $machine.Engine); Text = $machine.Engine } }
            'desktop version' { return @{ Code = [int](-not $machine.DesktopPlugin); Text = '' } }
            'desktop start --detach' { $machine.Engine = 'linux'; return @{ Code = 0; Text = '' } }
            '--version' { return @{ Code = [int](-not $machine.WslVersion); Text = ('WSL-Version : ' + $machine.WslVersion) } }
            'compose version --short' { return @{ Code = $machine.VersionExit; Text = '2.40.0' } }
            'compose --project-directory . -f compose.yaml ps --all --format {{.State}}/{{.Health}} studio' {
                return @{ Code = $machine.StateExit; Text = $machine.State }
            }
            'compose --project-directory . -f compose.yaml port studio 4173' { return @{ Code = $machine.PortsExit; Text = $machine.Port } }
            default { throw ('Unknown probe ' + $command) }
        }
    }
    function Invoke-StudioNative([string]$File, [string[]]$Tokens, [int]$Seconds, [switch]$Elevated) {
        $machine.Calls.Add(($File + ' ' + ($Tokens -join ' ') + ' elevated=' + [bool]$Elevated))
        if ($File -eq 'mock-wsl') {
            if ($machine.WslExit -eq 0) { $machine.WslVersion = '2.6.0' }
            return $machine.WslExit
        }
        if ($File -eq 'mock-winget') {
            if ($machine.WingetExit -eq 0) { $machine.Cli = $true; $machine.Desktop = $true }
            return $machine.WingetExit
        }
        Check ($File -eq 'mock-docker') ('Unexpected command ' + $File)
        Check ((Get-Location).Path -eq $fixture) 'Compose ran outside the extracted project'
        return $machine.ComposeExit
    }
    function Start-Process([string]$FilePath, [string]$ErrorAction) {
        Check ($FilePath -eq 'mock-desktop') ('Unexpected process ' + $FilePath)
        $machine.Calls.Add('Open Desktop')
        $machine.Engine = 'linux'
    }
    function Open-StudioBrowser([string]$Url) { $machine.Calls.Add(('Open ' + $Url)) }
    function Start-Sleep { throw 'An unexpected wait occurred in the test engine' }
    & $Body
}

try {
    [void][IO.Directory]::CreateDirectory($fixture)
    [void][IO.Directory]::CreateDirectory($elsewhere)
    [IO.File]::WriteAllText((Join-Path $fixture 'compose.yaml'), "services: {}")
    $fixtureSettings = "COMPOSE_PROJECT_NAME=buatan-fixture`nSTUDIO_PORT=55479`nSTUDIO_SECRET=fixture-private-string"
    [IO.File]::WriteAllText((Join-Path $fixture '.env'), $fixtureSettings)
    Set-Location -LiteralPath $elsewhere
    $env:DOCKER_HOST = $null
    $env:DOCKER_CONTEXT = $null

    Test-Case 'help, invalid command and incomplete extraction' {
        $helpText = Invoke-StudioInstaller help $elsewhere 6>&1 | Out-String
        Check ($helpText -match 'BuatanMalaysia AI by Hex' -and $helpText -match 'stop\|off') 'Help omitted the brand or commands'
        Expect-Failure { Invoke-StudioInstaller remove $fixture } 'Unknown command' 2
        Expect-Failure { Invoke-StudioInstaller status $elsewhere } 'beside compose.yaml'
    }
    Test-Case 'the browser status follows each step and clears the address on failure' {
        $progress = Join-Path $temporary 'Buma progress'
        [void][IO.Directory]::CreateDirectory($progress)
        $status = Join-Path $progress 'status.css'
        foreach ($step in @('docker', 'build', 'health', 'ready', 'failed')) {
            $address = if ($step -eq 'ready') { 'http://127.0.0.1:55479/' } else { '' }
            Write-BumaProgress $progress $step $address
            $expected = ':root{--stage:' + $step + ';--studio:"' + $address + '"}'
            Check ([IO.File]::ReadAllText($status) -eq $expected) ('Wrong browser status at ' + $step)
        }
    }
    Test-Case 'the desktop link uses the Buma icon and the existing installation' {
        $fakeDesktop = Join-Path $temporary 'Test desktop'
        [void][IO.Directory]::CreateDirectory($fakeDesktop)
        New-BumaShortcut $repository $fakeDesktop
        $shortcut = Join-Path $fakeDesktop 'Buma AI.lnk'
        $shell = New-Object -ComObject WScript.Shell
        $link = $shell.CreateShortcut($shortcut)
        Check ($link.TargetPath -eq (Join-Path $repository 'install.cmd')) 'Wrong Windows launcher target'
        Check ($link.Arguments -eq 'launch') 'Unexpected Windows shortcut command'
        Check ($link.IconLocation -match 'buma\.ico') 'Missing Buma icon'
        $hash = (Get-FileHash -LiteralPath $shortcut).Hash
        New-BumaShortcut $fixture $fakeDesktop
        Check ((Get-FileHash -LiteralPath $shortcut).Hash -eq $hash) 'Overwrote existing shortcut'
        Test-Machine {
            $output = Invoke-StudioInstaller launch $fixture 6>&1 | Out-String
            Check ($output.Contains('http://127.0.0.1:55479/')) 'Shortcut missed Studio address'
            Check (@($machine.Calls | Where-Object { $_ -like '*--no-recreate studio*' }).Count -eq 1) 'Shortcut must preserve service'
        }
    }
    Test-Case 'installation displays the shared pixel mascot from source and portable folders before Docker' {
        $asset = Join-Path $repository 'studio/public/brand/mascot-cli.txt'
        $rows = [IO.File]::ReadAllLines($asset)
        $expected = $rows -join "`n"
        $savedNoColor = $env:NO_COLOR
        try {
            $env:NO_COLOR = '1'
            foreach ($layout in @('studio/public/brand', 'local-dist/brand')) {
                $folder = Join-Path $fixture $layout
                [void][IO.Directory]::CreateDirectory($folder)
                $file = Join-Path $folder 'mascot-cli.txt'
                $newline = if ($layout -eq 'studio/public/brand') { "`n" } else { "`r`n" }
                [IO.File]::WriteAllText($file, ($rows -join $newline) + $newline, [Text.Encoding]::ASCII)
                Test-Machine {
                    function Get-StudioDocker { Write-Host 'Fixture engine probe'; 'mock-docker' }
                    $log = @(Invoke-StudioInstaller install $fixture 6>&1 | ForEach-Object { [string]$_ }) -join "`n"
                    Check ($log.Contains($expected)) ('Mascot not found for ' + $layout)
                    Check ($log.IndexOf($expected) -lt $log.IndexOf('Fixture engine probe')) 'Mascot appeared after Docker access'
                    Check (-not $log.Contains([char]27)) 'NO_COLOR output contained terminal controls'
                    foreach ($mode in @('help','start','stop','off','restart','status','logs')) {
                        $log = @(Invoke-StudioInstaller $mode $fixture 6>&1 | ForEach-Object { [string]$_ }) -join "`n"
                        Check (-not $log.Contains($expected)) ('Unexpected setup art for ' + $mode)
                    }
                }
                [IO.File]::Delete($file)
            }
        } finally {
            $env:NO_COLOR = $savedNoColor
        }
    }
    Test-Case 'the default installer prints the silhouette as plain text when stdout is redirected' {
        $partial = Join-Path $temporary 'Partial portable !'
        $brand = Join-Path $partial 'local-dist/brand'
        [void][IO.Directory]::CreateDirectory($brand)
        $asset = Join-Path $repository 'studio/public/brand/mascot-cli.txt'
        [IO.File]::Copy($asset, (Join-Path $brand 'mascot-cli.txt'))
        Copy-Item -LiteralPath (Join-Path $repository 'install.ps1') -Destination $partial
        $savedNoColor = $env:NO_COLOR
        Push-Location -LiteralPath $partial
        try {
            $env:NO_COLOR = $null
            # An absent Compose file stops this real invocation before any OS changes.
            $shell = (Get-Process -Id $PID).Path
            $result = Invoke-StudioProbe $shell @('-NoProfile','-File','install.ps1') 20
            $expected = 'BuatanMalaysia AI by Hex' + [Environment]::NewLine + [IO.File]::ReadAllText($asset).TrimEnd([char[]]"`r`n")
            Check ($result.Code -eq 1) 'Partial default install unexpectedly succeeded'
            Check ($result.Text.Replace("`r`n","`n") -ceq $expected.Replace("`r`n","`n")) 'Redirected default output did not match the original ASCII asset'
        } finally {
            $env:NO_COLOR = $savedNoColor
            Pop-Location
        }
    }
    Test-Case 'source and portable lifecycle keep the project directory, environment and volume' {
        Test-Machine {
            foreach ($action in @('install','start','restart','status','logs','stop','off')) {
                $output = Invoke-StudioInstaller $action $fixture 6>&1 | Out-String
                if ($action -in @('install','start','restart','status')) {
                    Check ($output.Contains('http://127.0.0.1:55479/')) ('Missing actual mapped address for ' + $action)
                }
                Check (-not $output.Contains('fixture-private-string')) 'A setting was printed'
                Check ((Get-Location).Path -eq $elsewhere) 'Current directory was not restored'
            }
            $prefix = 'mock-docker compose --project-directory . -f compose.yaml '
            $expected = @(
                'up -d --wait --wait-timeout 150 --build studio elevated=False',
                'up -d --wait --wait-timeout 150 studio elevated=False',
                'stop studio elevated=False',
                'up -d --wait --wait-timeout 150 studio elevated=False',
                'logs --tail 100 studio elevated=False', 'stop studio elevated=False', 'stop studio elevated=False'
            )
            $actual = @($machine.Calls | Where-Object { $_ -like '* elevated=*' } | ForEach-Object { $_.Substring($prefix.Length) })
            Check (($expected -join '|') -eq ($actual -join '|')) ('Unexpected lifecycle commands: ' + ($actual -join ', '))
            Check (@($machine.Calls | Where-Object { $_ -eq 'Open http://127.0.0.1:55479/' }).Count -eq 2) 'Unexpected browser launches'
            Check ([IO.File]::ReadAllText((Join-Path $fixture '.env')) -eq $fixtureSettings) 'A project setting was changed'
        }
    }
    Test-Case 'stopped and empty status are distinct and never open a browser' {
        Test-Machine {
            $machine.State = 'exited/'
            $output = Invoke-StudioInstaller status $fixture 6>&1 | Out-String
            Check ($output -match 'exited' -and $output -notmatch 'http://') 'Invalid stopped status'
            $machine.State = ''
            $output = Invoke-StudioInstaller status $fixture 6>&1 | Out-String
            Check ($output -match 'no container') 'Invalid empty status'
        }
    }
    Test-Case 'published IPv6 and wildcard addresses, malformed or unpublished port' {
        Test-Machine {
            $compose = @('compose','--project-directory','.','-f','compose.yaml')
            $machine.Port = '[::1]:64888'
            Check ((Get-StudioUrl mock-docker $compose) -eq 'http://[::1]:64888/') 'Unexpected IPv6 mapping'
            $machine.Port = '0.0.0.0:46000'
            Check ((Get-StudioUrl mock-docker $compose) -eq 'http://127.0.0.1:46000/') 'Unexpected wildcard mapping'
            foreach ($invalid in @('127.0.0.1:0','127.0.0.1:65536','192.0.2.34:4173','')) {
                $machine.Port = $invalid
                Expect-Failure { Get-StudioUrl mock-docker $compose } 'local browser binding'
            }
            $machine.PortsExit = 1
            Expect-Failure { Get-StudioUrl mock-docker $compose } 'no published port'
        }
    }
    Test-Case 'clean installation sets up WSL, presents WinGet and Desktop, then starts a healthy Studio' {
        Test-Machine {
            $machine.Cli = $false; $machine.Desktop = $false; $machine.Engine = ''; $machine.WslVersion = ''
            $output = Invoke-StudioInstaller install $fixture 6>&1 | Out-String
            $calls = $machine.Calls -join "`n"
            Check ($output -match 'Windows may request administrator' -and $output -match 'Studio is ready') 'Missing setup or readiness message'
            Check ($machine.Calls.Contains('mock-wsl --install --no-distribution elevated=True')) 'WSL bootstrap missing'
            Check ($machine.Calls.Contains('mock-winget install --id Docker.DockerDesktop --exact --source winget --interactive --override install elevated=False')) 'WinGet interactive override missing'
            Check ($machine.Calls.Contains('Open Desktop')) 'Desktop did not open'
            Check ($calls -notmatch 'accept-license|accept-package|accept-source|allow-reboot|--silent|down |volume rm') 'An unattended or destructive option was sent'
        }
    }
    Test-Case 'existing Desktop launches through its CLI without reinstalling' {
        Test-Machine {
            $machine.Engine = ''; $machine.Desktop = $false; $machine.DesktopPlugin = $true
            $output = Invoke-StudioInstaller start $fixture 6>&1 | Out-String
            Check ($output -match 'Studio is ready' -and $machine.Calls.Contains('mock-docker desktop start --detach')) 'Existing Desktop CLI did not start'
            Check (($machine.Calls -join ' ') -notmatch 'winget|mock-wsl') 'An existing installation was modified'
        }
    }
    Test-Case 'WSL update, reboot and failed setup have resumable output' {
        Test-Machine {
            $machine.WslVersion = '1.2.0'
            $null = Initialize-StudioWsl 6>&1
            Check ($machine.Calls.Contains('mock-wsl --update elevated=True')) 'Existing WSL did not update'
            $machine.WslVersion = ''
            $machine.WslExit = 3010
            Expect-Failure { Initialize-StudioWsl } 'restart Windows, then rerun' 3010
            $machine.WslExit = 17
            Expect-Failure { Initialize-StudioWsl } 'administrator terminal' 17
            $machine.Wsl = $false
            Expect-Failure { Initialize-StudioWsl } 'Enable Windows Subsystem'
        }
    }
    Test-Case 'WinGet and Windows prerequisites distinguish consent, restart and unsupported systems' {
        Test-Machine {
            $machine.WinGet = $false
            Expect-Failure { Install-StudioDesktop } 'Microsoft App Installer'
            Check ($machine.Calls.Count -eq 0) 'Unavailable WinGet caused a system change'
            $machine.WinGet = $true
            $machine.WingetExit = -1978334966
            Expect-Failure { Install-StudioDesktop } 'Windows restart' 3010
            $machine.WingetExit = -1978334964
            Expect-Failure { Install-StudioDesktop } 'WinGet exited' -1978334964
            $machine.WindowsType = 'Server'
            Expect-Failure { Install-StudioDesktop } 'supported Windows client'
        }
    }
    Test-Case 'status, logs, stop, off, restart and start never install missing prerequisites' {
        Test-Machine {
            $machine.Cli = $false; $machine.Desktop = $false; $machine.Engine = ''
            foreach ($action in @('status','logs','stop','off')) { Expect-Failure { Invoke-StudioInstaller $action $fixture } 'unavailable' }
            foreach ($action in @('start','restart')) { Expect-Failure { Invoke-StudioInstaller $action $fixture } 'install the prerequisites' }
            Check ($machine.Calls.Count -eq 0) 'An inactive engine was modified'
        }
    }
    Test-Case 'remote contexts, Windows containers and unhealthy Compose return actionable errors' {
        Test-Machine {
            $machine.Endpoint = 'ssh://remote.example'
            Expect-Failure { Invoke-StudioInstaller install $fixture } 'another host'
            $machine.Endpoint = 'npipe:////./pipe/docker_engine'
            $machine.Engine = 'windows'
            Expect-Failure { Invoke-StudioInstaller install $fixture } 'Linux containers'
            $machine.Engine = 'linux'; $machine.VersionExit = 1
            Expect-Failure { Invoke-StudioInstaller install $fixture } 'Compose v2'
            $machine.VersionExit = 0; $machine.ComposeExit = 18
            Expect-Failure { Invoke-StudioInstaller install $fixture } 'Compose exit 18' 18
            Expect-Failure { Invoke-StudioInstaller off $fixture } 'stop exited with code 18' 18
            $machine.StateExit = 23
            Expect-Failure { Invoke-StudioInstaller status $fixture } 'could not read' 23
            Check ((Get-Location).Path -eq $elsewhere) 'Failure did not restore current directory'
        }
    }
    Test-Case 'native process wrappers preserve exit codes, UTF-16 WSL numbers and timeouts' {
        $shell = (Get-Process -Id $PID).Path
        [IO.File]::WriteAllText((Join-Path $elsewhere 'test-exit.ps1'), "Write-Output 'Example'; exit 7")
        $process = Invoke-StudioProbe $shell @('-NoProfile','-File','test-exit.ps1') 20
        Check ($process.Code -eq 7 -and $process.Text -eq 'Example') 'Native output or exit code was lost'
        [IO.File]::WriteAllText((Join-Path $elsewhere 'test-exit.ps1'), 'exit 7')
        Check ((Invoke-StudioNative $shell @('-NoProfile','-File','test-exit.ps1') 20) -eq 7) 'Interactive process exit code was lost'
        [IO.File]::WriteAllText((Join-Path $elsewhere 'test-wait.ps1'), 'Start-Sleep -Seconds 20')
        $timeout = Invoke-StudioProbe $shell @('-NoProfile','-File','test-wait.ps1') 1
        Check ($timeout.Code -eq 124) 'Native probe failed to time out'
        Expect-Failure { Invoke-StudioNative $shell @('-NoProfile','-File','test-wait.ps1') 1 } 'timed out'
        $bytes = [Text.Encoding]::Unicode.GetBytes('Version WSL : 2.5.11.0')
        $payload = '[Console]::OpenStandardOutput().Write([byte[]]@(' + ($bytes -join ',') + '),0,' + $bytes.Length + ')'
        [IO.File]::WriteAllText((Join-Path $elsewhere 'test-version.ps1'), $payload)
        $versionOutput = Invoke-StudioProbe $shell @('-NoProfile','-File','test-version.ps1') 20
        Check ($versionOutput.Text -eq 'Version WSL : 2.5.11.0') 'UTF-16 WSL output could not be read'
    }
    if ($env:OS -eq 'Windows_NT') {
        Test-Case 'cmd.exe entry point works from another directory with spaces in the script path' {
            Copy-Item -LiteralPath (Join-Path $repository 'install.cmd') -Destination $fixture
            Copy-Item -LiteralPath (Join-Path $repository 'install.ps1') -Destination $fixture
            $wrapper = Join-Path $fixture 'install.cmd'
            $helpText = (& $wrapper help) -join "`n"
            Check ($LASTEXITCODE -eq 0 -and $helpText -match 'BuatanMalaysia AI by Hex') 'Windows command launcher failed'
            & $wrapper remove
            Check ($LASTEXITCODE -eq 2) 'cmd.exe did not preserve a usage error'
        }
    }
    Write-Host ($numberOfTests.ToString() + ' Windows installer scenarios passed on PowerShell ' + $PSVersionTable.PSVersion)
} finally {
    $env:DOCKER_HOST = $savedHost
    $env:DOCKER_CONTEXT = $savedContext
    Set-Location -LiteralPath $savedLocation.Path
    if ([IO.Directory]::Exists($temporary)) { [IO.Directory]::Delete($temporary, $true) }
}
exit 0
