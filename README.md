# YZ Farm Life

**A Sundanese cozy farming RPG and life simulation**

YZ Farm Life is an independent game inspired by the rural life of Pasirluyu, Bandung, Indonesia, and the experience of playing Harvest Moon: Friends of Mineral Town. It brings farming, village relationships and everyday modern technology into a fictional Sundanese setting.

The game is in active development. Its public repository also contains experiments in 2D animation, asset validation and reproducible release testing. These tools are being developed for the project; their wider usefulness and adoption have yet to be established.

Start with [project progress](docs/3d/PROJECT_PROGRESS.md) for current source revisions, evidence, unresolved decisions and execution order. The owner requested consolidating open PR work into `main`. Merge changes only after reviewing them against current `main` and required evidence. Source consolidation is not release approval; Issue #10 still suspends all Vercel activity.

## A note from the creator

I started YZ Farm Life for two reasons.

The first was Harvest Moon, especially Friends of Mineral Town. I loved the quiet routine of caring for a farm, getting to know the villagers and looking forward to the next day. It felt like a small world where I could live another life at my own pace.

The second reason is more personal: I miss the Pasirluyu of my childhood.

There used to be rice fields, gardens and stretches of green woven into everyday life. Bandung has grown since then, and much of that landscape has changed. I understand why cities change, but I still miss the warmth of those neighborhoods and the simple pleasures of living close to nature.

I cannot bring back the Pasirluyu I remember. I can, however, make a place where someone can walk along a rice-field path, rest in a saung, fish by the river, drink coffee at a warung and get to know the people nearby.

I want modern life to belong in that world too. People can use their phones and benefit from technology while keeping their connection to their culture and community.

I hope YZ Farm Life gives players who share that longing a small place to come home to.

*For the Pasirluyu I remember, the Bandung I love, and the Sundanese way of life I miss.*

— The creator of YZ Farm Life

## The world

Pasirluyu is the starting point of a fictional interpretation of Bandung. The game draws on local architecture, food, language and traditions without attempting to reproduce the modern city or reconstruct its history exactly.

Farming, fishing, livestock, trade, social relationships and exploration shape the intended daily experience. Development proceeds one neighborhood (RW) at a time so that each playable area receives sufficient attention. Reserved areas remain planning-only until approved and tested.

The current direction is original 2D HD pixel art with readable chibi characters and coherent Sundanese buildings, plants and surroundings. Preserve the warmth, proportions and play comfort of Legacy while developing the HD world. Existing dialogue portraits retain their established appearance. See [ART_DIRECTION.md](docs/game-dev/ART_DIRECTION.md) and its linked contracts for the active production policy; a design direction does not approve individual assets.

The game remains Indonesian-language, including dialogue, narrative, quests, menus and notifications. Sundanese expressions, local names and cultural terms retain their original identity. Developer documentation is maintained in English.

## Development status

As of 14 December 2026, `main` remains an unreleased source candidate. The V4/P0 work remains on `codex/server7-master-integration-v4-20261212` at `7e3f8e42eba3042062aac562c654b3090ec00c28`. The local Docker Tester serves a package from scene source `6d4291b14687987e35cf891fc5caecc6292b407e`. The [P0 audit](docs/repository/P0_BASELINE_AUDIT_20261212.md) separates branch, source, package and served identity. These documentation merges do not bring the runtime integration branch into `main`; its changes require separate dependency review and applicable native/Docker QA.

Project Lab is the canonical HD replacement source, and Docker is its reproducible validation environment. Full Legacy inventory, economy, NPC and save parity remain unverified. Technical checks do not replace owner visual approval. [Issue #10](https://github.com/dianyanzen/YZ-Farm-Life/issues/10) remains the integration backlog; see the [asset status matrix](docs/3d/ASSET_INTEGRATION_MATRIX.json) and [repository decision ledger](docs/repository/CLEANUP_DECISIONS_20261212.md).

| Component | Purpose |
| --- | --- |
| [Official game](https://yanzen-fl.vercel.app/) | Public release target; may run an older approved revision |
| [Tester](https://yanzen-fl-tester.vercel.app/) | Existing anonymous, client-only endpoint; deployments currently frozen |
| Local Docker Tester | Primary V4 validation target on loopback port 3013; runtime merge and release gates remain open |
| Application | Next.js, React and TypeScript |
| Rendering | Phaser and Canvas |
| Persistence | Supabase PostgreSQL, Auth and Row Level Security |

The existing 3D-to-2D animation experiments generate individual PNG frames from rigged models. They do not imply a migration to a full 3D game or approval of the experimental artwork.

After this source-documentation consolidation, lock the HD baseline by reproducing the existing source-to-package-to-Tester chain. Then review the whole map, finish zone-required asset contracts and test Legacy gameplay parity separately. The [execution order](docs/3d/PROJECT_PROGRESS.md#execution-order) defines each deliverable and completion condition. Vercel and Production remain outside this work.

`main` is the permanent source branch. `qa-evidence` stores sanitized test evidence separately and is never deployed or merged into the source. Historical branches may remain until their unique changes have been reviewed and archived safely.

## Local development

Use Node.js 24 and an isolated environment with synthetic data.

```bash
npm ci
npm run dev
```

Run the appropriate checks before proposing changes:

```bash
npm run qa:check
npm run qa:release
```

The release command includes the candidate build. Some private fixtures or assets are intentionally not distributed; a complete public clean-clone setup has not yet been verified. Report unavailable prerequisites rather than bypassing validation. Never use production credentials or apply historical database migrations to a live environment.

## Documentation

- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Public roadmap](ROADMAP.md)
- [Development instructions](AGENTS.md)
- [Current progress, evidence and standards route](docs/3d/PROJECT_PROGRESS.md)
- [Repository cleanup decisions](docs/repository/CLEANUP_DECISIONS_20261212.md)
- [Sundanese merchant standard](docs/game-dev/SUNDANESE_COZY_MERCHANT_STANDARD.md)
- [Standalone game migration history](docs/game-dev/STANDALONE_GAME_MIGRATION_20261126.md)
- [Open-source publication readiness](docs/OPEN_SOURCE_READINESS.md)
- [Proposed license scope](LICENSE_SCOPE.md) and [third-party notices](THIRD_PARTY_NOTICES.md)

## Licensing and project boundaries

The repository is publicly visible, but the proposed software license has not been activated. Public visibility does not grant permission to redistribute the code, artwork or narrative. Third-party materials remain subject to their respective licenses.

YZ Farm Life is a standalone game. Yanzen-E-Farmer, the separate agricultural administration project, is outside its development scope.

Harvest Moon is a creative inspiration; YZ Farm Life does not claim affiliation or use its proprietary artwork as source material.
