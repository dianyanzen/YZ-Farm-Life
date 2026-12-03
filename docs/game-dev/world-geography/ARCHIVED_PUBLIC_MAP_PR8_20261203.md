# Public world map PR #8 — archived candidate, 3 December 2026

Status: ARCHIVED_SUPERSEDED_PLANNING, NOT runtime approval. Original exact source commit: 04a2fa13cc25976dbf41d1d5ce7f6ffb1baa00d4. PR #8 was based on the 295-cell Compact atlas (396 links, four playable and 291 reserved); subsequent owner mandates lock 1,142 fictional RW grids and V4 selected-RW natural infrastructure. Do not restore the old atlas over the current data. This consolidation deliberately preserves the original history as an additional merge parent rather than adopting its old active tree.

Unique work retained in the original commit: standalone public map HTML, Next routing/auth exceptions, map builder/template and browser tests. None is silently claimed integrated, deleted or published. Future work: port the anonymous /maps experience to the current approved atlas, review permissions/attribution and exclude private/story spoilers, preserve Coming Soon/locked frontier, verify responsive browser, route/auth boundaries and exact runtime invariants before release. Scope stays planning-only. The old PR's production gate failed (atomic strict and held-pad browser assertion), so do not treat archived tests as current release approval.

Original changed paths (47), exact historical commit remains accessible:
- AGENTS.md
- docs/game-dev/PUBLIC_WORLD_MAP_CANDIDATE.md
- docs/game-dev/WORLD_ATLAS_CITYWIDE_WORK_ORDER.md
- docs/game-dev/WORLD_ATLAS_STANDARD.md
- docs/game-dev/WORLD_GEOGRAPHIC_SCALE_WORK_ORDER.md
- docs/game-dev/world-atlas-administration-v1.json
- docs/game-dev/world-atlas-road-water-v1.json
- docs/game-dev/world-atlas-scale-policy.json
- docs/game-dev/world-atlas-v1.json
- docs/game-dev/world-geography/WORLD_ATLAS_CITYWIDE_REVIEW.md
- docs/game-dev/world-geography/WORLD_ATLAS_GEO_VALIDATION_REPORT.md
- docs/game-dev/world-geography/WORLD_ATLAS_THREE_DISTRICTS_REVIEW.md
- docs/game-dev/world-geography/WORLD_GEOGRAPHIC_DEEP_AUDIT.md
- docs/game-dev/world-geography/audit.py
- docs/game-dev/world-geography/bandung-admin-citywide-snapshot.json
- docs/game-dev/world-geography/build_citywide.py
- docs/game-dev/world-geography/citywide-checkpoints/batch-01.json
- docs/game-dev/world-geography/citywide-checkpoints/batch-02.json
- docs/game-dev/world-geography/citywide-checkpoints/batch-03.json
- docs/game-dev/world-geography/citywide-checkpoints/batch-04.json
- docs/game-dev/world-geography/citywide-checkpoints/batch-05.json
- docs/game-dev/world-geography/citywide-checkpoints/batch-06.json
- docs/game-dev/world-geography/enrich_candidate.py
- docs/game-dev/world-geography/report_three_districts.py
- docs/game-dev/world-geography/three_districts.py
- docs/game-dev/world-geography/validate.py
- docs/game-dev/world-geography/validate_citywide.py
- docs/game-dev/world-geography/world-atlas-citywide-compact.json
- docs/game-dev/world-geography/world-atlas-citywide-progress.json
- docs/game-dev/world-geography/world-atlas-citywide-source-manifest.json
- docs/game-dev/world-geography/world-atlas-connectivity-review.json
- docs/game-dev/world-geography/world-atlas-slot-mapping-review.json
- docs/game-dev/world-geography/world-atlas-three-districts-candidate.json
- docs/game-dev/world-geography/world-bridge-reference.json
- docs/game-dev/world-geography/world-geography-source-manifest.json
- docs/game-dev/world-geography/world-hydrography-reference.json
- docs/game-dev/world-geography/world-landmark-reference.json
- docs/game-dev/world-geography/world-landuse-reference.json
- docs/game-dev/world-geography/world-road-network-reference.json
- docs/game-dev/world-geography/world-village-boundary-reference.json
- next.config.mjs
- public/maps.html
- scripts/world-map/build-citywide-public-map.py
- scripts/world-map/maps-template.html
- src/proxy.ts
- tests/game-chapter1-ui.mjs
- tests/public-world-map-browser.mjs

No runtime, save, database, production map or deployment change.
