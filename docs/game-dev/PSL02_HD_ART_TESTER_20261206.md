# PSL-02 native HD art Tester pilot — 6 December 2026

Tested revision: `7394d3fd01e9692d98bbed367d848244b835088e`. Source artwork baseline: `953e41c786b038cce809b75b13d020d68e720e2a`; clean banana and mango masters from `b4b14db8ca8402e4fcaecb964b1eb29c3b3793f3`. Isolated Tester only. No Official, database, gameplay schema, collision, geography or save changes.

## Implementation and reproducible QA

- Plan: `game-assets/candidates/environments/psl02/tester-integration-plan.json`, 24 independent owner-specific masters.
- Overlay: `scripts/deploy/psl02-native-art-overlay.mjs`, reversible in the existing gameplay menu; baseline fallback on load failure.
- Assembly: `scripts/deploy/build-psl02-hd-art-tester.mjs`. Run from a clean checkout of the tested revision with the repository's locked sharp 0.35.5 and Playwright 1.64.1 dependencies and a compatible installed Chromium: `node scripts/deploy/build-psl02-hd-art-tester.mjs <new external directory>`. Optional `YZ_QA_TOOLS` points to an isolated tools directory and `CHROMIUM_PATH` to an installed executable. No credentials or automatic deployment.
- Vercel CPU sandbox run completed SCOPED_BROWSER_QA_PASS on the exact revision: 24 masters verified, resized without cropping to at most 256 or 512 px, 3,087,716 bytes, 498-file static package, preserved 69 core checks, 19/19 original footprints clear, 48/48 plots, 13/13 targets, 814 reachable tiles. Desktop and mobile browser passed farming, navigation, artwork loading/drawing, zero page errors and zero external requests; mobile rotation passed. The script produces five browser screenshots and an allowlisted JSON summary.
- Reviewed desktop screenshot: the overlay loads, but the starting zone still looks sparse, with visibly inconsistent legacy building and terrain styles. Art direction, scale, anchor and density remain review candidates. Static animals are not animated or functional wildlife. Physical device and performance benchmark are not run.
- Do not admit the remaining master batch indiscriminately. Resolve component ownership, placements, terrain seams and scale zone by zone. Preserve the old Tester deployment for rollback. No owner visual approval or Official release approval.
- First staged deployment `dpl_GNCcLkQNdbLwjVmaG1FDRTzMhc1w` failed because the Vercel build host lacked Chromium's `libnspr4.so`. Second attempt `dpl_HkPi9UsKSG1vkjoiCTm7BuYpBu7s` uses pinned build-only portable Chromium 158.0.0, repeats the full scoped QA, and targets the existing Tester project only. At this checkpoint it is BUILDING; no stable alias change has been performed. Verify anonymous routes and exact revision before any alias change.

## Verified Tester deployment

- The second staged build completed `SCOPED_BROWSER_QA_PASS` and `TESTER_CANDIDATE_BUILD_PASS` for tested revision `7394d3fd01e9692d98bbed367d848244b835088e` using build-only portable Chromium. Vercel deployment `dpl_HkPi9UsKSG1vkjoiCTm7BuYpBu7s` READY.
- Anonymous remote smoke passed six pages, all 24 native PNG SHA-256 hashes and dimensions, five screenshots, existing prototype ZIP hash, summary revision, and same-origin CSP. Existing Tester alias was reassigned from `dpl_J6R9rpU2hF3bv3wn7x8zM4eWdEfQ` to the verified candidate; stable-domain anonymous smoke passed. The previous deployment is retained for rollback.
- Play: https://yanzen-fl-tester.vercel.app/lab/psl02/ — visual review: https://yanzen-fl-tester.vercel.app/lab/psl02-review/ — QA: https://yanzen-fl-tester.vercel.app/lab/psl02-review/summary.json. No changes to main, Official, Docker, or Supabase. Visual approval remains pending; 24 selected masters, not the entire inventory. Documentation commits are not deployed runtime revisions.
