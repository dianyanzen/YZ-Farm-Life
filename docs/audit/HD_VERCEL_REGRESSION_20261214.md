# HD Vercel regression checkpoint — 14 December 2026

## Verified preview build

- Tested commit: `9e03ffb1f2d854a0f8747458d21ca796fbffac9f`.
- Preview project: `yanzen-fl-tester`; deployment `dpl_5yVs9dwEmUEirYGhJRKfQ98anPg9`.
- PASS: typecheck, NPC separation (69 legacy ID collisions quarantined), Stage 1, atlas, scene asset checks and game-life regression (pipeline progressed beyond this test).
- FAIL: follow-up quest client integration, `tests/game-followup-quests.mjs:133`: the expected `inspectFollowUpProp(game,context.propId)` transition is absent from the current player client. Do not remove this gate simply to obtain a green build.
- The private canonical roster asset check was skipped in CI. Runtime roster health and authenticated play remain unverified.

## Code review: actual deployment blockers

- `src/app/game/hd-world-frame.tsx`: HdRuntimeAction does not include quest-prop actions. The current HD message handler therefore has no verified path to follow-up prop inspection.
- `src/app/game/game-client.tsx`: followUpTalk exists in the dialogue UI, but inspectFollowUpProp is not called. Shared quest model tests are distinct from end-to-end HD interaction.
- `src/app/game/page.tsx`: hdMotionQa requires QA Docker mode and !process.env.VERCEL. In the HD client, actual walkable home/shed entry and resident interaction are gated by hdMotionQa. The non-QA home/shed path opens a sleep/storage UI instead. The successful Docker room evidence does not establish parity with Vercel.
- Preserve private roster enforcement, server authentication, asset approval, HD-only routing, shared save mechanics, and release gates. Do not turn on the Docker QA flag in a public deployment.

## Next engineering gates

1. Admit approved HD room and resident assets for the preview runtime through a separate release capability from Docker motion QA; no blanket bypass.
2. Wire approved HD quest props and location access to the canonical state transition, validating active quest, target, adjacency and location; ensure unavailable locations cannot offer impossible quest progress.
3. Validate authenticated interaction, save/reload, no duplicate rewards, desktop/mobile and retired route behavior in Docker and Vercel preview.
4. Verify roster-health for the exact deployed revision; run the full build without skipping tests. Production remains unchanged until the relevant review and release gates pass.

This note records a read-only runtime diagnosis. It does not approve any asset, enable any location, change gameplay, or declare the candidate ready.
