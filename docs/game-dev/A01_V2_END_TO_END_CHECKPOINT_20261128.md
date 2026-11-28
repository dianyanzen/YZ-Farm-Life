# A01 v2.0 end-to-end migration checkpoint — 28 November 2026

## Status

**PARTIAL — not approved for runtime or release.** This checkpoint records verified repository state and release blockers. It does not approve candidate artwork, migrate live consumers, or claim QA/deployment completion.

## Repository state inspected

- GitHub `origin/main` is `f657426` at inspection. It does not contain the A01 v2 identity catalog or its master/runtime migration files.
- The working candidate branch is `fix/phase7-main-qa-windows-20261128`, now fast-forwarded to `origin/fix/phase7-main-qa-windows-20261128` (`3058e1b`). Its manifest and candidate assets are not merged to `main`.
- A separate `YZ-Farm-Life-work` checkout has unrelated uncommitted game, test, and asset-index changes. It was not modified.
- The project-local `tmp/right-01.png` was preserved and not committed. SHA-256: `D8E34A982F8679DF91899CFB8EFAC1BD9423A7F742BB65396B210F80702C590C`.

## Inventory and QA evidence

- Candidate manifest scope: 222 catalog entries (84 motion, 111 activity body, 16 activity props, 8 expressions, 2 portraits, 1 avatar). The 195 body frames are the 84 motion plus 111 activity-body entries; other records are not body frames.
- Latest candidate plan status: `DESIGN_DIRECTION_ACCEPTED_QA_PENDING`; 221 entries `NOT_STARTED`, 1 `GENERATED_LOCAL_IMPORT_PENDING` at last remote update. Candidate masters must not be treated as accepted artwork just because catalog rows exist.
- Remote candidate history contains 15 A01 identity-v2 master paths and 12 basic idle runtime files. The branch source manifest still references legacy runtime files in active consumers. Consumer inspection found `stage1.png` and `yanzen-gaits.png` sprite-sheet loading in `src/app/game/game-client.tsx` and `src/lib/game/phaser-world.ts`; only `qa-idle-${direction}` reads a standalone basic frame through `src/lib/game/yanzen-sprite.ts`. There is no evidence of full runtime replacement.
- Local `tmp/right-01.png` is a valid PNG, 1086×1448, with alpha bounds `[0,17..1071,1395]`, 331,086 partial-alpha pixels, and 1,105 fully opaque pixels. It is a high-resolution review candidate, not the contracted 24×32 runtime file. Runtime anchor, silhouette equivalence, colored-edge QA, fidelity approval, and export have not been recorded.
- No runtime source, asset master, or catalog file was changed by this checkpoint.

## Remaining work / release blockers

1. Complete individual visual/technical QA of all 15 candidate masters against the hash-bound accepted reference and identity; preserve source artwork and record revisions.
2. Produce, review, and export the missing 194 body frames plus the 16 independent props and any other manifest rows not actually present. Audit original candidate files rather than assuming availability from plan paths.
3. Complete runtime frame contract, attachment and animation metadata, unique hashes/ownership, and dual-renderer consumers; retain legacy assets until dependency and rollback checks pass.
4. Run the repository release gate from a clean checkout of one full candidate SHA on Server 7, then browser evidence on Canvas/Phaser and desktop/mobile, save compatibility, and existing test suite. None of these have been run for an end-to-end A01 v2 replacement.
5. Repository policy allows the existing Vercel staging project `yanzen-e-farmer-staging` only after QA, and requires mirrored release verification with Server 7. The user-mentioned `https://yanzen-fl.vercel.app/` is not the repository policy target; Docker target/project linkage and current deployment identity also require verification. No deployment was performed.

## Safe continuation

Keep the candidate isolated. Do not merge to `main`, change runtime assets, alter database/save state, or deploy until asset and runtime QA is complete and target release policy is reconciled. The local `tmp/right-01.png` remains untouched for owner review or later verified import.
