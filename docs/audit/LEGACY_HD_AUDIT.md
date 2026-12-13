# Legacy and HD gameplay audit | 13 December 2026

This review compares the Phaser game selected by src/app/game/page.tsx lines 5 and 20 with the playable PSL-02 pilot identified by experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/index.html lines 25-26. The adjacent revitalization plan is outside scope. All references use local source 5ab3b4c22a1cbdde451d017b4537f13d0a12498d. The remote migration branch pointed to be3b8194a73b3573fe3bccc32b9d24a7df7fec97 during review. Findings do not cover that revision, deployed builds or NPCs.

## Evidence key

- M = src/lib/game/model.ts
- F = src/lib/game/farm-rules.cjs
- C = src/app/game/game-client.tsx
- N = src/lib/game/tap-navigation.ts
- P = src/lib/game/phaser-world.ts
- H = experiments/pasirluyu-hd-vertical-slice/tester-lab/lab/psl02/index.html

Numbers indicate source lines. Equivalent applies only to the named rule. Changed includes relocated controls. Not found means the pilot state, update paths and corresponding controls reviewed here show no equivalent. Uncertain requires further evidence. P1 affects repeat play, progression or access. P2 affects decisions or usability. P3 marks a rule to preserve. Priorities assume eventual Legacy parity. The pilot README explicitly limits persistence.

| Feature | Legacy evidence | HD evidence | Status | Gameplay impact | Priority | Notes and uncertainty |
|---|---|---|---|---|---|---|
| Outdoor travel | M567 mapExit, M914-925 changes location | H289-290 single 48 by 24 map, H321-322 movement, H625-630 boundaries, H700 rejects outside targets | Not found | No demonstrated route from the farm to other areas | P1 | Local paths do not establish scene transfers |
| River and bridge collision | M865-909 blocked, river banks and area checks, M921-925 move rejection | H556-585 sprite feet, H625-633 bank, deck and segment checks | Changed | Foot clearance affects narrow approaches | P2 | Artwork alone cannot prove a crossing works |
| Farm footprint | M811-813 x 3-10, y 8-13 | H257-260 origin moves to 2,8, H324 and H331 project both ways | Changed | All 48 plots retain a logical address one column east of display | P2 | Save round trips unverified |
| Hoe, seed and water | F20-39, M938-946 | H176-195, H330-333 | Equivalent | Prepared soil accepts one seed and wet plants reject repeat watering | P3 | Tool possession differs |
| Harvest cycle | F5,40-43, M947-949 | H161,196-199,333 | Equivalent | Stage 3 yields one cucumber, regrowth starts at 1 and harvest four clears the plot | P3 | Counters differ from career stats |
| Weather and growth | M11,559-561,936 and F7-14 | H163-170,325,1432 | Equivalent | Prior moisture advances growth once. Rain or open irrigation sets new moisture | P3 | Seven-day sequence only |
| Faucet | M816-824 facing check and ten minutes when newly watering plants | H327-328,697,1167-1181 toggle, message and art | Changed | Both wet planted plots. HD shows no corresponding time charge | P1 | No physical flow inferred |
| Separate sluice | C672-676 toggle and first opening sequence | H321-330,695-699 faucet and generic interactions | Not found | Separate downstream control and feedback unconfirmed | P2 | Faucet behavior is independently evidenced |
| Clock | M914-928 one minute per four outdoor steps, three per standard action, cap 22:00 | H321-333,640-664,1431-1433 day and movement state | Not found | Walking and farm work have no visible minute budget | P1 | Day changes still work |
| Sleep | M930-936,1317-1319 bed required, reset to 06:20 | H329,697,1426 doorway rest and day shortcut | Changed | Players can advance growth without reaching the bed | P2 | Shortcut belongs to the lab |
| XP and statistics | M927-928,935,947-948,1179-1182 and C913 | H321-333,1425,1431-1433 harvest quantity and day | Not found | Legacy adds five XP and an action per addMinutes call. Level and career counts cannot be inferred from stock | P1 | Stamina initialization alone proves no consumption rule |
| Seed renewal | M807-809,244,1030-1033 five seeds for 40 coins | H188-189,321-333,697-699,1426 | Not found | Both start with 12 seeds. After depletion and crop exhaustion, another planting cycle is unproven | P1 | Reset replaces the session. A purchase hint does not supply seeds |
| Bag and warehouse | M75-110,808,940-941 and C1063 | H139-141,321,698,804-805 direct tool buttons | Not found | Carry limits, storage transfers and level-gated upgrades cannot be exercised through this selector | P1 | Only active tool behavior counted |
| Tap navigation | C703,724 and N10-55 queued tile search and interaction targets | H340,700-719 direct segment or route to approach tiles | Changed | A tap may choose a different stopping point | P2 | Check corners and the final facing direction |
| Route and collision agreement | M919-925 and C550 movement can reject a step | H625-632,706-719 tile candidates and segment filtering | Uncertain | A valid tile route might still fail at a narrow edge | P2 | No observed blockage claimed |
| Camera | P149,192-208 room framing and outdoor follow | H665-690,1402 bounded follow and aspect sizing | Changed | Visible area depends on viewport | P2 | Edge framing and touch visibility unmeasured |
| Action feedback | M945 and C683-692 specific messages | H179,188,332,698-699,790 | Changed | Denied planting can collapse to “Aksi tidak tersedia” because unchanged state drops the reason | P2 | Successful actions retain their message |
| HUD and menu | C909-918 time, money, stock, level, save and journal | H139-141,804-810,1431-1433 tools, menu, day, weather and stock | Changed | Players can check crops but cannot infer account save status or level from the pilot strip | P2 | tester-lab/README.md lines 3-5 excludes persistent saves |

## Five highest-impact gaps

1. Seed replacement determines whether farming can continue after the initial supply runs out.
2. Minute accounting determines the cost of movement, farming and irrigation.
3. XP and lifetime counters determine level progression and unlocks.
4. Travel determines whether players can reach services beyond the farm.
5. Tool storage determines what players may carry and use.

## Recommended order for a future review

First compare only changes since the audited SHA in the cited paths. Trace travel and seed replacement together. Then check the clock and XP on the same successful, rejected and repeated actions. Review bag unlocks after level accounting. Finally inspect bed access, sluice controls, denial messages, bridge approaches and camera edges on desktop and mobile.

## Unresolved questions

Static inspection cannot establish actual reachability, collision feel, viewport readability, save compatibility or live version identity. No tests, builds or deployments ran. The priority order reflects potential impact on a full game, not measured failure rates.

## Handoff

The report is docs/audit/LEGACY_HD_AUDIT.md on audit/legacy-hd-20261213. Its introduction commit is the one returned by git log -1 --diff-filter=A --format=%H -- docs/audit/LEGACY_HD_AUDIT.md. Resume from docs/audit/LEGACY_HD_AUDIT_CHECKPOINT.md and Git status.
