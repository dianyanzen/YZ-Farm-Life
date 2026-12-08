# PSL-02 direction and release gates

**HD is the evolution of Legacy, not a parallel game.** Finish Kebun Yanzen before increasing world scope. Keep cozy Sundanese identity, a natural dense perimeter, a readable river and farm, clear work routes and a light HUD. Approve assets for their function, not for the catalog count.

## Active work sequence

1. **Movement and farming:** four directional controls release correctly; the camera follows the player without selecting a different target in the field; there are exactly 48 square contiguous planting cells. Tap routing checks the actual continuous collision along each chosen grid edge. This is an improvement, not proof all narrow valid routes are discoverable everywhere. Audit all 13 approaches and physical phone input.
2. **River and irrigation:** fixed bank and crossing geometry, animated downstream glints, narrow local wakes at rocks or the active intake, and a real testable tap in the gameplay model. The river intake supplies a raised tank through a buried line in the scene design. Water flow, head pressure and spatial audio are not physically simulated. Ambient effects respect reduced motion and must not spill outside the visible water or alter collision.
3. **Natural boundaries:** work one edge at a time. Replace unjustified invisible barriers with readable physical boundaries and map exits; separate tree canopy, grass and shadows from actual solid feet/roots, walls and fences. Preserve route widths, house, shed and farm approaches, bridge and portal topology. Capture art and playable screenshots.
4. **Visual placement:** compare each zone against Legacy and the actual A01 scale. Land, roads and entrances stay readable and traverseable. Add prioritized reviewed masters in small batches; defer animals with rigid or temporary motion.
5. **Legacy parity:** canonical room, tool storage, fishing, livestock, economy, progression and save routines; no competing inventory or player save. Existing interior contracts are starting references, not completed gameplay.

## Evidence for release

- Keep exact identities for GitHub main, the chosen Tester deployment, Official, and Server 7; a merged PR or Vercel READY status is not QA or sign-off.
- Record gameplay regression, visuals, controls, collision and performance evidence separately. Automated emulation does not substitute for an actual iPhone and visual approval by Yanzen.
- Before Official: all mandatory gates PASS, 48/48 planting cells, 4/4 directions, 13/13 interaction approaches, no known blocking layout, control or save regressions, consistent saves for returning Legacy players, and owner approval. No Official swap, stable-domain promotion or production database changes in a scoped Tester batch.
