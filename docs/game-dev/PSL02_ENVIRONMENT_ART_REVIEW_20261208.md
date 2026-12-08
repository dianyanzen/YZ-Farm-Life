# PSL-02 Environment Art Review — 8 December 2026

## Scope

Reviewed the actual isolated PSL-02 Tester scene at desktop and mobile scale. Reworked two environment visuals in place: the repeating grass surface TER-01 and the 48 plot soil-bed presentation. The environment candidate manifest now contains 252 types (251 existing plus the new FRM-21 bed-rim candidate). This is still a partial review; the other in-scene candidates need individual fit and scale review before any production approval.

## Changes and art direction

- **TER-01 grass V2:** the old field read as flat and generic. The new native ImageGen master adds painterly short tropical grass while avoiding flowers and props baked into the repeat. A deterministic 64-pixel edge blend produced a seamless RGB runtime derivative. Both opposing edges compare exactly equal; the 2×2 tile preview has no visible seam. Original V1 source and derivative remain preserved in the master folders.
- **FRM-21 bed rim V2:** the actual game showed 48 plain brown squares with little separation. An initial orange-heavy frame was rendered and rejected after the in-game review. V2 uses a lower-saturation natural brown earthen ridge with a transparent center, one 20×20 world-pixel overlay per existing plot. It sits above dry/wet soil and under the existing crop sprite, so irrigation states, crop stages, coordinates, collision and interaction behavior remain intact. The V1 source is preserved as `previousCandidate` in the manifest.
- **Placement observation:** these changes make the ground and plot layout read more clearly. The overall scene still has broad open lawn and needs deliberate vegetation/yard composition work; material polish alone does not solve sparse placement.

## Upper canopy and vegetation-only borders

- Added a continuous upper forest edge using 19 alternating existing `shade-west` and `tree1` candidates, with 32 staggered understory plants. The eastern dry edge now has 31 plants arranged in clustered groups; the existing west-bank planting remains on its collision-aware path with 14 plants. No ordinary scenery sprites were added over the west embankment face.
- Added two partial `shade-west` canopy overhangs beyond the east map boundary, so the edge feels wooded without placing their trunks on playable tiles.
- The home-side crop garden has a review-only bamboo fence on its north edge (8 HOM-15 segments) and west edge (6 rotated segments). East and south remain open. The fence uses the existing ImageGen master `HOM-15`; the master is still an unapproved candidate and this integration is limited to the isolated Tester scene.
- These are review-scene anchors only. Authored gameplay objects, geography, routes, plot access, and collision behavior are unchanged. The placement checks report 128 scenery anchors; the 12 separately tracked additions have no unsafe anchors.
- The new desktop evidence is framed to show both the upper canopy and east vegetation edge. Review [the border screenshot](evidence/psl02-environment-art-20261208/forest-border-v2-desktop.png), [the garden fence screenshot](evidence/psl02-environment-art-20261208/home-garden-fence-v1-desktop.png), and [the browser evaluation](evidence/psl02-environment-art-20261208/vegetation-fence-v1-evaluation.json).
- The optimized anonymous Tester build and browser evaluation passed: 78 core checks; desktop and mobile pass; all 48 plots reachable; 0 console errors, external requests, or NPCs. The forest placement checks confirm the 19-tree canopy, 32 understory anchors, 31 east-edge plants, and unchanged gameplay collision.

## Verification

- Manifest: 252 environment types; TER-01 V2 master SHA-256 `3f69c3af4aa139b6cab74c8effc8b352dd3e0ed83a2356ac2c6529c424d949bc`; TER-01 seamless runtime SHA-256 `70e5b7fbba4fd937ff4355d4214ac959d05c278c8233c4a48bfac313f73c80c2`.
- FRM-21 V2 master and runtime source SHA-256 `2f0cae291be3644124320707ab5f32e29a7fb803f28af4b47d0d2a3a98903342`; source is native RGBA 1254×1254, alpha bounds `[148,164,1103,1100]`, and the center opening is transparent.
- Optimized Tester: **PASS** on source commit `eadf0940ff62f70bd0b40b9f2ce46a6f795e81dc`; 61 runtime assets (52 object PNGs and 9 surface materials), 101,552,841 source bytes to 2,315,181 runtime bytes.
- Browser evaluation: **PASS**; 78 core checks, desktop and mobile portrait/landscape, all 48 plot cells reachable, soil overlays verified, 0 console errors, 0 off-origin requests, and 0 NPC actors.
- Screenshots: [desktop](evidence/psl02-environment-art-20261208/bed-rim-v2-desktop.png), [mobile](evidence/psl02-environment-art-20261208/bed-rim-v2-mobile.png), [browser report](evidence/psl02-environment-art-20261208/bed-rim-v2-evaluation.json).

## Status

All changes remain isolated to the PSL-02 Tester candidate. No canonical runtime was changed, merged or deployed. The brown V2 rim, grass V2, and forest-border placement remain candidates; owner visual approval is still pending. Continue reviewing the next highest-impact environment placements in the actual scene and keep artwork isolated until approval and applicable gates pass.

## Camera and fence scale correction — later 8 December checkpoint

The earlier HOM-15 north fence / six-rotated-segment west fence preview is superseded. In-game review found the rails visually slanted and the fence too large for the actual rendered character. The renderer uses a 20 px tile and draws the A01 visible sprite at `BODY / 2` (29 px), while 58 px is the actor reference/collision diameter. See [`PSL02_CAMERA_SCALE_REMEDIATION_20261208.md`](PSL02_CAMERA_SCALE_REMEDIATION_20261208.md) and the `fence-calibrated-v6` evidence. The current candidate manifest has 256 assets; this remains isolated Tester work and visual approval is pending.
