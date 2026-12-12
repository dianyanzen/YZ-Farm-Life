# YZ Asset Worker V2 — source audit summary

Read-only inventory of local HD masters and Visual Master Reference V1/V2. The full per-file hashes, image dimensions, alpha bounds, duplicates, and decode errors are in `source-inventory.json`.

| Root | Files | Images | Size | Duplicate groups | Decode errors |
|---|---:|---:|---:|---:|---:|
| repo-hd-masters | 63 | 63 | 47.93 MiB | 0 | 0 |
| psl02-hd-production-master-candidates | 295 | 294 | 446.93 MiB | 0 | 0 |
| visual-master-reference-v1 | 8 | 6 | 10.53 MiB | 0 | 0 |
| visual-master-reference-v2 | 474 | 459 | 12.89 MiB | 2 | 0 |

## Pilot choice

`game-assets/masters/psl02/candidates/banana-01.png` — 1312×1199 RGBA, 1,251,101 bytes, SHA-256 `e80e06c9f2179a6fc05c2f1ba40e0d92883fd25923e66c94690d8bfa6f1b17ef`.

The 56×54 runtime sprite is retained as an identity comparison, and the 128×40 plant strip is excluded because it contains multiple growth stages. V2's 256×256 `yard-banana.png` remains a placement/style reference; it does not replace the fruiting HD master.

V2 contains two exact duplicate groups in its full local tree; the file-level inventory records their paths. No image decode errors were found in the scanned roots.
