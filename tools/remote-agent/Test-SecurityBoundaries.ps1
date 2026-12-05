$ErrorActionPreference='Stop'
. "$PSScriptRoot/Policy.ps1"
foreach($case in @(
 @{Elapsed=10;Timeout=10;Attempts=1;Max=2;Tokens=0;Budget=10;Expected='TIMEOUT'},
 @{Elapsed=0;Timeout=10;Attempts=3;Max=2;Tokens=0;Budget=10;Expected='ATTEMPTS_EXCEEDED'},
 @{Elapsed=0;Timeout=10;Attempts=2;Max=2;Tokens=10;Budget=10;Expected='TOKEN_BUDGET_REACHED'},
 @{Elapsed=0;Timeout=10;Attempts=2;Max=2;Tokens=9;Budget=10;Expected='WITHIN_OBSERVED_LIMITS'}
)) {
 $actual=Get-ExecutionBudgetState $case.Elapsed $case.Timeout $case.Attempts $case.Max $case.Tokens $case.Budget
 if($actual -ne $case.Expected){throw "Budget boundary failed: $actual"}
}
$denied=$false
try{Assert-ExecutionIsolation}catch{$denied=$_.Exception.Message -like 'Execution blocked:*'}
if(!$denied){throw 'Unimplemented isolation accepted'}
foreach($name in @('Worker.ps1','Run-ClassAITask.ps1','Schedule.ps1')){
 $file=Join-Path $PSScriptRoot $name
 if((Get-Content $file -Raw) -notmatch 'Assert-ExecutionIsolation'){throw "Missing execution gate: $name"}
 $tokens=$null;$errors=$null
 [Management.Automation.Language.Parser]::ParseFile($file,[ref]$tokens,[ref]$errors)|Out-Null
 if($errors.Count){throw "Parser failed: $name"}
}
'PASS: new budget boundary fixtures and non-bypassable prototype isolation gate. Process termination and live E2E NOT RUN.'
