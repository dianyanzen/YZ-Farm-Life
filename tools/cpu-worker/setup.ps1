param(
    [Parameter(Mandatory=$true)][string]$Base,
    [switch]$SkipBlender
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$Base = (Resolve-Path $Base).Path
if ($Base -eq $root -or $Base.StartsWith($root.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Toolchain directory must be outside repository.' }
$original = Join-Path $Base 'YZ-Asset-Worker-Venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $original -PathType Leaf)) { throw 'Existing Python worker not found.' }
$os = Get-CimInstance Win32_OperatingSystem
if ($os.FreePhysicalMemory -lt (12 * 1MB)) { throw 'Free RAM below 12 GiB; do not stop existing services. Retry when sufficient memory is available.' }
$homeDir = Join-Path $Base 'YZ-CPU-Toolchain'
New-Item -ItemType Directory -Path $homeDir -Force | Out-Null
$run = Join-Path $homeDir ('setup-' + [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $run | Out-Null
$envDir = Join-Path $run 'image-qa-venv'
$summary = [ordered]@{ schemaVersion=1; imageQA='NOT_RUN'; blenderCPU='NOT_RUN'; blenderStage='NOT_RUN'; originalWorker='UNCHANGED_BY_INSTALLER'; releaseApproval='NOT_GRANTED' }
function Save-Result {
    $summary | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $run 'summary.json') -Encoding UTF8
}
function Check-Native([string]$label) {
    if ($LASTEXITCODE -ne 0) { throw "$label failed: $LASTEXITCODE" }
}
$oldProgress = $ProgressPreference
$ProgressPreference = 'SilentlyContinue'
try {
    Write-Host '=== CPU IMAGE QA: isolated environment ==='
    & $original -I -m venv $envDir
    Check-Native 'venv creation'
    $py = Join-Path $envDir 'Scripts\python.exe'
    & $py -I -m pip --isolated install --disable-pip-version-check --index-url https://pypi.org/simple --only-binary=:all: 'numpy==2.2.6' 'opencv-python-headless==4.12.0.88' 'scikit-image==0.25.2'
    Check-Native 'CPU packages'
    & $py -I -m pip check
    Check-Native 'pip check'
    $probe = Join-Path $run 'image-probe.py'
    @'
import numpy as np
import cv2
import skimage
from skimage.metrics import structural_similarity
cv2.setNumThreads(2)
a=np.zeros((32,32),dtype=np.uint8)
a[8:24,8:24]=255
b=a.copy()
b[8,8]=0
assert cv2.countNonZero(a)==256
assert structural_similarity(a,a,data_range=255)==1.0
assert structural_similarity(a,b,data_range=255)<1.0
assert cv2.imencode(".png",a)[0]
print("IMAGE_QA=PASS", cv2.__version__, skimage.__version__, np.__version__)
'@ | Set-Content -LiteralPath $probe -Encoding UTF8
    & $py -I $probe
    Check-Native 'image functional smoke'
    & $py -I -m pip freeze | Set-Content -LiteralPath (Join-Path $run 'image-qa-resolved.txt') -Encoding UTF8
    Check-Native 'pip freeze'
    $summary.imageQA='PASS'
} catch {
    $summary.imageQA='FAIL'
    Write-Warning 'Image QA setup failed. Existing worker was not upgraded or removed; inspect local console.'
}
Save-Result
if (-not $SkipBlender) {
    try {
        $summary.blenderStage='RAM_PREFLIGHT'
        if ((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory -lt (12 * 1MB)) { throw 'Insufficient free RAM for Blender probe.' }
        Write-Host '=== BLENDER PORTABLE CPU PROBE ==='
        $version='5.2.4'
        $zipName="blender-$version-windows-x64.zip"
        $uri='https://download.blender.org/release/Blender5.2/'
        $zip=Join-Path $run $zipName
        $summary.blenderStage='CHECKSUM_DOWNLOAD'
        $checks=Invoke-WebRequest -Uri ($uri+"blender-$version.sha256") -UseBasicParsing -TimeoutSec 120
        $summary.blenderStage='CHECKSUM_PARSE'
        $checksumText=if ($checks.Content -is [byte[]]) { [Text.Encoding]::UTF8.GetString($checks.Content) } else { [string]$checks.Content }
        $matches=@($checksumText -split '\r?\n' | Where-Object { $_ -match ('^[0-9a-fA-F]{64}\s+\*?'+[regex]::Escape($zipName)+'\s*$') })
        if ($matches.Count -ne 1) { throw 'Official checksum not found uniquely.' }
        $expected=($matches[0] -split '\s+')[0].ToLowerInvariant()
        $summary.blenderStage='ARCHIVE_DOWNLOAD'
        Invoke-WebRequest -Uri ($uri+$zipName) -OutFile $zip -UseBasicParsing -TimeoutSec 1800
        $summary.blenderStage='ARCHIVE_HASH'
        if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) { throw 'Blender archive checksum mismatch.' }
        $extract=Join-Path $run 'blender'
        $summary.blenderStage='EXTRACTION'
        Expand-Archive -LiteralPath $zip -DestinationPath $extract
        $exes=@(Get-ChildItem -LiteralPath $extract -Filter blender.exe -File -Recurse)
        if ($exes.Count -ne 1) { throw 'Unexpected Blender package contents.' }
        $exe=$exes[0].FullName
        # A dedicated portable config plus explicit config/cache env avoids user settings.
        New-Item -ItemType Directory -Path (Join-Path $exes[0].DirectoryName 'portable') -Force | Out-Null
        $render=Join-Path $run 'blender-probe.png'
        $probe=Join-Path $run 'blender-probe.py'
        @'
import bpy, os
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=1
scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED'
scene.render.threads=8
scene.render.resolution_x=64
scene.render.resolution_y=64
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=os.environ['YZ_CPU_PROBE_PNG']
bpy.ops.render.render(write_still=True)
assert os.path.isfile(scene.render.filepath)
print('BLENDER_CPU_PROBE_PASS')
'@ | Set-Content -LiteralPath $probe -Encoding UTF8
        $oldProbe=$env:YZ_CPU_PROBE_PNG
        $env:YZ_CPU_PROBE_PNG=$render
        try {
            $log=Join-Path $run 'blender.stdout.local.log'
            $err=Join-Path $run 'blender.stderr.local.log'
            $argsList=@('--background','--factory-startup','--disable-autoexec','--threads','8','--python-exit-code','1','--python',('"{0}"' -f $probe))
            $summary.blenderStage='CPU_RENDER'
            $process=Start-Process -FilePath $exe -ArgumentList $argsList -WorkingDirectory $run -RedirectStandardOutput $log -RedirectStandardError $err -PassThru
            try { $process.PriorityClass='BelowNormal' } catch {}
            if (-not $process.WaitForExit(180000)) { $process.Kill(); $process.WaitForExit(); throw 'Blender CPU probe timed out.' }
            if ($process.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $render -PathType Leaf) -or -not (Select-String -LiteralPath $log -SimpleMatch 'BLENDER_CPU_PROBE_PASS' -Quiet)) { throw 'Native Blender CPU probe failed.' }
            $summary.blenderStage='PNG_VALIDATION'
            if ($summary.imageQA -ne 'PASS') { throw 'Cannot verify Blender PNG because image QA failed.' }
            $verify=Join-Path $run 'verify-render.py'
            @'
import sys,cv2
im=cv2.imread(sys.argv[1],cv2.IMREAD_UNCHANGED)
assert im is not None and im.shape==(64,64,4)
assert im[:,:,3].min()==0 and im[:,:,3].max()>0
print("BLENDER_PNG=PASS")
'@ | Set-Content -LiteralPath $verify -Encoding UTF8
            & $py -I $verify $render
            Check-Native 'Blender output validation'
            $summary.blenderCPU='PASS'
            $summary.blenderStage='COMPLETE'
        } finally { $env:YZ_CPU_PROBE_PNG=$oldProbe }
    } catch {
        $summary.blenderCPU='BLOCKED'
        $_ | Out-String | Set-Content -LiteralPath (Join-Path $run 'blender-error.local.log') -Encoding UTF8
        Write-Warning ('Blender failed at ' + $summary.blenderStage + '; see local error log.')
        Write-Warning 'Blender is not yet validated. Retain the existing software renderer; do not install GPU drivers or modify services. Details stay local.'
    }
}
$ProgressPreference=$oldProgress
Save-Result
Write-Host "IMAGE_QA=$($summary.imageQA)"
Write-Host "BLENDER_CPU=$($summary.blenderCPU)"
Write-Host "BLENDER_STAGE=$($summary.blenderStage)"
Write-Host "LOCAL_REPORT=$run"
if ($summary.imageQA -ne 'PASS') { throw 'CPU image QA setup incomplete.' }
