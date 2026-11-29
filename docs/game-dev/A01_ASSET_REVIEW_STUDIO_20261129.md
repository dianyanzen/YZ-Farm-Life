# A01 Asset Review Studio — candidate workflow (29 November 2026)

Status: IMPLEMENTED CANDIDATE; browser and checkout QA pending. Extends existing local developer-only Asset Studio; no public route, database or deployment change. Branch based on codex/issue5-engineering-20261129.

## Open
From a clean checkout of the candidate branch, use Node 24 and existing dependencies:
```sh
npm ci
node scripts/game-assets/asset-studio.mjs
```
Open the printed 127.0.0.1 URL on that same machine, then select "A01 v2 — Review kandidat, animasi dan ekspor keputusan". Do not bind to LAN/public or deploy this internal server. Existing gallery and Motion Laboratory remain available.

## Review
- Queue comes from the active identity plan, consumables plan, production intake and current master batches, not stale legacy frame hashes. At baseline: 185 motion/body, 12 item states, 15 masters and 16 legacy props (228 review entries); historical rejected attempts remain visible. Avatar conditional/no consumer is excluded.
- Select action/direction or item/master group; inspect full independent image, reference and legacy (whole image, never cutting); step/play through group at selectable FPS. Preview is panel-fit source artwork, NOT normalized world-pixel or actual gameplay animation. Check target scale, hand sockets, pivots, temporal continuity and occupancy in a subsequent technical/runtime QA pass.
- Record accept visual / revise / reject with mandatory specific notes. Decisions are in-memory drafts only, with asset ID, path, actual SHA-256 and reference hashes. Export JSON before closing; import restores only matching current hashes and reference identities. No write endpoint; do not claim a draft equals verified owner approval or fidelity PASS. An in-app checklist is not individual approval.
- Missing/mismatched or ambiguous candidate and unavailable required reference block positive review. The server verifies bytes served for review against the startup snapshot; restart if files change. Old attempts retained; do not remove provenance.
- After owner actually reviews files, Codex must verify reviewer identity/evidence, rehash at checkout, reconcile visual-reviews schema with fidelity records, address failures, and obtain applicable approvals. Export is not a promotion command. Do not set runtimeApproved automatically.

## Acceptance / next actions
1. Run `npm run test:game:studio` on checkout with browser. Existing gallery and motion tests plus A01 projection, mismatch/ambiguous retry, read-only routes, image load and draft export/import tests. Do not weaken existing tests.
2. Validate actual 228 file/reference rows and report blocked/missing; inspect Sleep-2 v02 and full/partial/empty coffee at real runtime size. Coffee partial previously visually ambiguous; candidate staged is not passed.
3. Extend preview to actual normalized independent exports with same body reference scale and anchors; no stretch or crop, no runtime publication until approved. Test transition/attachment in Canvas and Phaser. Continue all independent engineering on active issue #5.
4. Review desktop/mobile, accessibility and performance (source images large); use local isolated checkout. No paid services. Do not add candidate masters to public or expose original photos.
5. Before any merge to main or deployment, follow AGENTS.md and deployment policy; `npm run qa:check` is not equivalent to release gate. Keep existing legacy runtime and saves until all applicable gates pass.

Evidence from ChatGPT: actual catalog metadata projected using injected hash/preview fixtures (228 rows, four rejected historical attempts, correct Sleep-2 v02 selection, hash mismatch blocked). This is metadata/logic test, not binary SHA verification or Playwright execution. Full checkout, browser, game and release tests NOT RUN here.
# Bukti QA checkout PR #6

- `npm run test:game:studio` lulus pada head PR `56094ff` sebelum perubahan lanjutan, dan lulus kembali setelah perluasan uji.
- Browser mendekode 327 PNG unik dari 228 entri (185 body/motion, 12 item, 15 master, 16 prop). Respons PNG diuji terhadap SHA-256 snapshot Studio; seluruh kandidat memenuhi pemeriksaan integritas.
- Reviewer menampilkan kanvas ukuran target, zoom piksel, frame sebelumnya, onion skin, skala tetap per urutan, dan overlay anchor/socket yang tersedia di metadata. Socket yang belum dikalibrasi ditampilkan sebagai belum tersedia.
- Pemeriksaan struktural ini belum menyelesaikan penilaian artistik per frame, pengukuran skala anatomi, kalibrasi soket, atau integrasi renderer. Sleep-2 dan ketiga state Kopi Hitam tetap memerlukan peninjauan kontinuitas pada ukuran target.
- Angka 132 frame hilang berasal dari slot runtime legacy pada galeri umum. Antrean kandidat A01 diverifikasi secara terpisah.

