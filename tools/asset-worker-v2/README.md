# YZ Asset Worker V2 — local CPU pipeline

This pilot reconstructs `PSL02-BANANA-01` from the tracked `banana-01.png` master. It uses Blender's Python API and Cycles CPU locally. It has no Meshy, CUDA, network, or paid AI dependency. Source PNGs are read-only inputs; outputs stay in the isolated Tester Lab candidate area.

## Validated workstation

- Blender 4.5.17 LTS: `C:\app\Tools\Blender\blender-4.5.17-windows-x64\blender.exe`
- Host Python requires Pillow; `benchmark.py` also requires psutil.
- Blender scene explicitly selects Cycles CPU. The `.blend` embeds the unchanged source texture.

## Build and render

From the repository root in PowerShell:

```powershell
$blender = 'C:\app\Tools\Blender\blender-4.5.17-windows-x64\blender.exe'
$asset = 'experiments\pasirluyu-hd-vertical-slice\tester-lab\lab\asset-worker-v2\banana-tree'
& $blender --background --factory-startup --python tools\asset-worker-v2\build_banana_tree.py -- `
  --source game-assets\masters\psl02\candidates\banana-01.png --output-dir $asset
& $blender --background "$asset\banana-tree-v2-master.blend" --python tools\asset-worker-v2\render_profile.py -- `
  --profile runtime-hd --angles 0,45,90,135,180,225,270,315 --source-front-only `
  --output-dir "$asset\renders\runtime-hd" --threads 4
```

`render_profile.py` supports `preview` (512², 32 samples, denoise off), `runtime-hd` (1024², 64 samples, denoise on), and `master-4k` (4096², 128 samples, denoise on). A profile can be overridden with `--samples`, `--resolution`, `--threads`, or `--denoise`.

`--source-front-only` uses the curved source relief alone at 0° to avoid front-view double foliage, then renders independent 3D meshes at the seven oblique angles. The saved BLEND and GLB contain the complete source relief plus volume meshes for pseudostem, petioles, leaves, fruits, and blossom.

## Audit, benchmark, QA

```powershell
python tools\asset-worker-v2\audit_inventory.py --repo-root .
python tools\asset-worker-v2\benchmark.py
python tools\asset-worker-v2\make_qa_artifacts.py
& $blender --background --factory-startup --python tools\asset-worker-v2\validate_glb.py -- `
  --glb "$asset\banana-tree-v2-master.glb"
```

The inventory script scans local master and Visual Master V1/V2 trees without changing them. Thread scaling uses the same 512², 32-sample volumetric view at 1, 2, 4, 8, 16, and 28 threads; denoising is compared on/off at four threads. The benchmark also renders a 4096²/128-sample denoised Master frame. It records render/process times, process CPU time, and sampled peak RSS. The QA generator checks the eight PNGs, source hash, transparency, and GLB 2 structure, and writes the comparison sheet and report.

## Tester-only status

The viewer lives at `experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-worker-v2/banana-tree/`. The landing page links to it as an isolated candidate. The production sprite and Production runtime are untouched. The geometric side/back views remain subject to visual art-direction approval; passing technical QA does not approve release or deployment.
