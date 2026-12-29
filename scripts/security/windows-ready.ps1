# Probe only the new process in this disposable VM. No clicks or project operations.
param([Parameter(Mandatory)][int]$ProcessId)
$ErrorActionPreference = 'Stop'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:GITHUB_ACTIONS -ne 'true') { throw 'Hosted runner required.' }
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$ui = [Windows.Automation.AutomationElement]
$buttons = [Windows.Automation.PropertyCondition]::new($ui::ControlTypeProperty,[Windows.Automation.ControlType]::Button)
$end = (Get-Date).AddSeconds(75)
while ((Get-Date) -lt $end) {
    Start-Sleep -Seconds 2
    $process = Get-Process -Id $ProcessId -ErrorAction Stop
    if ($process.MainWindowHandle -eq 0 -or !$process.Responding) { continue }
    $children = Get-CimInstance Win32_Process -Filter "ParentProcessId=$ProcessId AND Name='msedgewebview2.exe'"
    if (!$children) { continue }
    try {
        $window = $ui::FromHandle($process.MainWindowHandle)
        if (!$window -or $window.Current.ProcessId -ne $ProcessId) { continue }
        $controls = $window.FindAll([Windows.Automation.TreeScope]::Descendants,$buttons)
        foreach ($button in $controls) {
            $item = $button.Current
            if (!$item.IsEnabled -or $item.IsOffscreen) { continue }
            if ($item.AutomationId -in 'startup-open','startup-model','startup-continue' -or
                $item.Name -in 'Open existing project','Import model','Start without saving') {
                Write-Output 'Installed Oficina CAM startup control and WebView2 verified.'
                exit 0
            }
        }
    } catch [Windows.Automation.ElementNotAvailableException] {
        continue
    }
}
throw 'The installed application did not expose a responsive startup control.'
