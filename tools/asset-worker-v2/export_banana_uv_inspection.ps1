param(
  [string]$Blender='C:\app\Tools\Blender\blender-4.5.17-windows-x64\blender.exe',
  [string]$Blend='experiments\pasirluyu-hd-vertical-slice\tester-lab\lab\asset-worker-v2\banana-tree-v3-1\master\banana-tree-v3-1-master.blend',
  [string]$Script='tools\asset-worker-v2\export_v3_uv_inspection.py',
  [string]$Output='experiments\pasirluyu-hd-vertical-slice\tester-lab\lab\asset-worker-v2\banana-tree-v3-1\qa\uv-inspection.json'
)
$ErrorActionPreference='Stop'
$root=(Get-Location).Path
$Blender=[IO.Path]::GetFullPath($Blender)
$Blend=[IO.Path]::GetFullPath($Blend)
$Script=[IO.Path]::GetFullPath($Script)
$Output=[IO.Path]::GetFullPath($Output)
$freeGiB=[double](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB
$cpu=[double](Get-Counter '\Processor(_Total)\% Processor Time'|Select-Object -ExpandProperty CounterSamples|Select-Object -First 1 -ExpandProperty CookedValue)
if($freeGiB -lt 14 -or $cpu -ge 70){throw "Preflight held UV export: free RAM $freeGiB GiB, CPU $cpu%."}
$dir=Split-Path $Output -Parent
New-Item -ItemType Directory -Path $dir -Force|Out-Null
$stdout=Join-Path $dir 'uv-export.stdout.log'
$stderr=Join-Path $dir 'uv-export.stderr.log'
$argumentLine='--background "{0}" --threads 16 --python "{1}" -- --output "{2}"' -f $Blend,$Script,$Output
$process=Start-Process -FilePath $Blender -ArgumentList $argumentLine -PassThru -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr
try{$process.PriorityClass=[Diagnostics.ProcessPriorityClass]::BelowNormal}catch{}
$process.WaitForExit();$process.Refresh()
$text=Get-Content -LiteralPath $stdout -Raw -ErrorAction SilentlyContinue
$marker=$text -match 'Blender quit'
$status=if((Test-Path -LiteralPath $Output) -and $marker){'OUTPUT_CREATED_LOG_COMPLETION_EXITCODE_UNAVAILABLE'}else{'FAILED'}
$json=if(Test-Path $Output){Get-Content $Output -Raw|ConvertFrom-Json}else{$null}
$report=[ordered]@{status=$status;exitCode=$process.ExitCode;exitCodeCaptured=($null -ne $process.ExitCode);blenderQuitLogMarker=$marker;output=$Output;outputBytes=(Get-Item -LiteralPath $Output -ErrorAction SilentlyContinue).Length;meshObjects=$json.meshObjects;meshesWithUV=$json.meshesWithUV;uvOutOfBoundsLoopCount=$json.uvOutOfBoundsLoopCount;stdout=$stdout;stderr=$stderr;preflightAvailableRamGiB=$freeGiB;preflightTotalCpuPercent=$cpu;workerPriority='BelowNormal'}
$reportPath=[IO.Path]::ChangeExtension($Output,'.run-report.json')
$report|ConvertTo-Json -Depth 5|Set-Content -LiteralPath $reportPath -Encoding utf8
$report|ConvertTo-Json -Depth 5
if($status -eq 'FAILED'){throw "UV inspection export not completed; inspect $stderr"}
