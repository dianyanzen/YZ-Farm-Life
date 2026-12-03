# Remote open-source readiness review — 2026-12-01

Status: **IN REVIEW**. This is a partial static review, not a security or publication certification. Do not publish private evidence or claim adoption that has not been established.

## Dependencies
- [Lockfile](../../package-lock.json): 506 package entries. 504 have a license string; two lack it in the lockfile. Upstream package metadata identifies Phaser 4.2.1 and EventEmitter3 5.0.4 as MIT; confirm distributed notice files before final publication. See [dependency license inventory](dependency-license-audit-20261201.json).
- 14 platform-specific optional Sharp packages list LGPL-3.0-or-later, either alone or combined with Apache/MIT; determine the actual shipped native libraries, notices, corresponding source and applicable relinking obligations for distributed binaries/images. Do not remove dependencies merely for their license.
- 13 MPL-2.0 entries (axe-core and Lightning CSS family), one CC-BY-4.0 caniuse-lite entry, and other reviewed metadata such as Python-2.0/BlueOak require preservation of applicable notices/terms. Review what is actually redistributed; a lockfile is not proof of packaged contents.
- Dependency vulnerability review is separate; no clean result claimed yet.

## Geographic sources
- [Geographic reference](world-geography/world-atlas-v3-geographic-reference.json) states its historical GeoJSON upstream has no specified license and was used for internal analysis; raw polygons are not copied per project documentation. Derived centroids/bounds/topology still require rights assessment; public distribution not approved. Obtain an explicitly licensed source or independently reconstruct permitted data before distributing the affected dataset.
- [Deep geographic audit](world-geography/WORLD_GEOGRAPHIC_DEEP_AUDIT.md) records OSM geometry under ODbL 1.0 and existing attribution. Verify attribution in all distributed outputs and whether adapted datasets are derivative databases subject to ODbL. See https://www.openstreetmap.org/copyright and https://osmfoundation.org/wiki/Licence/Attribution_Guidelines.
- [RW network review](world-geography/WORLD_ATLAS_RW_NETWORK_V1_REVIEW.md) records a third-party mirror for village codes and attempted Google Maps reference. Verify original data terms and permitted reuse; no permission to copy proprietary map imagery/geometry assumed. Fictional game coordinates do not alone establish independent origin.
- Do not replace or delete existing map data in this audit PR.

## Character privacy and API
- Canonical public roster contains 248 entries with ID, name, occupation, portrait; legacy archive documents 70 named profiles, 2 of which are public-figure cameos. Fictional narrative labels do not establish consent for recognizable references.
- A/C pack provenance records private input images and no standalone public reuse grant. Keep reference images private; separately confirm permission, minimize identifiers, replace or exclude unresolved portraits and biographies in any public export.
- Resident Bible API has authentication, editor draft checks and private no-store responses; review field projection and access to approved content for all authenticated accounts. Review cross-account and unauthenticated tests. No live API or production database accessed.
- Existing migration RLS and owner-based game-save policies are static evidence only; production configuration and cross-user tests remain pending.

## CI
Prior PR head c291a55 Stage 1 Quality run 46580281487 concluded failure. Earlier run logs could not be retrieved; root cause not established. Keep the existing QA gate unchanged. An isolated workflow runs origin/provenance tests, catalog/tree verification and npm advisory review without deployment, secrets, package scripts or dependency installation. A clean advisory result does not prove absence of vulnerabilities. Treat workflow results as pending until observed. No Vercel deployment authorized.

## Program eligibility
Official form: https://openai.com/form/codex-for-oss/
Official terms: https://learn.chatgpt.com/docs/codex-for-oss-terms
Public GitHub profile and repository are requested on the form. Active maintenance, real usage or ecosystem impact matter; selection is discretionary. Do not present a public but unlicensed project as already OSS. Do not submit private data or invent adoption. API credits and Codex Security are conditional. Confirm public scope and software licensing after rights/security review.

## Ordered outstanding work
Remote first: inspect CI failure details when available, run isolated workflow, review source provenance and map export, verify third-party notices and dependency advisories, review API and RLS tests, prepare scoped software license draft and public export inventory. Owner/local last: permissions and provenance not evidenced in Git, license approval, actual server configuration, production-independent integration checks, final approval and application. Urgent exposure must be handled immediately instead of waiting.
