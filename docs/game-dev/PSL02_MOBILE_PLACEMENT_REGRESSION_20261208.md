# PSL-02 mobile control and placement regression

Scope: isolated HD Tester only. Reported on iPhone on preview `38da44c`. Legacy, player data, the official game and the source art masters are unchanged.

| Observation | Correction | Regression check |
| --- | --- | --- |
| The A and D buttons could remain highlighted and moving after finger release; other directions could then be rejected | Use native touch lifetime at window capture phase, rather than the captured button's pointer-release lifecycle. Clear on touch cancellation, page hide, viewport movement or resize; re-hit-test during sliding and allow a new direction to replace a stale one. Desktop keyboard stays separate. | W, A, S and D move in the correct direction and stop with pointer release callbacks suppressed; sliding and touch cancellation work in portrait and landscape. |
| Green seams make the soil look like ragged separate squares; incidental greenery appears inside the joined bed | Composite each state over opaque soil before drawing. Match the Legacy 8×6 rectangle, with 48 full square cells. Move irrigation, tap and tank beyond the crop boundary; exclude decorative vegetation from the bed. | Test all four corners of 48 cells, the 192 crop images (48×4 stages), all 82 shared edges, and full channel width. Preserve canonical plot IDs and crop/watering state. |
| Scarecrow occupies the west farm walkway; stone lies close to the irrigation bend | Place the scarecrow beyond the south-east edge of the lower bed; move the stone away from the bend. Leave the west path open. | Sample the continuous west walkway and ensure all crop plots and interaction targets remain usable. |
| Large dark green shape below the farm looks detached; chicken waterer floats in the visual middle of the yard | Remove only the conspicuous west material mask; place the waterer next to the coop, keeping nest and feeder access. | Check all authored object boxes against farm cells and check the revised points against the channel, coop and targets. |

A desktop render also exposed a wheelbarrow drawn across the channel, tree roots on the border, an isolated fence segment and a bench crossing the banana silhouette. Move the wheelbarrow east onto firm ground, pull the shade tree back from the bed, move the bench toward the porch, keep the crate near the shed and exclude the standalone fence from the playable view. Keep its master available for future connected fencing.

Tap-to-walk now checks each continuous edge while finding the route. It can go around an asset footprint instead of rejecting the first path selected by the tile grid. Door and plot interactions take priority over decorative canopy overlap.

The portrait camera follows the player at a fixed scale everywhere, including while crossing into or out of the field. The complete 8×6 bed fits when standing near its center. Map-edge clamping remains; the camera does not switch to field-centered framing.

This is a first placement pass, not visual acceptance of every candidate. Next inspect tree and building silhouettes against walkways, coherent west/east working zones, and relative scale against A01. The 251-piece scale lab is a separate review tool, not a target count for the playable map.
