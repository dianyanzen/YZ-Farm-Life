# YZ Farm Life — Experience-first roadmap (reconciled 3 December 2026)

Status: design priorities and acceptance criteria; not proof of implementation. Historical source: [Experience-first roadmap v1.1, 21 November 2026](https://github.com/dianyanzen/YZ-Farm-Life/blob/fdf492718a36fa1013aa6716619aac5a47356275/docs/game-dev/EXPERIENCE_FIRST_ROADMAP.md). Current AGENTS.md and approved V4 planning constraints take precedence. The earlier split-repository/migration deferral, old PR numbers and old scale/clock hypotheses are historical, not instructions to change deployment.

## Release focus now

Official remains blocked by stored motion, runtime motion, fidelity and atomic assets. Consolidate source into main after applicable QA; use Docker internal HTTP QA and existing Tester only under their respective contracts. No expansion or new experiment is required to release. Preserve cloud save compatibility, roster, current four scene topology and strict visual/security gates.

## Experience roadmap after release stabilization

| Slice | Goal | Acceptance evidence |
|---|---|---|
| EX-01 | Movement, clock and sleep | Keyboard/touch input, continuous animation, camera stability, no stuck controls, day advances exactly once at sleep, save compatibility |
| EX-02 | Market and Pasirluyu atmosphere | Current V4 selected-RW layout, natural river/road/bridge seams, clear collision and door approaches, day/night/rain, readable mobile controls |
| EX-03 | Depth before breadth | Five existing NPCs (A03, C01, C08, A04, C07) have meaningful routines, appropriate trade and quests, contextual dialogue, no duplicate rewards or private Bible exposure |
| EX-04 | Polished daily loop | Cangkul–tanam–siram–panen–trade–social–fishing–sleep; two structured desktop/touch sessions, no blockers on core loop, measured performance and accessibility |

Design principles recovered from the historical roadmap: purposeful world interaction instead of excessive HUD, detail in YZ Phone, natural atmosphere, verified visual/runtime alignment, measured timing and input responsiveness, no premature expansion. Keep the current individual asset contract, provenance/rights review, no stamina, and current owner-approved topology. Do not hardcode historical prices, clock tuning, control layout or map dimensions without reviewing current contracts. Reserved RW remain planning-only; only the chosen RW is audited in detail per cycle.

## Evidence

Read AGENTS.md, current deployment policy, [branch reconciliation audit](BRANCH_RECONCILIATION_AUDIT_20261203.md), and current asset/world contracts. Re-run checks against the exact release SHA; never treat archived evidence or a prototype as production approval.
