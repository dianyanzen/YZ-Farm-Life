# A01 individual motion normalization — 29 November 2026

Status: QA CANDIDATE ONLY. 84/84 source PNGs individually decoded, CRC and zlib checksum checked, exported with one fixed scale 29/1407 and same-owner source provenance. 84 unique Git blobs, 12 basic 24x32 and 72 walk/run/weight 32x40. 84 independent files outside public; originals and existing runtime untouched. No crop, mirror, packing, per-frame scale adjustment, or approval. Source SHA256 metadata from intake; Git blob identity verified on each fetch.

| Motion | Exported | Per-frame pixel checks pass | Height blocked |
|---|---:|---:|---:|
| basic | 12 | 9 | 3 |
| walk | 24 | 24 | 0 |
| run | 24 | 11 | 13 |
| weight | 24 | 15 | 9 |

Manifest: game-assets/catalog/yanzen-a01-normalized-motion-qa.json. The 25 height exceptions need anatomical/pose review, especially side running and launch/brake. A natural crouched pose can have a shorter visible silhouette; do not stretch or silently relax the production contract. Review with original, then fix artwork or establish separately approved pose-specific anatomical evidence and gate. Cross-batch visible-pixel duplicate audit, owner visual review, actual production strict and browser QA NOT RUN. No production paths or runtime flags changed. Remaining NPC, portrait and atlas tasks remain blocked by missing independent artwork. Existing gates unchanged.

## Stored asset readback verification

All 84 committed PNGs fetched again from GitHub at 0c0cf0ec97dcbcb90abd34c841695a761f0720cd. PNG decoding, exact production `inspectMotionPixels`, bbox and error classification matched the manifest for every frame. All 84 normalized visible fingerprints are distinct (FNV-1a 32-bit + dimensions; not cryptographic). Rebuilt asset index from actual Git tree matches all 3421 media entries. This supersedes the earlier statement that cross-batch duplicate checks were not run, for these 84 candidate exports only. Actual production `assets:motion:strict`, atomic strict, browser tests and visual owner approval remain pending. The 25 height exceptions remain blocked.
