# Child process only. Never invoke with an issue body on the command line.
param([Parameter(Mandatory=$true)][string]$ConfigPath, [Parameter(Mandatory=$true)][string]$JobDirectory)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/Policy.ps1"
$config = Read-WorkerJson $ConfigPath
Assert-ExecutionIsolation
if ((Assert-Runtime $config) -cne $config.RuntimeDigest) { throw 'Runtime digest mismatch.' }
# GitHub credentials are not inherited by the inference process.
Get-ChildItem Env: | Where-Object { $_.Name -match '^(OPENAI_|CHATGPT_|GH_|GITHUB_)' -or $_.Name -in @('CODEX_THREAD_ID','CODEX_SESSION_ID','CODEX_TOOL_CALL_ID','CODEX_PERMISSION_PROFILE','CODEX_INTERNAL_ORIGINATOR_OVERRIDE','CODEX_CI') } | ForEach-Object { [Environment]::SetEnvironmentVariable($_.Name,$null,'Process') }
$env:CODEX_HOME = $config.Runtime
if (!$env:CLASSAI_API_KEY) { $env:CLASSAI_API_KEY = [Environment]::GetEnvironmentVariable('CLASSAI_API_KEY','User') }
if (!$env:CLASSAI_API_KEY) { throw 'ClassAI key unavailable.' }
$catalog = (Join-Path $config.Runtime 'catalog.json').Replace('\','/')
$workspace = $config.Workspace.Replace('\','/').ToLowerInvariant()
if ($workspace.Contains("'") -or $catalog.Contains("'")) { throw 'Unsupported path.' }
$options = @('--no-daemon','--strict-config','-C',$config.Workspace,'-a','on-request','-s','workspace-write','-m','gpt-6-astra',
 '-c','model_provider=classai','-c',"model_catalog_json='$catalog'",'-c',"model_providers.classai.base_url='https://router.classai.id/v1'",
 '-c',"model_providers.classai.wire_api='responses'",'-c','model_providers.classai.requires_openai_auth=false',
 '-c',"projects={'$workspace'={trust_level='untrusted'}}",'-c',"shell_environment_policy.exclude=['CLASSAI_API_KEY','GH_*','GITHUB_*','OPENAI_*','CHATGPT_*']",
 'exec','--json','--color','never','--output-schema',"$PSScriptRoot/result.schema.json",'-o',(Join-Path $JobDirectory 'result.json'),'-')
Get-Content -LiteralPath (Join-Path $JobDirectory 'prompt.txt') -Raw | & $config.Codex @options
exit $LASTEXITCODE
