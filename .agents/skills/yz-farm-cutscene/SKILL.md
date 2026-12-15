---
name: yz-farm-cutscene
description: Produce YZ Farm Life cinematic cutscenes from two canonical keyframes, owner-produced video, quality review, MP4 import, gameplay unlock and YZ Phone replay.
---

# YZ Farm Life cinematic production

Use for start/end keyframes, cutscene video, Kenangan replay and gameplay integration. Read AGENTS.md, `docs/game-dev/CUTSCENE_PRODUCTION_STANDARD.md`, `docs/game-dev/ACTIVE_NPC_PORTRAIT_STANDARD.md` and Humanizer. This is developer guidance; game dialogue, narrative and subtitles remain Indonesian. Follow the current deployment policy, not historical staging aliases.

Use [dual-frame-and-flow.md](templates/dual-frame-and-flow.md) for the three separate prompts.

## Responsibilities

The editor audits quests and maps, verifies canonical identities, prepares the storyboard, produces independent start/end reference images, writes the Google Flow/Veo prompt, inspects the owner's uploaded video, processes the file without degrading quality, integrates assets, and tests the runtime. The owner generates the video from the two approved reference frames using the selected model's supported input method.

Use the owner's final video as the primary source. Do not substitute CSS/Remotion output or claim it is the owner's video. Additional video generation requires a request.

## Current A01 identity

Read the **A01 cinematic identity lock — 15 December 2026** in `docs/game-dev/CUTSCENE_PRODUCTION_STANDARD.md` before generating any new A01 frame. Use the pinned black-pangsi front and side references, preserving face, hair, batik on right hip, satchel on left hip and tarumpah sandals. Do not reuse the V2 vest/boots outfit or legacy portrait as a face override. Existing dialogue portraits and historical video remain intact. HD Sungai geometry is blocked at the recorded checkpoint; no production-ready sluice frames until verified.

## Keyframe contract

1. The start frame shows the state before the action, including characters, location, props, mechanism and camera. Full bodies, footing and hand placement must make physical sense.
2. The end frame shows the result. Preserve geography, identities, props and camera direction except for explained movement. Cause and effect must be visible.
3. Produce two separate images, not a collage. Target 16:9, ideally 1920×1080 or the generator's supported maximum. Both frames must have identical dimensions and aspect ratio.
4. Establish the start-frame contract before generating the end frame. Do not rely on video generation to reinvent faces, tools, routes or mechanics.
5. Record `startState`, `endState`, `camera`, `characterReferences`, `environmentReferences`, `physicalContinuity`, `visualStyle` and `audioIntent` in the production manifest. Export PNG/JPG without text, UI, watermarks or logos.
6. Historical Yanzen references: `public/game/assets/characters/yanzen-gaits.png` and `public/game/assets/portraits/A01.png`; `public/game/assets/portraits/bandung/professions/work-A03.png` is Ryan, not Yanzen. Verify the currently approved reference before a new production. The original map and actual gameplay screenshots govern geography. The 15 December owner decision governs new/revised A01 cinematics; do not automatically replace already approved media or dialogue portraits.
7. Match quest and time state; do not depict a closed gate at the end of a quest that has established flowing water.

## Historical example: Pintu Air Pasirluyu (vest-era, not a new identity reference)

The documented river scene contains two adjacent wooden gates, stone pillars, two screw shafts, an operating wheel on the right, steps, a dry inspection platform and water flowing from the rear upstream side to the front downstream side. Preserve gate count, flow and footing. In the original scene, Yanzen wears a cream collared shirt, dark vest and trousers, boots and slightly tousled dark hair.

The start frame shows Yanzen standing securely on the right platform, hands ready to turn the connected wheel, with the gates closed or about to open and a small water flow. The end frame shows the plausible final gate positions after the last turn, strong flow through the openings, consistent afternoon lighting and both shoes visible. Preserve face, outfit, wheel, pillars and geography. The original cinematic style is high-quality 2D anime where selected by the owner.

The accepted 22 November 2026 clip was documented as `public/game/assets/cutscenes/sluice-gate.mp4`, 10 seconds, H.264/AAC, 910×512, 30 fps. The continuity JPGs `.../frames/sluice-start.jpg` (about 0.2 s) and `.../frames/sluice-end.jpg` (about 9.6 s) were extracted from the final owner video. They were not independently generated preproduction frames. For new scenes, create the two reference images before the owner produces video.

## Video admission

- Audit the final MP4 with `ffprobe`: codec, dimensions, frame rate, duration, audio and checksum. Preserve the original; compression or streaming variants must be authorized and must not degrade it.
- Target 16:9, 24–30 fps, H.264 yuv420p with AAC (audio optional), 8–12 seconds per shot where appropriate and native HD quality. Do not silently reduce to 320×180 or 10 fps.
- Inspect start, quarter, midpoint, three-quarter and end timestamps. Review anatomy, shoes, wheel/screw geometry, flow direction, gate count, transitions, flicker and character consistency.
- Derive posters, replay artwork and key art from the actual scene. Record provenance and checksum in `game-assets/cinematics/<slug>/manifest.json`.
- Import into `public/game/assets/cutscenes/<slug>.mp4`; preserve the historic sluice-gate URL. Update catalog and QA. Do not restore an obsolete render automatically during build.
- Phaser handles gameplay triggers. React video controls playback, pause, skip, audio, fullscreen and completion reporting. Replay or skip must not modify saves, money, affinity, rewards or quests.
- YZ Phone → Kenangan uses `hasSluiceMemory` in `src/lib/game/model.ts` and preserves old saves. Use mobile-first posters/details, large separate subtitles if needed, muted autoplay and `playsInline` for Safari.
- If the original MP4 is unavailable, allow an automatically completing, skippable illustration using the two authentic continuity frames and an explicit label that it is not video. Do not trap the player in retry errors or misrepresent the fallback.
- Remotion is optional for editing; it is not a prerequisite for owner-produced video.

## Historical media regression (23 November 2026)

The original 6,199,340-byte MP4 was not then present as a Git blob, although posters and frames were. A build-time download for a preview did not establish permanent import. Verify the current file and checksum before claiming permanent availability.

`src/app/game/sluice-cutscene.tsx` was documented to play the MP4 when available and crossfade the final continuity frames on load error, with the player label `Ilustrasi dua frame · video asli belum tersedia`. Preserve that Indonesian example. The illustration is not a replacement video or approved final art.

Do not introduce blocking retry modals. Include `tests/game-cutscene-fallback.mjs` in `npm run test:game`; after aspect, phase or copy changes run `node tests/game-cutscene-viewport-ui.mjs`. `npm run cutscene:verify` checks permanent original MP4 admission; failure due to a missing MP4 does not authorize fabricated video.

## New mission workflow

1. Inspect quest/runtime, map, two or three canonical character frames and requested style. Report reference confidence and factual uncertainty; do not invent geography.
2. Create `FRAME_AWAL.png` and `FRAME_AKHIR.png` separately with consistent identity, style and geography. Review anatomy and physical continuity with the owner.
3. Provide a start-to-end video prompt, usually 8–12 seconds or the supported model limit, including character/environment motion, camera, audio and no morphing.
4. Receive the owner's final video; audit visual content, metadata and SHA. Do not substitute another file without approval.
5. Import video and actual posters/frames, register the manifest, bind a stable cutscene ID to mission event and replay. Unlocks derive from game state, not playback alone.
6. Run metadata/checksum checks, `npm run test:game`, `npm run typecheck`, relevant mobile browser QA and authorized target verification. Do not claim real-device testing from CI.
7. Remove unused legacy runtime artifacts or obsolete restoration automation only after dependency verification; preserve accurate manifests and approved sources.

## Viewport contract (22 November 2026)

- Cutscenes are children of `.yzg-viewport` using `absolute; inset:0`, not fixed browser-wide overlays.
- Preserve the native video aspect ratio. The 910×512 clip uses `aspect-ratio:910/512; object-fit:contain`; do not crop or re-encode to force 16:9.
- Subtitles and controls stay below video inside the world viewport. Use `ResizeObserver` for available space and prevent collisions with tools, D-pad, YZ Phone or running controls.
- During playback, `.yzg-controls` and `.yzg-touch` are `inert`. Short mobile landscape may temporarily hide unnecessary controls; restore them after playback.
- Optional fullscreen expands the game page voluntarily, not `video.webkitEnterFullscreen` on iPhone Safari.
- Review 390×844, 393×852, 844×390, 1280×800 and 1440×900 (or equivalent) with geometry evidence: video, captions and controls fully inside the world viewport, no panel collisions.
- Run `node tests/game-cutscene-viewport-ui.mjs` after CSS/component changes. Chromium simulation does not replace real Safari testing.

## Completion

Require two validated, reproducible keyframes for new scenes, the owner's intact final video in GitHub and actual gameplay/replay use, no obsolete automatic replacements, working poster/Kenangan/skip/audio/fullscreen, compatible saves and quests, mobile UI, catalog and game tests. Verify any authorized deployed candidate against its exact SHA under the current deployment policy. Documentation-only work does not deploy.
