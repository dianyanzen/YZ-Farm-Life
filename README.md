# YZ Farm Life

**A Sundanese cozy farming RPG and life simulation**

YZ Farm Life is an independent game inspired by the rural life of Pasirluyu, Bandung, Indonesia, and the experience of playing Harvest Moon: Friends of Mineral Town. It brings farming, village relationships and everyday modern technology into a fictional Sundanese setting.

The game is in active development. Its public repository also contains experiments in 2D animation, asset validation and reproducible release testing. These tools are being developed for the project; their wider usefulness and adoption have yet to be established.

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

The latest art direction favors high-resolution, stylized chibi characters and compact, readable buildings, furniture, plants and animals. The goal is the warmth and visual clarity of classic farming RPGs, expressed through original Sundanese art. Existing dialogue portraits retain their established appearance. The new visual direction is a design decision, not a claim that the corresponding assets have already been produced or integrated.

The game remains Indonesian-language, including dialogue, narrative, quests, menus and notifications. Sundanese expressions, local names and cultural terms retain their original identity. Developer documentation is maintained in English.

## Development status

`main` is an unreleased source candidate. The 3 December integration through [PR #19](https://github.com/dianyanzen/YZ-Farm-Life/pull/19) was followed by additional HD source consolidation. As of 12 December 2026, [Issue #10](https://github.com/dianyanzen/YZ-Farm-Life/issues/10) tracks the current PSL-02 HD integration cycle. The focus is a playable HD farm with the existing gameplay and save model, using existing assets before producing more. Actual HD runtime parity, final release checks and owner visual approval are not established by static Lab or historical test results.

Project Lab is the source for HD assets, scene composition and placement contracts. The game repository integrates versioned Lab inputs with the canonical gameplay model. Docker is the current validation environment; both Vercel endpoints are frozen until the owner separately authorizes further activity.

| Component | Purpose |
| --- | --- |
| [Official game](https://yanzen-fl.vercel.app/) | Public release target; may run an older approved revision |
| [Tester](https://yanzen-fl-tester.vercel.app/) | Existing anonymous, client-only endpoint; deployments currently frozen |
| Docker | Internal development and current runtime QA target |
| Application | Next.js, React and TypeScript |
| Rendering | Phaser and Canvas |
| Persistence | Supabase PostgreSQL, Auth and Row Level Security |

The existing 3D-to-2D animation experiments generate individual PNG frames from rigged models. They do not imply a migration to a full 3D game or approval of the experimental artwork.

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
- [Deployment policy](docs/DEPLOYMENT_POLICY.md)
- [Art direction](docs/game-dev/ART_DIRECTION.md)
- [Sundanese merchant standard](docs/game-dev/SUNDANESE_COZY_MERCHANT_STANDARD.md)
- [Standalone game migration history](docs/game-dev/STANDALONE_GAME_MIGRATION_20261126.md)
- [Open-source publication readiness](docs/OPEN_SOURCE_READINESS.md)
- [Proposed license scope](LICENSE_SCOPE.md) and [third-party notices](THIRD_PARTY_NOTICES.md)

## Licensing and project boundaries

The repository is publicly visible, but the proposed software license has not been activated. Public visibility does not grant permission to redistribute the code, artwork or narrative. Third-party materials remain subject to their respective licenses.

YZ Farm Life is a standalone game. Yanzen-E-Farmer, the separate agricultural administration project, is outside its development scope.

Harvest Moon is a creative inspiration; YZ Farm Life does not claim affiliation or use its proprietary artwork as source material.
