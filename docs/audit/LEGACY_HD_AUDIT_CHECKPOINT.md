# Legacy and HD audit checkpoint | 13 December 2026

Clean start on codex/local-supabase-qa-20261212 at 5ab3b4c22a1cbdde451d017b4537f13d0a12498d. Working branch audit/legacy-hd-20261213. Static review only. NPCs excluded. Usage unavailable.

1. Inventory complete. Read AGENTS.md, docs/game-dev/DOCUMENTATION_STANDARD.md and Humanizer guidance. src/app/game/page.tsx:5,20 selects the Phaser game-client.tsx. Under experiments/pasirluyu-hd-vertical-slice/tester-lab/ the README.md describes the pilot and lab/index.html:25-26 selects lab/psl02/index.html for play. Next compare handlers and state.
2. Comparison complete. Inspected src/lib/game/{model.ts,farm-rules.cjs,tap-navigation.ts,phaser-world.ts}, src/app/game/game-client.tsx and lab/psl02/index.html under the package above. Crop rules align. Projection, movement and rest differ. No equivalent XP, clock or warehouse path found in the pilot. Next rank gameplay impact.
3. Impact ranking complete using the same files. P1 covers repeat play, progression and access. Top concerns are seed renewal, time, XP, travel and tool management. P2 covers interaction and usability risks. Next record row-level evidence and handoff.
4. Report complete in docs/audit/LEGACY_HD_AUDIT.md. The evidence key maps all source files to line ranges. Remote migration tip be3b819 differs from the audited source. No tests, builds, deployment or implementation. Stop here. On resume read this checkpoint and Git status only. If a new revision is requested, review its relevant delta without repeating completed stages.
