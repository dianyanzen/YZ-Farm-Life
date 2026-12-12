# PSL-02 Project Lab → Runtime Progress

Status: **ACTIVE QA CANDIDATE; NOT A LEGACY REPLACEMENT**.

The project lab is the canonical source for new candidates. The isolated Docker package is regenerated from that lab and is the runtime proof surface. The current production/Legacy files remain unchanged.

## Verified in this cycle

- The Banana Tree V3.1 candidate is staged in `experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/asset-factory-v4/` with its source-preserving motion clips, manifests and evidence.
- The Docker package was rebuilt from the lab at commit `17533a6e7cd527cb81dc08fef43ba5c793991eda` and mounted read-only at `http://127.0.0.1:3013`.
- Desktop and mobile captures saw two animated banana instances, two registry pilot instances, no browser errors, no failed requests, no outbound requests and no clipped controls.
- The gameplay walkthrough passed the scoped field/home/shed/farming/irrigation route, banana collision/depth checks and browser-local save/reload check. It does not test production authentication or real saves.
- The first additional HD Lab candidate, `FRM-09-seedling-nursery`, replaced only the isolated `pot-berbunga` visual at its measured runtime anchor; desktop/mobile capture and the same walkthrough passed. Its Legacy fallback remains available.
- `ASSET_INTEGRATION_MATRIX.json` records 251 historical master candidates, 245 owners and the three lab-to-runtime candidates currently evidenced in this cycle.

## What is not complete

- No owner visual approval has been recorded.
- FRM-09 nursery scale/continuity still needs owner visual review; its runtime admission is not a production replacement.
- Banana 90° foliage and 180° fruit occlusion remain visual-review items.
- The two static registry pilots are intentionally the existing Legacy bytes; they prove the generic Lab registry path, not visual improvement.
- The remaining 248 intake candidates do not yet have measured runtime size/ground-anchor contracts and Docker visual evidence.
- No Production asset, Legacy manifest or Official/Tester Vercel endpoint was changed.

## Next execution order

1. Repair and review the Banana candidate in the Lab, then rerun the same Docker capture and walkthrough.
2. Admit the next exact-owner candidate only after its Lab manifest contains scale, anchor, collision, depth, provenance and source hash.
3. Build Docker from the Lab, run desktop/mobile gameplay and visual regression, and record defects against the Lab source.
4. Promote only individually approved candidates with a retained Legacy fallback and rollback record. A full-library replacement is a sequence of these per-asset gates, not a bulk file swap.
