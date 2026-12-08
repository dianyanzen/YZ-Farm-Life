# PSL-02 composition benchmark: Legacy, not a perimeter stripe

Reference: owner's 8 December 2026 screenshot of the playable Legacy farm. It shows the house, shed and shop frontages, the planted field, the west waterside edge and trees behind the buildings. It is a composition reference, not an instruction to reuse the source pixels, mirror the entire map or swap the HD map's world coordinates. Nothing in this note makes an unpublished road outlet a real portal.

## What reads correctly in Legacy

- The river is a complete land/water transition: moving water, a readable bank and intermittent stones and vegetation. The view does not trace the map frame with decorative trim.
- House and shed steps meet the yard; the shop's bench and display belong to its frontage. The routes form a readable network, not parallel or overlapping stripes.
- The back tree line has deep canopies and staggered trunks. The east orchard uses groups and deliberate gaps rather than evenly spaced motifs. The framing does not compete with the field or building entrances.
- The bed and irrigation read as one working field. Nearby plants and assets have a reason to be there and do not stand in the work corridor.

## HD implementation and review order

1. Replace the northwest stripe treatment with a single composed scene: mature trees behind home and shed, lower vegetation in a few groups, an open door approach and a bank shape with believable width. Reuse existing suitable masters. Remove, relocate or omit redundant props before adding new ones. Do not add a separate house path unless it joins the existing circulation naturally, with one road surface at each junction.
2. Continue the visual language by function: dense foliage behind the north frontages; compatible orchard clusters east; wet bank transition south; a readable landscape edge west. Inspect road crossings and existing exits before introducing any barrier. Do not imply a destination where a portal does not exist. Match visible terrain and collision; canopies, shadows and low ground cover must not stop the player.
3. Capture the same composition crops in Legacy and HD from comparable hero scale and framing: house/shed, shop junction and orchard, working field/waterside, southern connection. Review desktop plus portrait and landscape mobile with no debug grid. Every added asset needs a zone, function, relative scale, believable ground contact and a keep/move/remove decision if it competes for space.

## Acceptance

A still frame should make the entrances, work routes and reasons for each blocked edge legible without a debug overlay. Reject repeated edge dressing that reads as a line even if collision tests pass. In motion, preserve all 48 plot collisions/actions and reachable interactions, WASD release, tap movement, existing road/bridge access, camera follow and faucet behavior. Compare visuals separately from automated pass/fail. Keep Official and player saves unchanged.

## Northwest first pass

- Replace the continuous visible scarp and single-file planting with uneven ground tones, a tall grove beside the house, and sparse low clusters with quieter gaps toward the road. Tree bases are outside the existing boundary; leaves can extend over walkable ground. The meadow, bank, and working lane remain visibly distinct without outlining the map frame.
- Move the front garden plants toward the walls and remove redundant shrubs from the west working lane. Keep the house and shed doors and the connected roads clear; do not add a second driveway, move the field or irrigation, or introduce a new exit.
- Compare the same hero and camera position on desktop and mobile. The west boundary QA checks visible face geometry, canopy clearance, the cleared lane and the existing road; it does not establish that the other three map edges are visually ready.
