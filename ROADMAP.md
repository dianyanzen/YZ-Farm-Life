# Public roadmap

Last reviewed: 4 December 2026. This roadmap describes priorities, not release dates.

## Current foundation

The primary integration pull request (#19) has been merged into main. Release readiness remains open under [Issue #10](https://github.com/dianyanzen/YZ-Farm-Life/issues/10), including asset motion, fidelity and individual-asset validation, final regression testing and visual review. Historical branches are retained until their disposition is verified.

## Next: establish a coherent visual direction

Validate high-resolution stylized chibi characters and miniature Sundanese environments in the existing Tester lab before mass-producing artwork. Keep dialogue portraits and Indonesian player-facing text unchanged. Evaluate character scale, doors, furniture, trees, animals, paths, camera framing and touch controls together. Reuse the existing animation renderer and asset pipeline where appropriate.

**A01 V3.1 checkpoint (4 December):** the retexture, remesh and custom walking/running motion tasks have completed in Meshy. Binary import, rigging, retargeting, motion review and the character/world pilot remain pending. See the [Meshy handoff](docs/game-dev/A01_V3_1_MESHY_HANDOFF_20261204.md).

## Later

- Complete the playable daily loop and improve its usability on mobile and desktop.
- Expand farming, fishing, trade and social systems within the approved playable scope.
- Improve the reproducible public development setup, contributor documentation and asset validation tools.
- Extend the world one approved neighborhood at a time; reserved areas remain planning-only.

## Release and publication

Docker is used for internal QA. Official releases require all applicable gates and visual approval. Tester is a separate, client-only experimental environment. Licensing, full publication review and clean-clone verification remain pending. See [AGENTS.md](AGENTS.md), [deployment policy](docs/DEPLOYMENT_POLICY.md) and [publication readiness](docs/OPEN_SOURCE_READINESS.md).
