---
name: yz-farm-quality-review
description: Review changes to YZ Farm Life gameplay, UI, assets, save/auth, or release readiness; inspect regression risks and actual QA evidence before merging. Not for routine copy edits alone.
---

# YZ Farm Life quality review

1. Read AGENTS.md and compare against the correct base. Confirm the game repository, not the separate agricultural application. Select the relevant domain skill and trace actual runtime consumers.
2. For artwork, inspect original-versus-candidate evidence according to `docs/game-dev/ASSET_FIDELITY_STANDARD.md`. Standalone inspection and technical admission do not establish fidelity or runtime approval. Review affected invariants: canonical NPC identities, individual assets, scale and pivot, Canvas/Phaser collision and interactions, mobile/keyboard input, quest reward idempotency, existing saves, ownership/RLS, secrets and the player/developer content boundary.
3. Use specialist reviewers only when available and useful. Request severity, file or symbol, impact, reproduction/evidence and missing tests. Reviewers do not edit or deploy.
4. Run relevant tests from package.json and AGENTS.md. For release work follow `docs/DEPLOYMENT_POLICY.md`. Mark unavailable runtime or Server 7 checks NOT RUN. Never invent results or alter tests to conceal failures.
5. Report PASS, FAIL, BLOCKED or NOT RUN for each gate, the exact SHA, blockers, decisions made without owner direction and residual risks. The parent agent fixes findings and reruns affected checks. Do not merge runtime changes or deploy when required gates have not passed, except for a separately documented owner-authorized source-only consolidation. Continue independent implementation, testing and draft PR work where safe. Follow AGENTS.md §1A and escalate only decisions that require the owner.

For documentation-only work, check the text, links and changed paths; preserve game content and operational contracts. No deployment is required.
