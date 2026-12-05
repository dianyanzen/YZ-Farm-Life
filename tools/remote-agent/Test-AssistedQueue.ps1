$ErrorActionPreference='Stop'
$path=Join-Path ([IO.Path]::GetTempPath()) ('yfl-assisted-'+[guid]::NewGuid()+'.json')
try{
 $event=@{id=123;user=@{id=24239933;type='User'};body="/astra run`nWrite-Output 'SYNTHETIC_ONLY'";created_at='same';updated_at='same';performed_via_github_app=$null}
 @{Repository='dianyanzen/YZ-Farm-Life';Issue=10;Comments=@($event,$event)}|ConvertTo-Json -Depth 6|Set-Content -LiteralPath $path
 $rows=@(& "$PSScriptRoot/Show-AssistedQueue.ps1" -SnapshotPath $path)
 if($rows.Count -ne 1){throw 'Snapshot deduplication failed'}
 $row=$rows[0]|ConvertFrom-Json
 if($row.Mode -ne 'ASSISTED_REQUIRES_HUMAN_SELECTION' -or $row.Instruction -ne "Write-Output 'SYNTHETIC_ONLY'"){throw 'Data presentation failed'}
 'PASS: synthetic assisted snapshot presents one deduplicated instruction as data; no inference, credentials or task execution.'
}finally{if(Test-Path -LiteralPath $path){Remove-Item -LiteralPath $path}}
