param(
  [ValidateSet('scaling','batch','master')][string]$Mode='scaling',
  [ValidateSet('preview','runtime-hd','master-4k')][string]$Profile='runtime-hd',
  [string]$Blender='C:\app\Tools\Blender\blender-4.5.17-windows-x64\blender.exe',
  [string]$Blend='experiments\pasirluyu-hd-vertical-slice\tester-lab\lab\asset-worker-v2\banana-tree-v3-1\master\banana-tree-v3-1-master.blend',
  [string]$RenderScript='tools\asset-worker-v2\render_banana_tree_v3.py',
  [string]$OutputRoot='experiments\pasirluyu-hd-vertical-slice\tester-lab\lab\asset-worker-v2\banana-tree-v3-1\qa\benchmarks-server7',
  [int]$ParallelWorkers=2,
  [int]$WorkerThreads=8
)
$ErrorActionPreference='Stop'
$root=(Get-Location).Path
$Blender=[System.IO.Path]::GetFullPath($Blender)
$Blend=[System.IO.Path]::GetFullPath($Blend)
$RenderScript=[System.IO.Path]::GetFullPath($RenderScript)
$OutputRoot=[System.IO.Path]::GetFullPath($OutputRoot)
if(-not (Test-Path -LiteralPath $Blender)){throw "Blender not found: $Blender"}
if(-not (Test-Path -LiteralPath $Blend)){throw "Blend not found: $Blend"}
if($Mode -eq 'scaling' -and $Profile -eq 'master-4k'){throw 'Use -Mode master for the sequential 4K workload.'}
New-Item -ItemType Directory -Path $OutputRoot -Force|Out-Null

$interop=@'
using System;
using System.Runtime.InteropServices;
[StructLayout(LayoutKind.Sequential)] public struct YZGroupAffinity { public UIntPtr Mask; public ushort Group; [MarshalAs(UnmanagedType.ByValArray,SizeConst=3)] public ushort[] Reserved; }
public static class YZProcessorTopology { [DllImport("kernel32.dll")] public static extern ushort GetActiveProcessorGroupCount(); [DllImport("kernel32.dll")] public static extern uint GetActiveProcessorCount(ushort groupNumber); [DllImport("kernel32.dll")] public static extern bool GetNumaHighestNodeNumber(out uint highestNodeNumber); [DllImport("kernel32.dll",SetLastError=true)] public static extern bool GetNumaNodeProcessorMaskEx(uint node, out YZGroupAffinity affinity); }
'@
Add-Type -TypeDefinition $interop
$groupCount=[YZProcessorTopology]::GetActiveProcessorGroupCount()
$logicalByGroup=@()
for($g=0;$g -lt $groupCount;$g++){$logicalByGroup+=[YZProcessorTopology]::GetActiveProcessorCount([uint16]$g)}
[uint32]$highestNode=0
$hasNuma=[YZProcessorTopology]::GetNumaHighestNodeNumber([ref]$highestNode)
$nodes=@()
if($hasNuma){for($n=0;$n -le $highestNode;$n++){$aff=[YZGroupAffinity]::new();$ok=[YZProcessorTopology]::GetNumaNodeProcessorMaskEx([uint32]$n,[ref]$aff);$nodes+=@{node=$n;available=$ok;processorGroup=$aff.Group;maskHex=$aff.Mask.ToUInt64().ToString('X')}}}
$logicalTotal=($logicalByGroup|Measure-Object -Sum).Sum
$topology=@{processorGroups=$groupCount;logicalProcessorsByGroup=$logicalByGroup;logicalProcessorsTotal=$logicalTotal;environmentProcessorCount=[Environment]::ProcessorCount;numaHighestNode=$(if($hasNuma){$highestNode}else{$null});numaNodes=$nodes}

function Get-HostCounterSnapshot{
  $paths=@('\Processor Information(*)\% Processor Time','\NUMA Node Memory(*)\Available MBytes','\Memory\Committed Bytes','\Memory\Commit Limit','\Memory\Pages/sec','\Paging File(_Total)\% Usage')
  $samples=Get-Counter -Counter $paths -SampleInterval 1 -MaxSamples 1|Select-Object -ExpandProperty CounterSamples
  $groupCpu=@{}
  $numaAvailable=@{}
  $memory=@{}
  foreach($sample in $samples){
    if($sample.Path -match 'processor information\((\d+),_total\)'){$groupCpu[$Matches[1]]=[math]::Round([double]$sample.CookedValue,2)}
    elseif($sample.Path -match 'numa node memory\((\d+)\)\\available mbytes'){$numaAvailable[$Matches[1]]=[math]::Round([double]$sample.CookedValue,2)}
    elseif($sample.Path -match '\\memory\\committed bytes$'){$memory.committedBytes=[double]$sample.CookedValue}
    elseif($sample.Path -match '\\memory\\commit limit$'){$memory.commitLimitBytes=[double]$sample.CookedValue}
    elseif($sample.Path -match '\\memory\\pages/sec$'){$memory.pagesPerSecond=[math]::Round([double]$sample.CookedValue,2)}
    elseif($sample.Path -match '\\paging file\(_total\)\\% usage$'){$memory.pagefileUsagePercent=[math]::Round([double]$sample.CookedValue,2)}
  }
  $memory.committedPercent=if($memory.commitLimitBytes){[math]::Round(100*$memory.committedBytes/$memory.commitLimitBytes,2)}else{$null}
  return @{sampleUtc=[DateTime]::UtcNow.ToString('o');processorGroupCpuPercent=$groupCpu;numaAvailableMB=$numaAvailable;memory=$memory}
}

function Assert-RenderPreflight([string]$Label){
  $freeGiB=[double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB
  $probe=Get-HostCounterSnapshot
  $cpu=[double](Get-Counter '\Processor Information(_Total)\% Processor Time' -SampleInterval 1 -MaxSamples 1|Select-Object -ExpandProperty CounterSamples|Select-Object -First 1 -ExpandProperty CookedValue)
  $numaMin=($probe.numaAvailableMB.Values|Measure-Object -Minimum).Minimum
  if($freeGiB -lt 14.0){throw "Backpressure: $Label not started; free RAM is $([math]::Round($freeGiB,2)) GiB < 14 GiB."}
  if($numaMin -and $numaMin -lt 4608){throw "Backpressure: $Label not started; a NUMA node has only $([math]::Round($numaMin/1024,2)) GiB free."}
  if($cpu -ge 70){throw "Backpressure: $Label not started; host CPU average is $([math]::Round($cpu,1))%."}
}

function Start-RenderJob([string]$Label,[int]$Threads,[string]$Angles,[string]$Folder){
  $dir=Join-Path $OutputRoot $Folder
  $logs=Join-Path $dir 'logs'
  New-Item -ItemType Directory -Path $logs -Force|Out-Null
  $frames=Join-Path $dir 'frames'
  New-Item -ItemType Directory -Path $frames -Force|Out-Null
  $result=Join-Path $dir 'result.json'
  $stdout=Join-Path $logs 'stdout.log'
  $stderr=Join-Path $logs 'stderr.log'
  $argumentLine='--background "{0}" --python "{1}" -- --profile {2} --output-dir "{3}" --angles "{4}" --threads {5} --result-json "{6}"' -f $Blend,$RenderScript,$Profile,$frames,$Angles,$Threads,$result
  $started=[DateTime]::UtcNow
  $process=Start-Process -FilePath $Blender -ArgumentList $argumentLine -PassThru -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  try{$process.PriorityClass=[System.Diagnostics.ProcessPriorityClass]::BelowNormal}catch{}
  return [pscustomobject]@{label=$Label;threads=$Threads;angles=$Angles;folder=$dir;resultPath=$result;stdout=$stdout;stderr=$stderr;process=$process;started=$started;exitCode=$null;status='RUNNING';cpuSeconds=0.0;individualPeakRSSMB=0.0;currentRSSMB=0.0;internalPeakMB=$null;cyclesPeakMB=$null;renderSeconds=$null}
}

function Wait-RenderJobs($Jobs){
  $batchStart=($Jobs|Measure-Object -Property started -Minimum).Minimum
  $batchPeakRSS=0.0
  $minFreeMB=[double]::PositiveInfinity
  $lastSystemSample=[DateTime]::MinValue
  $hostSamples=@()
  while(@($Jobs|Where-Object {$_.process -and -not $_.process.HasExited}).Count -gt 0){
    $currentCombined=0.0
    foreach($job in $Jobs){
      try{$p=Get-Process -Id $job.process.Id -ErrorAction Stop;$job.currentRSSMB=$p.WorkingSet64/1MB;$job.cpuSeconds=[math]::Max($job.cpuSeconds,[double]$p.CPU);$currentCombined+=$job.currentRSSMB;if($p.PeakWorkingSet64/1MB -gt $job.individualPeakRSSMB){$job.individualPeakRSSMB=$p.PeakWorkingSet64/1MB}}catch{$job.currentRSSMB=0.0}
    }
    if($currentCombined -gt $batchPeakRSS){$batchPeakRSS=$currentCombined}
    if(([DateTime]::UtcNow-$lastSystemSample).TotalSeconds -ge 1){try{$probe=Get-HostCounterSnapshot;$hostSamples+=$probe;$free=$probe.numaAvailableMB._Total;if($null -eq $free){$free=(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024};if($free -lt $minFreeMB){$minFreeMB=$free}}catch{$hostSamples+=@{sampleUtc=[DateTime]::UtcNow.ToString('o');counterError=$_.Exception.Message}};$lastSystemSample=[DateTime]::UtcNow}
    Start-Sleep -Milliseconds 250
  }
  $batchEnd=[DateTime]::UtcNow
  foreach($job in $Jobs){
    $job.process.WaitForExit()
    $job.process.Refresh()
    $job.exitCode=$job.process.ExitCode
    try{$final=Get-Process -Id $job.process.Id -ErrorAction Stop;$job.cpuSeconds=[math]::Max($job.cpuSeconds,[double]$final.CPU);if($final.PeakWorkingSet64/1MB -gt $job.individualPeakRSSMB){$job.individualPeakRSSMB=$final.PeakWorkingSet64/1MB}}catch{}
    $job.cpuSeconds=[math]::Round($job.cpuSeconds,3)
    if($job.process.PeakWorkingSet64/1MB -gt $job.individualPeakRSSMB){$job.individualPeakRSSMB=$job.process.PeakWorkingSet64/1MB}
    $text=(Get-Content -LiteralPath $job.stdout -Raw -ErrorAction SilentlyContinue)+"`n"+(Get-Content -LiteralPath $job.stderr -Raw -ErrorAction SilentlyContinue)
    $mainPeaks=[regex]::Matches($text,'Mem:\s*[\d.]+M\s*\(Peak\s*([\d.]+)M\)')|ForEach-Object {[double]$_.Groups[1].Value}
    $cyclesPeaks=[regex]::Matches($text,'\|\s*Mem:\s*[\d.]+M,\s*Peak:\s*([\d.]+)M')|ForEach-Object {[double]$_.Groups[1].Value}
    if($mainPeaks){$job.internalPeakMB=[math]::Round(($mainPeaks|Measure-Object -Maximum).Maximum,2)}
    if($cyclesPeaks){$job.cyclesPeakMB=[math]::Round(($cyclesPeaks|Measure-Object -Maximum).Maximum,2)}
    if(Test-Path -LiteralPath $job.resultPath){
      $render=Get-Content -LiteralPath $job.resultPath -Raw|ConvertFrom-Json
      $job.renderSeconds=$render.totalSeconds
      $missing=@($render.angles|Where-Object {-not (Test-Path -LiteralPath $_.path) -or (Get-Item -LiteralPath $_.path -ErrorAction SilentlyContinue).Length -le 0})
      $job.status=if($missing.Count -eq 0){'PASS'}else{'FAILED_OUTPUT_PNG_MISSING'}
    }else{$job.status='FAILED_RESULT_JSON_MISSING'}
  }
  $batchWall=($batchEnd-$batchStart).TotalSeconds
  $batchCpu=($Jobs|Measure-Object -Property cpuSeconds -Sum).Sum
  $batch=@{wallSeconds=[math]::Round($batchWall,3);processCpuSeconds=[math]::Round($batchCpu,3);cpuEquivalentCores=[math]::Round($batchCpu/[math]::Max(0.001,$batchWall),2);hostLogicalUtilizationPercent=[math]::Round(100*$batchCpu/[math]::Max(0.001,$batchWall*$logicalTotal),2);sampledCombinedPeakRSSMB=[math]::Round($batchPeakRSS,2);minimumFreeRAMMB=$(if([double]::IsPositiveInfinity($minFreeMB)){$null}else{[math]::Round($minFreeMB,1)});hostProcessorGroupAndNumaSamples=$hostSamples;workers=@($Jobs|ForEach-Object {@{label=$_.label;threads=$_.threads;angles=$_.angles;status=$_.status;exitCode=$_.exitCode;processCpuSeconds=$_.cpuSeconds;peakRSSMB=[math]::Round($_.individualPeakRSSMB,2);blenderPeakMB=$_.internalPeakMB;cyclesInternalPeakMB=$_.cyclesPeakMB;renderSeconds=$_.renderSeconds;resultFile=$_.resultPath;stdoutLog=$_.stdout;stderrLog=$_.stderr}})}
  return $batch
}

$rows=@()
$stopReason=$null
if($Mode -eq 'scaling'){
  $threadTrials=@(16,24,32,48,56,64,96,[int]$logicalTotal,16)
  try{
    foreach($threads in $threadTrials){
      $label=if($threads -eq 0){'auto'}elseif($threads -eq 16 -and @($rows|Where-Object {$_.threadsConfigured -eq 16}).Count -gt 0){'16-repeat'}else{"threads-$threads"}
      $folder=Join-Path 'scaling' $label
      Assert-RenderPreflight $label
      $job=Start-RenderJob $label $threads '0' $folder
      $batch=Wait-RenderJobs @($job)
      $worker=$batch.workers[0]
      $row=@{label=$label;status=$worker.status;exitCode=$worker.exitCode;threadsConfigured=$threads;threadMode=$(if($threads -eq 0){'AUTO'}else{'FIXED'});wallSeconds=$batch.wallSeconds;renderSeconds=$worker.renderSeconds;processCpuSeconds=$worker.processCpuSeconds;cpuEquivalentCores=$batch.cpuEquivalentCores;hostLogicalUtilizationPercent=$batch.hostLogicalUtilizationPercent;peakRSSMB=$worker.peakRSSMB;blenderPeakMB=$worker.blenderPeakMB;cyclesInternalPeakMB=$worker.cyclesInternalPeakMB;resultFile=$worker.resultFile;stdoutLog=$worker.stdoutLog;stderrLog=$worker.stderrLog;freeRAMMinimumMB=$batch.minimumFreeRAMMB}
      $rows+=$row
      Write-Output ($row|ConvertTo-Json -Compress)
      $progress=@{mode=$Mode;profile=$Profile;topology=$topology;status='IN_PROGRESS';completedTrials=$rows;updatedUtc=[DateTime]::UtcNow.ToString('o')}
      $progress|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $OutputRoot 'scaling-progress.json') -Encoding utf8
      if($worker.status -ne 'PASS' -or ($null -ne $worker.exitCode -and $worker.exitCode -ne 0)){throw "Benchmark trial failed: $label; inspect $($worker.stderrLog)"}
    }
  }catch{$stopReason=$_.Exception.Message}
  $report=@{mode=$Mode;profile=$Profile;topology=$topology;blender=$Blender;blend=$Blend;representativeAsset='YZ banana tree V3.1 banana tree (six independent leaves, thirteen fruit, explicit peduncle)';status=$(if($stopReason){'PARTIAL_OR_BLOCKED'}else{'COMPLETE'});stopReason=$stopReason;resultRows=$rows}
}elseif($Mode -eq 'batch'){
  $angles=@(0,45,90,135,180,225,270,315)
  Assert-RenderPreflight 'single-process batch'
  $single=Start-RenderJob 'single-16-thread' 16 ($angles -join ',') 'batch/single-process'
  $singleReport=Wait-RenderJobs @($single)
  $workers=@()
  Assert-RenderPreflight 'parallel batch'
  for($i=0;$i -lt $ParallelWorkers;$i++){$part=@($angles|Where-Object {($_/45)%$ParallelWorkers -eq $i});$workers+=Start-RenderJob "parallel-$i" $WorkerThreads ($part -join ',') "batch/parallel-worker-$i"}
  $parallelReport=Wait-RenderJobs $workers
  $report=@{mode=$Mode;profile=$Profile;topology=$topology;blender=$Blender;blend=$Blend;representativeAsset='YZ banana tree V3.1 actual pilot';singleProcess=$singleReport;parallelBatch=$parallelReport;requestedParallelWorkers=$ParallelWorkers;workerThreads=$WorkerThreads}
}else{
  Assert-RenderPreflight 'Master 4K batch'
  $job=Start-RenderJob 'master-4k-single-16-thread' 16 '0,90,180,270' 'master-4k'
  $batch=Wait-RenderJobs @($job)
  $worker=$batch.workers[0]
  $report=@{mode=$Mode;profile='master-4k';topology=$topology;blender=$Blender;blend=$Blend;representativeAsset='YZ banana tree V3.1 actual pilot';batch=$batch}
  if($worker.status -ne 'PASS'){throw "4K render batch failed; inspect $($worker.stderrLog)"}
}
$reportProfile=if($Mode -eq 'master'){'master-4k'}else{$Profile}
$reportPath=Join-Path $OutputRoot "$Mode-$reportProfile-report.json"
$report|ConvertTo-Json -Depth 8|Set-Content -LiteralPath $reportPath -Encoding utf8
Write-Output "report=$reportPath"
if($stopReason){Write-Warning "Benchmark stopped safely; partial evidence saved: $stopReason";exit 2}
