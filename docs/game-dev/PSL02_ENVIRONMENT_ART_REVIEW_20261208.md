# PSL-02 environment art review — 8 December 2026

## Scope

Review the environment assets that actually render in the isolated PSL-02 Tester, compare them at gameplay scale, and remake only a material that visibly weakens the scene. The current manifest contains 251 environment asset types. This test changes one: the repeating short-grass surface TER-01. Its prior ImageGen source and seamless derivative remain byte-for-byte in the master folders and are recorded under `previousCandidate` in the manifest.

## Finding and candidate

At 48 world pixels per repeat over a 40-pixel tile world, old TER-01 reads as a fairly flat green field. That contributes to the broad generic lawn in the actual gameplay screenshot. The new ImageGen master adds hand-painted tropical grass detail without flowers, shrubs, objects or perspective; those remain individually placed assets. A deterministic 64-pixel edge blend produces an RGB seamless derivative. Horizontal and vertical opposite-edge MAE are both zero. The 2×2 tile preview shows no visible join.

The optimized Tester replaces only its old TER-01 copy with the new version. It retains the same 48-pixel repeat and all other assets, character art, plot geometry, camera, controls, collision and gameplay. In the in-game comparison, texture detail is richer and the character, crops and props remain readable. The composition still contains broad open lawns; this grass replacement does not solve map layout or placement density by itself.

## Verification

- Manifest: still 251 asset types; TER-01 V2 source and candidate have SHA-256 `3f69c3af4aa139b6cab74c8effc8b352dd3e0ed83a2356ac2c6529c424d949bc` and `70e5b7fbba4fd937ff4355d4214ac959d05c278c8233c4a48bfac313f73c80c2`.
- Seam review: exact equality at horizontal and vertical edges after the CPU-only derivative step; no visible boundary in the 2×2 preview.
- Optimized Tester package: PASS; 60 individual images/materials, 100,976,666 source bytes and 2,304,474 runtime bytes.
- Browser smoke: PASS; 78 core checks, desktop crop loop, mobile portrait/landscape, 48/48 plots reachable, 0 console errors, 0 off-origin requests, 0 NPC actors.
- Visual approval: PENDING. This is a local isolated Tester candidate, not a canonical runtime promotion or deployment.

Screenshots and the full smoke report are in [`evidence/psl02-environment-art-20261208/`](evidence/psl02-environment-art-20261208/).

## Decision

Keep V2 in the isolated review package as the better-fit candidate. Do not replace the canonical game surface until owner approval. Continue the environment review by checking the other 59 assets in the actual Tester scene and assigning rejected candidates a specific placement or scale reason before generating replacements; avoid regenerating assets that already fit.
