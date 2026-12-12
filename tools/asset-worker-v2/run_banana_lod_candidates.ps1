param(
  [string]$Blender='C:\app\Tools\Blender\blender-4.5.17-windows-x64\blender.exe',
  [string]$Blend='experiments\pasirluyu-hd-vertical-slice\tester-lab\lab\asset-worker-v2\banana-tree-v3-1\master\banana-tree-v3-1-master.blend',
  [string]$WorkerScript='tools\asset-worker-v2\reduce_banana_lod.py',
  [string]$Config='tools\asset-worker-v2\resource_scheduler_config.json',
  [string]$OutputRoot='experiments\pasirluyu-hd-vertical-slice\tester-lab\lab\asset-worker-v2\banana-tree-v3-1\optimization\candidates'
)
$ErrorActionPreference='Stop'
$root=(Get-Location).Path
$Blender=[IO.Path]::GetFullPath($Blender)
$Blend=[IO.Path]::GetFullPath($Blend)
$WorkerScript=[IO.Path]::GetFullPath($WorkerScript)
$Config=[IO.Path]::GetFullPath($Config)
$OutputRoot=[IO.Path]::GetFullPath($OutputRoot)
if(-not(Test-Path -LiteralPath $Blender)){throw "Blender not found: $Blender"}
if(-not(Test-Path -LiteralPath $Blend)){throw "Source blend not found: $Blend"}
$cfg=Get-Content -LiteralPath $Config -Raw|ConvertFrom-Json
New-Item -ItemType Directory -Path $OutputRoot -Force|Out-Null

function Get-Preflight {
  $ram=[double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB
  $counters=Get-Counter @('\NUMA Node Memory(0)\Available MBytes','\NUMA Node Memory(1)\Available MBytes','\Memory\Pages Input/sec','\Memory\Page Reads/sec','\Memory\Page Writes/sec','\Processor(_Total)\% Processor Time') -SampleInterval 1 -MaxSamples 1|Select-Object -ExpandProperty CounterSamples
  $nodes=@($counters|Where-Object {$_.Path -match 'numa node memory\((\d+)\)\\available mbytes'}|ForEach-Object {[double]$_.CookedValue})
  $paging=@{}
  foreach($c in $counters){
    if($c.Path -match '\\memory\\pages input/sec$'){$paging.input=[double]$c.CookedValue}
    elseif($c.Path -match '\\memory\\page reads/sec$'){$paging.reads=[double]$c.CookedValue}
    elseif($c.Path -match '\\memory\\page writes/sec$'){$paging.writes=[double]$c.CookedValue}
    elseif($c.Path -match '\\processor\(_total\)\\% processor time$'){$paging.cpu=[double]$c.CookedValue}
  }
  [pscustomobject]@{availableRamGiB=[math]::Round($ram,2);numaAvailableMiB=$nodes;minNumaAvailableMiB=$(if($nodes.Count){($nodes|Measure-Object -Minimum).Minimum}else{$null});pagesInputPerSecond=$paging.input;pageReadsPerSecond=$paging.reads;pageWritesPerSecond=$paging.writes;totalCpuPercent=$paging.cpu}
}

function Assert-Preflight([string]$Tier){
  $s=Get-Preflight
  if($s.availableRamGiB -lt [double]$cfg.minAvailableRamGiB){throw "HOLD ${Tier}: available RAM $($s.availableRamGiB) GiB < configured threshold."}
  if($null -eq $s.minNumaAvailableMiB -or $s.minNumaAvailableMiB -lt ([double]$cfg.minNumaAvailableGiBPerNode*1024)){throw "HOLD ${Tier}: NUMA available below configured threshold: $($s.numaAvailableMiB -join ',') MiB."}
  if($s.totalCpuPercent -ge [double]$cfg.holdLaunchAtCpuPercent){throw "HOLD ${Tier}: host CPU $($s.totalCpuPercent)% exceeds configured threshold."}
  if($s.pagesInputPerSecond -ge [double]$cfg.holdLaunchAtPagesInputPerSecond -or $s.pageReadsPerSecond -ge [double]$cfg.holdLaunchAtPageReadsPerSecond -or $s.pageWritesPerSecond -ge [double]$cfg.holdLaunchAtPageWritesPerSecond){throw "HOLD ${Tier}: paging activity exceeds configured threshold."}
  return $s
}

$tiers=@(
  @{name='optimized-master-30-60k';ratio=0.20;low=30000;high=60000},
  @{name='lod0-10-20k';ratio=0.067;low=10000;high=20000},
  @{name='lod1-3-8k';ratio=0.025;low=3000;high=8000},
  @{name='lod2-0.5-2k-ratio-0045';ratio=0.0045;low=500;high=2000}
)
$rows=@()
foreach($tier in $tiers){
  $base=Join-Path $OutputRoot $tier.name
  New-Item -ItemType Directory -Path $base -Force|Out-Null
  $blendOut=Join-Path $base "banana-tree-$($tier.name).blend"
  $glbOut=Join-Path $base "banana-tree-$($tier.name).glb"
  $manifest=Join-Path $base 'manifest.json'
  if((Test-Path -LiteralPath $manifest) -and (Test-Path -LiteralPath $blendOut) -and (Test-Path -LiteralPath $glbOut)){Write-Output "PRESERVED_EXISTING_CANDIDATE $($tier.name)";continue}
  $pre=Assert-Preflight $tier.name
  $stdout=Join-Path $base 'stdout.log'
  $stderr=Join-Path $base 'stderr.log'
  $argline='--background "{0}" --threads {1} --python "{2}" -- --tier "{3}" --ratio {4} --target-low {5} --target-high {6} --output-blend "{7}" --output-glb "{8}" --manifest "{9}"' -f $Blend,[int]$cfg.defaultThreads,$WorkerScript,$tier.name,$tier.ratio,$tier.low,$tier.high,$blendOut,$glbOut,$manifest
  $started=[DateTime]::UtcNow
  $sw=[Diagnostics.Stopwatch]::StartNew()
  $p=Start-Process -FilePath $Blender -ArgumentList $argline -PassThru -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  try{$p.PriorityClass=[Diagnostics.ProcessPriorityClass]::BelowNormal}catch{}
  $peak=0.0;$minRam=$pre.availableRamGiB;$minNuma=$pre.minNumaAvailableMiB;$cancelReason=$null
  while(-not $p.HasExited){
    Start-Sleep -Seconds 3
    try{$proc=Get-Process -Id $p.Id -ErrorAction Stop;$peak=[math]::Max($peak,$proc.WorkingSet64/1MB)}catch{}
    $now=Get-Preflight
    $minRam=[math]::Min($minRam,$now.availableRamGiB)
    if($null -ne $now.minNumaAvailableMiB){$minNuma=[math]::Min($minNuma,$now.minNumaAvailableMiB)}
    if($now.availableRamGiB -lt [double]$cfg.hardFloorAvailableRamGiB -or $now.minNumaAvailableMiB -lt ([double]$cfg.hardFloorNumaAvailableGiBPerNode*1024) -or $now.pagesInputPerSecond -ge [double]$cfg.hardPagesInputPerSecond -or $now.pageWritesPerSecond -ge [double]$cfg.hardPageWritesPerSecond){
      $cancelReason="Configured hard resource floor reached; only this tracked Blender PID ($($p.Id)) was cancelled."
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
      break
    }
  }
  $p.WaitForExit();$sw.Stop();$p.Refresh()
  $exitCode=$p.ExitCode
  $stdoutText=Get-Content -LiteralPath $stdout -Raw -ErrorAction SilentlyContinue
  $completeMarker=$stdoutText -match 'Blender quit'
  $outputsPresent=(Test-Path -LiteralPath $manifest) -and (Test-Path -LiteralPath $blendOut) -and (Test-Path -LiteralPath $glbOut)
  $status=if($cancelReason){'CANCELLED_RESOURCE_FLOOR'}elseif($outputsPresent -and $exitCode -eq 0){'GENERATED_CANDIDATE'}elseif($outputsPresent -and $null -eq $exitCode -and $completeMarker){'GENERATED_CANDIDATE_EXITCODE_UNAVAILABLE'}else{'FAILED'}
  $row=[ordered]@{tier=$tier.name;ratio=$tier.ratio;status=$status;exitCode=$exitCode;exitCodeCaptured=($null -ne $exitCode);blenderQuitLogMarker=$completeMarker;pid=$p.Id;startUtc=$started.ToString('o');wallSeconds=[math]::Round($sw.Elapsed.TotalSeconds,3);sampledPeakRssMB=[math]::Round($peak,2);minimumAvailableRamGiB=$minRam;minimumNumaAvailableMiB=$minNuma;preflight=$pre;cancelReason=$cancelReason;manifest=$manifest;stdout=$stdout;stderr=$stderr}
  $rows+=[pscustomobject]$row
  $rows|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $OutputRoot 'lod-generation-report.json') -Encoding utf8
  Write-Output ($row|ConvertTo-Json -Compress)
  if($cancelReason){throw "Stopped LOD generation at $($tier.name): $cancelReason"}
  if($status -eq 'FAILED'){throw "Blender LOD generation did not produce all output artifacts; see $stderr"}
}
