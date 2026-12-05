param([Parameter(Mandatory=$true)][string]$ConfigPath,
 [ValidateSet('RegisterDisabled','Start','Stop','Inspect','Remove')][string]$Action='Inspect')
$ErrorActionPreference='Stop'
. "$PSScriptRoot/Policy.ps1"
$c=Read-WorkerJson $ConfigPath
$name='YFL-Remote-Agent'
if($Action -eq 'Inspect'){Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue;return}
if($Action -eq 'Stop'){Disable-ScheduledTask -TaskName $name|Out-Null;& "$PSScriptRoot/Worker.ps1" -ConfigPath $ConfigPath -Action Pause;return}
if($Action -eq 'Remove'){Disable-ScheduledTask -TaskName $name|Out-Null;& "$PSScriptRoot/Worker.ps1" -ConfigPath $ConfigPath -Action Pause;Unregister-ScheduledTask -TaskName $name -Confirm;return}
if($Action -eq 'Start'){
Assert-ExecutionIsolation
    # Explicit local owner approval AND exact tested configuration are mandatory.
    $evidencePath=Join-Path $c.StateDirectory 'activation-approval.json'
    if(!(Test-Path $evidencePath)){throw 'Owner approval and end-to-end evidence missing.'}
    $e=Read-WorkerJson $evidencePath
    if(!$c.Enabled -or !$e.OwnerApproved -or $e.Security -ne 'PASS' -or $e.EndToEnd -ne 'PASS' -or $e.ConfigDigest -cne (Get-TaskDigest (Get-Content $ConfigPath -Raw))){throw 'Activation gate failed.'}
    Enable-ScheduledTask -TaskName $name|Out-Null;Start-ScheduledTask -TaskName $name;return
}
if(Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue){throw 'Existing scheduled task preserved; inspect before replacing.'}
foreach($path in @($ConfigPath,$PSScriptRoot)){if($path.Contains('"')){throw 'Unsupported path.'}}
$arguments='-NoProfile -NonInteractive -File "'+$PSScriptRoot+'\Worker.ps1" -ConfigPath "'+$ConfigPath+'" -Action Poll'
$actionObject=New-ScheduledTaskAction -Execute "$PSHOME\powershell.exe" -Argument $arguments
$trigger=New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 1)
$settings=New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 3)
$account=[Security.Principal.WindowsIdentity]::GetCurrent().Name
# InteractiveToken avoids storing a Windows password; account must remain logged on.
$principal=New-ScheduledTaskPrincipal -UserId $account -LogonType Interactive -RunLevel Limited
$task=New-ScheduledTask -Action $actionObject -Trigger $trigger -Settings $settings -Principal $principal
$task.Settings.Enabled=$false
Register-ScheduledTask -TaskName $name -InputObject $task|Out-Null
