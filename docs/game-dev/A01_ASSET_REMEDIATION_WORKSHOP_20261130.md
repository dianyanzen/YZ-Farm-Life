# TMP — A01 Asset Remediation Workshop

Issue #10 / draft PR #12. Baseline a61d18770618b1c4e4403fea03deca870ef110eb. Work one independent PNG at a time. Tracker only: no artwork approval, runtime change or deployment. Follow [existing TMP intake](../../tmp/README.md) on main, reconcile uploads into QA branch before tests; never merge blindly. [Canonical queue](../../docs/game-dev/a01-motion-sitting-correction-queue-20261130.json).

## Scope

185 body/motion and 12 item candidate slots are represented in intake metadata, not approved. This 88-slot subset: 14 KEEP, 1 POLISH, 10 REAUTHOR, 63 REVIEW_REQUIRED; 25 height failures; minimum issue union 32. Latest [Walking plan](../../docs/game-dev/a01-walking-correction-plan-20261130.json): 24/24 normalized pixel contract PASS, 7 provisional phase references, 9 review, 7 proposed reauthor after phase mapping, 1 polish (up/04 source alpha residue confirmed); zero approved cycles. These refine the original queue, not additional independent failures. Four sitting blobs exist; rebuild derived indices rather than automatically regenerate artwork.

## First job — Basic down/02

- Asset ID: motion:A01/basic/down/frame-02.
- [Current candidate](../../game-assets/candidates/characters/A01-v2/individual/c65bc7e573620a5a83b7f230-v01.png), blob ebd8851ee651910354604c4a82d8fd539362ebd5.
- [Front master](../../game-assets/masters/characters/A01/identity-v2/body-front.png), [down/00](../../game-assets/candidates/characters/A01-v2/individual/a086e7a4d3b8db1982229944-v01.png), [down/01](../../game-assets/candidates/characters/A01-v2/individual/5841c6fabbb03f0c1c96e7ed-v03.png).
- Prior height 29px PASS but gait FAIL: repeated left anatomical leading foot. New candidate must lead with anatomical right foot (viewer left), left arm forward, preserve canonical clothes, satchel, proportions. Exact master bytes BLOCKED via connector; recover master and compare before drawing. No mirroring, stretching, cropping, sheet, props or background.
- Proposed filename tmp/A01-basic-down-02-r01.png. Source 1086×1448 RGBA, fixed scale 29/1407, runtime 24×32, anchor [12,30], alpha >50, dynamic gate 28–33px (prefer 28–29px for comparable Basic posture).
- Full checkout preflight: `node scripts/game-assets/preflight-a01-basic-replacement.mjs motion:A01/basic/down/frame-02 tmp/A01-basic-down-02-r01.png`. After technical and visual checks: `npm run assets:a01:stage-frame -- motion:A01/basic/down/frame-02 tmp/A01-basic-down-02-r01.png`. Regenerate normalized manifest and indices, rerun strict gates and dual-renderer playback. Preserve originals. Basic/Walk preflight is not a validator for other actions.

## Evidence per revision

Record slot, baseline SHA, old/new blob and SHA-256, alpha bounds, canvas, pivot, comparison with master and adjacent poses, technical output, fidelity, sequence and Canvas/Phaser desktop/mobile results, owner approval. Independent PASS/FAIL/BLOCKED/NOT RUN. No runtime promotion or Vercel before required gates. Docker QA allowed per AGENTS.md. Technical PASS and KEEP do not mean final approval. No fresh PNG checks or runtime tests performed by this inventory checkpoint.

## Individual inventory (88)

Provisional workshop order, not blanket regeneration. All classifications below are from canonical queue; Walking dispositions refined in linked plan.

| # | Asset ID | Decision | Height px | Current source |
|---:|---|---|---:|---|
| 1 | `motion:A01/basic/down/frame-02` | REAUTHOR | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/c65bc7e573620a5a83b7f230-v01.png) |
| 2 | `motion:A01/basic/right/frame-02` | REAUTHOR | 27 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/0843fd9f1901f4a764439e7a-v01.png) |
| 3 | `motion:A01/basic/up/frame-02` | REAUTHOR | 27 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/bf4effacecd86c2c95f314d5-v01.png) |
| 4 | `motion:A01/basic/up/frame-01` | REVIEW_REQUIRED | 28 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/5c75defd81468dbe62fd8bf9-v01.png) |
| 5 | `motion:A01/walk/up/frame-04` | POLISH | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/d481815ce51448253dde49e1-v01.png) |
| 6 | `motion:A01/weight/up-left/frame-00` | REAUTHOR | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/1a7e2c6d3b505b55dbe03fe1-v01.png) |
| 7 | `motion:A01/weight/up-left/frame-01` | REAUTHOR | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/01a2f852d0aa0dd47ac09f20-v01.png) |
| 8 | `motion:A01/weight/up-left/frame-02` | REAUTHOR | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/e5ff8b48a74d1b55b3584f0a-v01.png) |
| 9 | `motion:A01/weight/up-right/frame-00` | REAUTHOR | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/62c2d9c58401ccbb3c9804df-v01.png) |
| 10 | `motion:A01/weight/up-right/frame-01` | REAUTHOR | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/4f5b6f8992e8700b10aed77e-v01.png) |
| 11 | `motion:A01/weight/up-right/frame-02` | REAUTHOR | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/8240279e5ac424bc2dea7cf0-v01.png) |
| 12 | `motion:A01/weight/up/frame-02` | REAUTHOR | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/9e30bacc64d133b6876a5c2d-v01.png) |
| 13 | `motion:A01/run/left/frame-00` | REVIEW_REQUIRED | 25 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/7a211ffc70dbe264c9db1223-v01.png) |
| 14 | `motion:A01/run/left/frame-01` | REVIEW_REQUIRED | 27 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/7d8bfd8fe8446849c0a70435-v01.png) |
| 15 | `motion:A01/run/left/frame-02` | REVIEW_REQUIRED | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/ee4e196e48d582e57c5c39f5-v01.png) |
| 16 | `motion:A01/run/left/frame-03` | REVIEW_REQUIRED | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/fa1fb1010e3137845f8cb897-v01.png) |
| 17 | `motion:A01/run/left/frame-04` | REVIEW_REQUIRED | 25 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/b456985b211a14e5e1b3406a-v01.png) |
| 18 | `motion:A01/run/left/frame-05` | REVIEW_REQUIRED | 27 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/69324d7b62d2bfec2a380cbc-v01.png) |
| 19 | `motion:A01/run/right/frame-00` | REVIEW_REQUIRED | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/886c2914e1509e9d5567c572-v01.png) |
| 20 | `motion:A01/run/right/frame-01` | REVIEW_REQUIRED | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/f9bc4e0367ed4759ca4da77c-v01.png) |
| 21 | `motion:A01/run/right/frame-02` | REVIEW_REQUIRED | 27 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/60138cb424ec2cef0ddde00f-v01.png) |
| 22 | `motion:A01/run/right/frame-03` | REVIEW_REQUIRED | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/6868a81fe57ed464c15550ea-v01.png) |
| 23 | `motion:A01/run/right/frame-04` | REVIEW_REQUIRED | 25 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/f94c14ddc968fd6fe0f304d6-v01.png) |
| 24 | `motion:A01/run/right/frame-05` | REVIEW_REQUIRED | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/a49db4c5514f7b69ee383ca4-v01.png) |
| 25 | `motion:A01/run/up/frame-01` | REVIEW_REQUIRED | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/c8b3752b98bf3a9b2f25ebc9-v01.png) |
| 26 | `motion:A01/weight/down-left/frame-02` | REVIEW_REQUIRED | 27 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/06741ea35fdcaa6b53ce572c-v01.png) |
| 27 | `motion:A01/weight/down/frame-00` | REVIEW_REQUIRED | 27 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/cfa84f2717d03ad5a552f378-v01.png) |
| 28 | `motion:A01/weight/down/frame-01` | REVIEW_REQUIRED | 27 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/f40d454705a992f699c3fd3d-v01.png) |
| 29 | `motion:A01/weight/down/frame-02` | REVIEW_REQUIRED | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/1db421f14d2986b23234b7b0-v01.png) |
| 30 | `motion:A01/weight/left/frame-00` | REVIEW_REQUIRED | 27 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/de113a3d63fe085ca0abdd41-v01.png) |
| 31 | `motion:A01/weight/left/frame-02` | REVIEW_REQUIRED | 27 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/9a1db8f9255f25b5c6aa750b-v01.png) |
| 32 | `motion:A01/weight/right/frame-02` | REVIEW_REQUIRED | 26 FAIL | [PNG](../../game-assets/candidates/characters/A01-v2/individual/1f0b8209aaf4bee82c96a249-v01.png) |
| 33 | `A01-sit-1` | REVIEW_REQUIRED | — | [PNG](../../game-assets/candidates/characters/A01-v2/individual/4d54a626e44d03dceeb5fd1b-v02.png) |
| 34 | `A01-sit-2` | REVIEW_REQUIRED | — | [PNG](../../game-assets/candidates/characters/A01-v2/individual/24bb47afd5c4e15d274e5684-v02.png) |
| 35 | `A01-sit-3` | REVIEW_REQUIRED | — | [PNG](../../game-assets/candidates/characters/A01-v2/individual/4fc8488deca9508d598148f3-v02.png) |
| 36 | `A01-sit-4` | REVIEW_REQUIRED | — | [PNG](../../game-assets/candidates/characters/A01-v2/individual/3cd7f55d0311ad2c56620426-v02.png) |
| 37 | `motion:A01/basic/left/frame-00` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/6f74daf82e4a36fdc0721cde-v01.png) |
| 38 | `motion:A01/basic/left/frame-02` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/39d96ffc1ace1fde3effa165-v01.png) |
| 39 | `motion:A01/basic/right/frame-00` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/df3a8748b755db12237d1fe2-v01.png) |
| 40 | `motion:A01/basic/up/frame-00` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/469e70bebf74a10e9fd8ec41-v01.png) |
| 41 | `motion:A01/run/down/frame-00` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/2e96e7f723b93d1de5c7d116-v01.png) |
| 42 | `motion:A01/run/down/frame-01` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/63f4f7dd29ccb612bf93723c-v01.png) |
| 43 | `motion:A01/run/down/frame-02` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/16b9db2f57815c025053aeda-v01.png) |
| 44 | `motion:A01/run/down/frame-03` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/b9e82493651121e7cdadac9e-v01.png) |
| 45 | `motion:A01/run/down/frame-04` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/eb4cc35eb7b895e474c40905-v01.png) |
| 46 | `motion:A01/run/down/frame-05` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/eb9c1b9f0d970f49498eadc5-v01.png) |
| 47 | `motion:A01/run/up/frame-00` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/7881de2bfeaa01dec4b4907a-v01.png) |
| 48 | `motion:A01/run/up/frame-02` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/f7d6e00c2455802d1f4b5365-v01.png) |
| 49 | `motion:A01/run/up/frame-03` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/e93860b335c5f227dd13e742-v01.png) |
| 50 | `motion:A01/run/up/frame-04` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/9b321b5fb6947b56ba6ae372-v01.png) |
| 51 | `motion:A01/run/up/frame-05` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/73cd2fca0e244a8ad66bd50a-v01.png) |
| 52 | `motion:A01/walk/down/frame-00` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/bef581d44d36d6463c323652-v01.png) |
| 53 | `motion:A01/walk/down/frame-01` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/cbfbeada9b96e6377914ccb0-v01.png) |
| 54 | `motion:A01/walk/down/frame-02` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/207fc260cdfe30e746ef1c3e-v01.png) |
| 55 | `motion:A01/walk/down/frame-03` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/f514528bcba11a83aeb5f3a1-v01.png) |
| 56 | `motion:A01/walk/down/frame-04` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/4485c6b0a3eec6616626e73f-v01.png) |
| 57 | `motion:A01/walk/down/frame-05` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/b39f65bbd6df3eb4a574cf48-v01.png) |
| 58 | `motion:A01/walk/left/frame-00` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/e0bff42e3531e1d1b72baa11-v01.png) |
| 59 | `motion:A01/walk/left/frame-01` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/95382f8d13f39c1f1b5afa90-v01.png) |
| 60 | `motion:A01/walk/left/frame-02` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/12319a8d97bc6244481a01ca-v01.png) |
| 61 | `motion:A01/walk/left/frame-03` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/187f4c05d6f23f3210956c7b-v01.png) |
| 62 | `motion:A01/walk/left/frame-04` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/5d9af7fe748f75c615760e1b-v01.png) |
| 63 | `motion:A01/walk/left/frame-05` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/59ca8ed5467f33f0d246d0fd-v01.png) |
| 64 | `motion:A01/walk/right/frame-00` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/2e11aab926e2b5ddcf3e145f-v01.png) |
| 65 | `motion:A01/walk/right/frame-01` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/68e04dbc255e84bc179327c7-v01.png) |
| 66 | `motion:A01/walk/right/frame-02` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/f4255c3f0dd7ec142748274b-v01.png) |
| 67 | `motion:A01/walk/right/frame-03` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/6aa0b8d693d510d0f129b0a3-v01.png) |
| 68 | `motion:A01/walk/right/frame-04` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/4075adc90e2e13c54c9a2c5d-v01.png) |
| 69 | `motion:A01/walk/right/frame-05` | REVIEW_REQUIRED | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/4e85928095af455f93d00d3c-v01.png) |
| 70 | `motion:A01/walk/up/frame-00` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/7d3a68dc2e469a3d3e144c39-v01.png) |
| 71 | `motion:A01/walk/up/frame-01` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/a39bd2d85ba58b116f5f144a-v01.png) |
| 72 | `motion:A01/walk/up/frame-02` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/34b197613b56af2e9b8bb6ae-v01.png) |
| 73 | `motion:A01/walk/up/frame-03` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/d7b8a04630daf2e9b709ed80-v01.png) |
| 74 | `motion:A01/walk/up/frame-05` | REVIEW_REQUIRED | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/20c26a6c7b18f7482f1c4837-v01.png) |
| 75 | `motion:A01/basic/down/frame-00` | KEEP | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/a086e7a4d3b8db1982229944-v01.png) |
| 76 | `motion:A01/basic/down/frame-01` | KEEP | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/5841c6fabbb03f0c1c96e7ed-v03.png) |
| 77 | `motion:A01/basic/left/frame-01` | KEEP | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/2757dcd29c0ce62f78eab42d-v01.png) |
| 78 | `motion:A01/basic/right/frame-01` | KEEP | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/cd786144b4e5056fc40db424-v01.png) |
| 79 | `motion:A01/weight/down-left/frame-00` | KEEP | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/e2ae1532955d042cd0ffd48c-v01.png) |
| 80 | `motion:A01/weight/down-left/frame-01` | KEEP | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/a6ce0adbfb0f711bad838402-v01.png) |
| 81 | `motion:A01/weight/down-right/frame-00` | KEEP | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/df146274867d052d79c0693e-v01.png) |
| 82 | `motion:A01/weight/down-right/frame-01` | KEEP | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/cee41fa6dc062ce0d6938916-v01.png) |
| 83 | `motion:A01/weight/down-right/frame-02` | KEEP | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/813607bfb2be0de770d2e1fe-v01.png) |
| 84 | `motion:A01/weight/left/frame-01` | KEEP | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/89bb517dc32e8edf9cd0e2e6-v01.png) |
| 85 | `motion:A01/weight/right/frame-00` | KEEP | 28 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/2b34ac06e7ab035d856808e3-v01.png) |
| 86 | `motion:A01/weight/right/frame-01` | KEEP | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/3d42cc3a3c5f86c73798d6c6-v01.png) |
| 87 | `motion:A01/weight/up/frame-00` | KEEP | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/b76ea97b4cf7a0f9bc150129-v01.png) |
| 88 | `motion:A01/weight/up/frame-01` | KEEP | 29 | [PNG](../../game-assets/candidates/characters/A01-v2/individual/765e77dd5e57aa549f2e7334-v01.png) |

## Remaining scope

97 activity bodies (faucet 12, fish 12, harvest 13, hoe 13, seed 13, water 13, take 12, sleep 3, eat 5, drink 5), plus 12 consumption item states (bala-bala, nasi-tutug, kopi-hitam, teh-hangat, 3 each). Audit before declaring defects. Other project asset domains are outside this snapshot; no global completion claim.
