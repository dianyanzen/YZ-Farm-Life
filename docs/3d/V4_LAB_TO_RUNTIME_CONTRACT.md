# V4 Lab-to-Runtime Contract

The project lab is the canonical candidate source. Docker is a reproducible runtime test built from that source. The Legacy runtime remains the comparison baseline until the candidate passes the applicable visual and gameplay gates.

## Ownership of each layer

| Layer | Location | Role | May replace Legacy? |
|---|---|---|---|
| Blender and Asset Worker source | `tools/asset-factory-v4/`, `tools/asset-worker-v2/`, and preserved V3.1 masters | Generate and validate editable masters, rigs, renders and metadata | No |
| Project lab candidate | `experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-factory-v4/` | Canonical sprites, manifests, runtime registry, evidence and candidate integrations | Only as an isolated Tester candidate |
| Docker Tester package | `YZ-V4-Docker-Package-*/` | Ephemeral build output generated from the project lab | No; it is disposable test output |
| Legacy runtime | `public/game/assets/` and the existing Phaser registry | Current gameplay baseline and fallback | Only per approved candidate and release gate |

## Required direction

1. Complete or repair the candidate in the project lab.
2. Validate the lab candidate using the asset, spatial and source-integrity contracts.
3. Build a Docker Tester package from the lab candidate and inspect the actual game.
4. Record defects and repair the lab source or metadata, preserving the best baseline.
5. Repeat the Docker check after each material repair.
6. Promote a candidate only after the applicable visual, gameplay, collision, regression and owner-approval gates are recorded.

The Docker package must never become a second source of truth. It is rebuilt from the lab and may be regenerated. A successful Docker build or screenshot does not grant permission to replace every Legacy asset.

## Current V4.1 status

Banana Tree V3.1 is the first complete lab-to-runtime pilot. The lab contains the preserved master, component motion masters, five 24-frame clips, native and supersampled sprites, manifests, spatial metadata and QA evidence. The isolated Docker Tester has exercised the shared React/Phaser renderer, desktop and mobile viewports, keyboard and touch movement, trunk collision and player depth ordering. Owner visual approval and broad Legacy replacement remain open. Other asset families remain inventory and fast-track candidates until their own lab/runtime evidence exists.

## Replacement rule

Legacy files are immutable during candidate work. A replacement candidate must retain the Legacy fallback, have a content hash and provenance record, use an explicit spatial contract, and be selectable or rollbackable in the isolated Tester. Production replacement requires a separately recorded approval and release check.
