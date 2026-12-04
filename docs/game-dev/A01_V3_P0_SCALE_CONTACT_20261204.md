# A01 V3 P0 scale and contact checkpoint

Status: PARTIAL_TECHNICAL_PASS / FULL_SHAFT_BLOCKED / NOT_ADMITTED. No changes to main, canonical runtime, collisions, or deployments. Existing PR #20 only.

## Executed P0 work

1. Candidate shared scale registry: game-assets/catalog/a01-v3-scale-registry-pilot.json (15e633dc8fede86453c7dc1c5203d41564ee4009). Arithmetic audit: scripts/qa/audit-a01-v3-scale-registry.mjs (8c5419a5fcd13fb83bf73d91f0f72f4281a09037). All ten checks executed against retrieved GitHub registry and passed. Logical 20px tile/29px character; HD equivalents 40/58; grid 48x24; HD world 1920x960. Fixed source reference 331px, 512px canvas, anchor 256/448, camera 25 degrees. No per-frame normalization. This is a V3 registry pilot, not a replacement for universal scale standards.
2. Legacy prop alpha >50 measured: hoe 13x13, water 15x9. Water trial uniform factor .8 gives 12x7.2 logical; 24x14.4 HD. No legacy art changed. Independent procedural blockouts generated: hoe shaft length 1.15 model units, projected lengths 20.38–21.64 logical pixels in neutral reference orientations; water front projection 11.03x8.14 logical and max height 9.88 across four directions after uniform factor .93. Side width 4.30 is foreshortened. Neither blockout is final HD artwork.
3. Grip/contact blueprint in registry: hoe left/right shaft sockets [0,.82,0]/[0,1.01,0], blade contact [0,-.0055,.08]; water grip [.1674,.23715,0], nozzle [-.35805,.2046,0], all model-local units. No proven actual prop alignment with hands or pour/soil event.
4. Coupled hips/legs/spine/arms feasibility search for Hoe_Pilot impact: 576 target configurations, four stances (0–.15 hip drop, 0–32 degree additional torso lean), three shaft lengths (.98,1.15,1.30). 171 met reach/extension/upper-arm filters; all 171 underwent full capsule/floor checks and zero passed. Best failed configuration still had 319 intersecting triangles. No corrected hoe GLB emitted. This is bounded coupled IK, not a completed universal full-body solver.
5. Seated foot correction applied to separate candidate; held phase 2 initial L/R foot height .0251445/.0010000 model units, now .00114456/.00099999. Phase 3 initial .0233461/.0010000, now .00084608/.00099998. Both reloaded from actual exported GLB; maximum rotation correction <6.9 degrees, no sampled floor penetration. Only three left leg rotation tracks changed; other nine clip JSON entries, original BIN prefix, nodes/skins/meshes/materials/images/textures unchanged. Chair/pelvis contact is not measured.
6. Sleep pose audit: horizontal visible projection 29.19–29.25 logical px wide; trial yaw 90 projected width 15.71–15.74 and height 17.96–18.20. Existing room layout homeBed [176,96,36,72]; existing activity anchor tile [9,6.55] per game-client.tsx. Retrieved actual bed artwork (blob db2ec9e7f3fa38871109d1b3d8c47d55c100db71), visual estimate of mattress body rectangle [38,95,122,220] on 160x320 canvas. Approximate logical mattress region 18.9x28.125, so trial yaw dimensions fit its rectangle; actual mattress support, orientation, pillow, cover, eyes, and depth are NOT approved. Existing sleep runtime anchor remains unchanged. Home bench layout [300,217,34,16] is artwork placement, not a seat surface measurement; warung seating requires separate instance audit.

## Local artifacts

Source HandGrip pinned SHA256 6d194b2cd5b0af971a3549944fa3e6489fb8a40248ace684db6c4438cc0b2e8a.
- A01_V3_P0_Package.zip SHA256 7ad83eaa6e0a498ea61b45541ea3e0c9a77cb25095a35cc7f92a003290531312; 13 files, ZIP integrity passed.
- A01_V3_SeatContact_Candidate.glb SHA256 45b1d9a7de24fbfed387544d186e1b495e95c6ca39c823ef7d12188f2890ed31.
- scale_and_fixture_audit.py SHA256 e91995faa7586beb4cebc3fd3bfef44342cef0b3a195609cfbcc7011ceff30fd.
- a01_p0_fullbody_search.py SHA256 bc136a52b820e383461b19b12cf16288358e7bbfb5202ca4c78a63ec4ac9a15e.
- apply_seat_candidate.py SHA256 9cc3f43e9badc249bfd8dd206e9522d27733cffd997bd60363eea3ddf639a71d.
- scale_fixture_qa.json SHA256 d1f4f2b636c2b076101f3a6bd1ac868832b426d7ac662c15817debca5eeda149.
- fullbody_qa.json SHA256 a23acbc43278e440384d13ef497b3d389356b4feb8fb225fd16693db11c33c0b.

These Python files, GLB outputs and raw QA are in local handoff, not uploaded in this commit. Reproduction instructions in package README. Khronos, real tool collision, mattress and seat surface contact, visual, browser/runtime approval remain NOT RUN or BLOCKED. No new credits, Blender, Codex, branches, or deployment. Next diagnose exact colliding mesh regions and hand topology before repeating shaft search; use the measured blueprint and fixture surfaces rather than changing character scale.
