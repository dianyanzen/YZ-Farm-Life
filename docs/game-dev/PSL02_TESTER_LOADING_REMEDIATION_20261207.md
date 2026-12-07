# PSL-02 Tester Loading Remediation — 7 December 2026

## Findings

The isolated HD V2 Tester package downloaded its candidate assets in sequence by group and did not report readiness until all 128 A01 frames, 22 environment parts, and 10 living assets had been fetched, verified, and decoded. The lab also scanned every decoded frame and living master pixel-by-pixel to rediscover alpha bounds on each load. The living masters total about 13.3 MB compressed; retaining their full decoded rasters required roughly 63 MB before renderer overhead.

## Changes

- The packaged Tester now reports `PLAYER_READY` before candidate downloads. Its dummy world and controls remain usable while candidate assets load. It advances through Indonesian loading statuses and reports `TESTER_READY` only after every pinned candidate passes validation.
- A01 frame integrity still uses the pinned SHA-256 and dimensions. The redundant runtime alpha scan was removed; reviewed bounds remain recorded in the candidate manifest and were measured offline.
- Living PNG masters retain their exact bytes, Git blob checks, PNG header checks, dimensions, and individual files. Runtime decoding uses high-quality `createImageBitmap` downsampling to at most 2× the declared visible world dimensions. Pinned silhouette bounds from `WORLD_V2.md` are transformed to match the decoded bitmap.
- Browser smoke now moves the player while background candidate loading is delayed, waits for the complete ready marker, then resets the dummy state before its existing movement and collision checks.

## Verification and limits

- Inline HTML JavaScript syntax check: PASS.
- Direct mobile Chromium smoke against the lab source: core checks 69 PASS; 48 farm plots reachable; 19/19 footprints clear; 0 overlaps; keyboard movement PASS; all 10 living candidates passed their pinned blob/header/dimension checks and decoded to reduced bitmaps; browser errors 0.
- The exact frozen-package smoke is blocked by a mismatch between the checked-in 157-file inventory and the immutable Tester deployment `dpl_DVZMWrRKcEGU9Sb3ncR4JSL3z8pZ` (source SHA `5877a9b12618c741e2b4c5ead5aa09755414f466`). Only 25 files could be fetched with matching hashes; all 128 pinned A01 frame URLs returned 404, and the root index, lab index, frame manifest, and PSL-02 HTML did not match their inventory hashes. The package smoke correctly stopped at its exact-file gate. No new Tester deployment was made.
- Master PNGs and production save/state code were not changed. No database, authentication, external API, or player data is used by the lab.
