# Sundanese cozy farming RPG: merchant and visual standard

The owner adopted this standard on 26 November 2026 for new designs, revisions and gradual migration. It is not a claim of full legacy compliance. Read AGENTS.md, YZ_VISUAL_IDENTITY_BIBLE.md, ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md, ACTIVE_NPC_PORTRAIT_STANDARD.md and the current deployment policy.

## Visual identity

Use coherent HD stylized artwork inspired by rural Sunda and Bandung. Harvest Moon: Friends of Mineral Town informs the experience; its assets are not a source for copying. The 3 December chibi direction favors compact characters and miniature environments while retaining approved dialogue portraits. Validate new proportions in the existing lab.

Use natural wood, stone, roof tiles, cream tones and foliage greens. Match perspective, pixel density, outline, light and contact shadows at actual zoom. Concentrate detail on functional areas and keep paths clear. Begin with function, footprint, NPC placement, access, hotspots, collision and depth; produce individual assets after blockout.

## Merchant roles

| Merchant | Identity | Service position |
|---|---|---|
| Iyan Rustiana | Livestock, chicken feed, bran, corn and scales | Independent NPC in front of the stall, as with Widi |
| Widi Munajat | Fish, bait, rods and fishing equipment | Front of stall; baseline NPC interaction |
| Ayu Indah Sari | Seeds, seed packets, plants and nursery equipment | Validated market frontage/service point |
| Inggit | Warung food and drinks, coffee, tea, Sundanese dishes and eggs | May serve behind the counter |

Merchants are independent NPCs with schedules, animation, facing, collision, relationships, quests and dialogue. Verify canonical IDs and approvedLegacyId before changing runtime. When closed, remove service availability, display a plausible stall state and use safe schedules/routes. Artwork does not establish a working feature. Preserve the existing feed purchase → chicken feeding → sleep → egg collection → sale to Inggit → Iyan mission report sequence.

## Shared dialogue and catalog

Use DialoguePanel and Widi's catalog pattern as a configurable baseline. Avoid unjustified merchant-specific UI. Show NPC name, unstretched 3:4 portrait, concise paginated text, appropriate expression, orderly buttons and touch targets at least 44 CSS px.

The catalog shows service title, individual transparent product icons, name, quantity, rupiah price, defined stock (bag and vendor stock are distinct) and transaction conditions. Display icon baseline: 56×56 px desktop, 48×48 px mobile; master size is separate. Use individual expression files, not sheet crops, and retain existing approved portraits.

Dialogue remains natural Indonesian, with distinct voices grounded in Character Bible, profession, time, relationships and missions. Never expose developer data. Preserve prices, balance, stock, rewards, quest state and save compatibility. New egg dishes require appropriate icons, consumption animation and verified transactions; document any newly authorized prices without silently replacing old ones.

## Assets and acceptance

Give each entity, object, instance, variant, direction and frame a separate source/runtime file with owner, alpha, manifest, provenance, hash, footprint and anchor. No atlas, combined cropping, cross-owner sharing, byte-identical duplicates or final placeholders. Review programmatic candidates at game zoom. Mark legacy violations and migrate without breaking saves.

| Gate | Evidence |
|---|---|
| Visual | Before/after, coherent style, no overlap, clipping, distortion or unintended floating |
| Navigation | Accurate footprints, reachable paths/hotspots, no blocked routes or NPC penetration |
| Dialogue | Correct names, portraits, expressions, catalogs and actions; contrast and keyboard/touch |
| Economy | Idempotent balance, inventory, stock, quests and transactions; no duplicate sale or reward |
| Compatibility | Existing/new saves, login, reset, day transition, reload and regression tests |
| Cross-platform | Canvas/Phaser, desktop/mobile, day/night, open/closed, typecheck, game/UI tests and build |
| Release | Verified target isolation, tested SHA, READY status and rollback |

## Release

Stabilize the approved Pasirluyu area before expansion. Use tested batches rather than repeated cosmetic deployment. Main is the permanent source branch; PR #19 has been consolidated as unreleased source. Use only the existing Official and Tester Vercel targets under the current deployment policy. Do not change production database, environment or agricultural application. Documentation-only work uses [skip vercel]. Do not activate candidates while applicable QA or isolation is unverified. Track MER-01–MER-14 with actual test evidence.
