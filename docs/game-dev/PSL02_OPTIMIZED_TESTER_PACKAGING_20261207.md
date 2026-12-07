# PSL-02 optimized Tester packaging — 7 December 2026

The current 60 Codex master/derivative references total 100,818,829 bytes in the candidate source. This is not acceptable as a complete mobile transfer. Preserve exact source masters. Build a separate static Tester package with 51 independently owned RGBA prop/fauna exports and nine RGB material exports, verified source hashes, aspect-preserving resize and remeasured alpha pivots. Material seam pixels are reconciled after resize. Use a 15 MiB ceiling for these 60 files, not for all Tester assets. Reject duplicate runtime hashes, invalid geometry and missing files.

From a clean exact-commit checkout with existing locked dependencies installed, run:

    node scripts/deploy/build-psl02-optimized-tester.mjs

The build runs native PNG and shared-farming/navigation checks, copies only the existing anonymous Tester package, writes individual runtime files and a source-to-runtime manifest, and executes desktop/mobile/landscape smoke with the existing browser runner (portable Chromium when requested and no installed path is supplied). Successful output is `dist-psl02-tester`; logs and screenshots stay outside the public package; only a scoped sanitized build report enters the output. No source masters, login, production API, database, saves or secrets are copied from outside the static lab. Do not deploy failed output or assign the stable domain before QA and rights review. Native optimizer/browser execution is not yet evidenced for this commit. This is not integration into authenticated Canvas/Phaser gameplay; that still requires canonical placement and runtime adapter work. No project setting, production alias or database changes are authorized by this document.
