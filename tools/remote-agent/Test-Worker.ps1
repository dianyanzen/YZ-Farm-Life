$ErrorActionPreference='Stop'
. "$PSScriptRoot/Policy.ps1"
function Assert($condition,[string]$message){if(!$condition){throw $message}}
$event=[pscustomobject]@{id=123;user=[pscustomobject]@{id=24239933;type='User'};body="/astra run`nWrite a harmless marker.";created_at='2026-12-05';updated_at='2026-12-05';performed_via_github_app=$null}
$integration=@([pscustomobject]@{UserId=24239933;AppId=1144995;AppSlug='chatgpt-codex-connector'})
Assert ($null -ne (Get-AuthorizedCommand $event 24239933 $integration $false)) 'Owner denied'
$event.user.id=999
Assert ($null -eq (Get-AuthorizedCommand $event 24239933 $integration $true)) 'Public contributor accepted'
$event.user.id=24239933;$event.performed_via_github_app=[pscustomobject]@{id=1144995;slug='chatgpt-codex-connector'}
Assert ($null -eq (Get-AuthorizedCommand $event 24239933 $integration $false)) 'Disabled integration accepted'
Assert ($null -ne (Get-AuthorizedCommand $event 24239933 $integration $true)) 'Verified pair denied'
$event.performed_via_github_app.id=123
Assert ($null -eq (Get-AuthorizedCommand $event 24239933 $integration $true)) 'Wrong app accepted'
$event.performed_via_github_app.id=1144995;$event.id=7433264301
Assert ($null -eq (Get-AuthorizedCommand $event 24239933 $integration $true)) 'Identity probe accepted'
$event.id=123;$event.updated_at='edited'
Assert ($null -eq (Get-AuthorizedCommand $event 24239933 $integration $true)) 'Edited command accepted'
$event.updated_at=$event.created_at
foreach($body in @('ordinary comment',"quoted /astra run`nBad",'/astra run',"/astra cancel`nnot-an-id")){$event.body=$body;Assert ($null -eq (Get-AuthorizedCommand $event 24239933 $integration $true)) 'Malformed command accepted'}
foreach($verb in @('pause','cancel','resume','done')){$event.body="/astra $verb`n123";Assert ((Get-AuthorizedCommand $event 24239933 $integration $true).Verb -eq $verb) 'Control parsing failed'}
$temporary=Join-Path ([IO.Path]::GetTempPath()) ('yfl-policy-'+[guid]::NewGuid())
New-Item -ItemType Directory $temporary|Out-Null
try{
 $runtime=Join-Path $temporary 'runtime';New-Item -ItemType Directory $runtime|Out-Null
 $toml = 'model = "gpt-6-astra"' + "`n" + 'model_provider = "classai"' + "`n" + '[model_providers.classai]' + "`n" + 'wire_api = "responses"' + "`n" + 'requires_openai_auth = false' + "`n" + 'base_url = "https://router.classai.id/v1"'
 [IO.File]::WriteAllText((Join-Path $runtime 'config.toml'),$toml)
 Save-WorkerJson (Join-Path $runtime 'catalog.json') @{models=@(@{slug='gpt-6-astra';tool_mode='direct';use_responses_lite=$false})}
 $fixture=[pscustomobject]@{Runtime=$runtime}
 $digest=Assert-Runtime $fixture;Assert ($digest -match '^[a-f0-9]{64}$') 'Runtime digest failed'
 [IO.File]::WriteAllText((Join-Path $runtime 'config.toml'),$toml.Replace('https://router.classai.id/v1','https://example.invalid/v1'))
 $denied=$false;try{Assert-Runtime $fixture|Out-Null}catch{$denied=$true};Assert $denied 'Changed provider accepted'
 $denied=$false;try{Assert-ExternalPath (Join-Path $temporary 'secret.json') $temporary}catch{$denied=$true};Assert $denied 'Secret in workspace accepted'
 $statePath=Join-Path $temporary 'state.json' 
 Save-WorkerJson $statePath @{Tasks=@(@{Id='123';Status='approval';Attempts=1});SeenControls=@('456')}
 $restored=Read-WorkerJson $statePath
 Assert ($restored.Tasks[0].Id -eq '123' -and $restored.Tasks[0].Attempts -eq 1 -and $restored.SeenControls[0] -eq '456') 'Restart persistence failed'
 $lockPath=Join-Path $temporary 'lock';$lock=[IO.File]::Open($lockPath,'OpenOrCreate','ReadWrite','None')
 try{$rejected=$false;try{$other=[IO.File]::Open($lockPath,'OpenOrCreate','ReadWrite','None');$other.Dispose()}catch [IO.IOException]{$rejected=$true};Assert $rejected 'Overlap lock failed'}finally{$lock.Dispose()}
 $lock=[IO.File]::Open($lockPath,'OpenOrCreate','ReadWrite','None');$lock.Dispose()
 foreach($file in Get-ChildItem $PSScriptRoot -Filter '*.ps1'){$tokens=$null;$errors=$null;[Management.Automation.Language.Parser]::ParseFile($file.FullName,[ref]$tokens,[ref]$errors)|Out-Null;Assert ($errors.Count -eq 0) ("Parse failure: "+$file.Name)}
 Write-Output 'PASS: authorization, app binding, disabled integration, probe rejection, edited/malformed command rejection, controls, persistence, exclusive lock, restart lock release, PowerShell parsing.'
}finally{
 # Only individually named test files, no recursive deletion.
 foreach($name in @('state.json','lock')){$path=Join-Path $temporary $name;if(Test-Path $path){Remove-Item -LiteralPath $path}}
 foreach($name in @('config.toml','catalog.json')){$path=Join-Path $temporary ('runtime/'+$name);if(Test-Path $path){Remove-Item -LiteralPath $path}}
 if(Test-Path (Join-Path $temporary 'runtime')){Remove-Item -LiteralPath (Join-Path $temporary 'runtime')}
 Remove-Item -LiteralPath $temporary
}
