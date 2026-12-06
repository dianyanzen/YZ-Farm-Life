# PR #21 NPC QA continuation

Restored 60 independent NPC QA exports from committed masters without source mutation or approval changes. Run `node scripts/game-assets/stage-npc-motion-candidates.mjs --rebuild-qa`, then `node scripts/game-assets/audit-npc-motion-candidates.mjs`. All 60 source/export hashes and pixel contracts passed on this checkout. Existing Canvas and Phaser complete-owner selectors passed their scoped tests.

New `node tests/game-npc-qa-route.mjs` invokes the actual transpiled route handler and verifies all 60 returned PNG hashes and no-store responses. Nonlocal requests, Vercel and disabled QA return 404. This is handler integration evidence, not HTTP server, browser, mobile or artistic approval. It requires reconstructed exports; temporary PNGs remain untracked.

Fidelity audit now exposes objective hash checks independently from visual decisions. All 21 registered candidate/review/original/runtime comparisons pass on PR #21. Strict fidelity still exits 1 with 21 pending visual decisions. Tests verify changed/missing references, runtime mismatch and absent manifest hashes are rejected. No visual decisions were fabricated.

Local gameplay QA uses existing flags YZ_A01_RUNTIME_QA=1, NEXT_PUBLIC_YZ_A01_RUNTIME_QA=1 and NEXT_PUBLIC_YZ_NPC_ATOMIC_QA=1 on localhost. Production registration remains unchanged. Browser comparison, desktop/mobile playback, genuine original-versus-candidate fidelity review, atomic production admission and A01 source corrections remain outstanding. No release claim, merge or deployment. Infrastructure work is suspended.
