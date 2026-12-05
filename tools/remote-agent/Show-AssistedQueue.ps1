param([Parameter(Mandatory=$true)][string]$SnapshotPath)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/Policy.ps1"
# Snapshot must be fetched by the controller, never supplied by an untrusted task.
$snapshot=Read-WorkerJson $SnapshotPath
if($snapshot.Repository -cne 'dianyanzen/YZ-Farm-Life' -or $snapshot.Issue -ne 10){throw 'Unexpected queue scope.'}
$seen=@{}
foreach($event in @($snapshot.Comments)){
 $command=Get-AuthorizedCommand $event 24239933 @() $false
 if(!$command -or $seen.ContainsKey($command.Id)){continue}
 $seen[$command.Id]=$true
 # Output JSON data only. Never eval, launch, or pipe task content into a shell.
 [pscustomobject]@{TaskId=$command.Id;Command=$command.Verb;Digest=$command.Digest;Instruction=$command.Text;Mode='ASSISTED_REQUIRES_HUMAN_SELECTION'}|ConvertTo-Json -Compress
}
