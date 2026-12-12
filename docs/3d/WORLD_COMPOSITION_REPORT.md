# World Composition Report

The 12 December V4 baseline retains existing PSL-02 geography and placement. This is a source-backed composition review plan; current candidate artwork needs the Lead Integrator's actual Docker captures before a visual outcome can be assigned.

## Functional composition

The shared field's house and shed sit along the northern activity edge. Nursery and farm form a nearby work cluster, while faucet access sits beside the 48-cell farming area. Poultry and warung provide separate service activity. Existing scenery groups at map edges and quiet yards establish the Legacy pattern: dense framing, readable activity areas, functional circulation.

The 176 prop count includes multiple facade layers, decor and foliage. It must not become a density target or an argument for adding objects. Thirty-one anchors outside the field rectangle are primarily clipped perimeter framing. Clamp-to-map logic would push them into playable routes and damage composition.

## Banana pilot placement

The first source-facing banana is an edge landmark at (288,100), beside the upper farm/yard cluster. Retain its ground point, physical root tile and source depth while testing V3.1. Frame the asset with the real 24x32 player and neighboring ground materials at normal camera zoom. Inspect whether the new canopy has excessive detail, saturation or specular contrast; do not decide style from a 4K isolated render.

The southern banana at (90,324) is partly outside the world. It serves boundary framing and should not receive a copied root box from the first instance. A second animated instance may vary phase deterministically, but cannot share a physical root by accident.

## Review views and success conditions

| View | What the actual capture must resolve |
|---|---|
| Full map | Clear house/shed/farm/service hierarchy, density distribution, river/road continuity and purposeful negative space |
| Normal gameplay camera | Banana identity, perceived player scale, ground contact, canopy readability, consistent lighting and pixel density |
| Front/behind traversal | Actor depth follows feet; canopy can occlude while root alone blocks motion |
| River/bridge route | Dry clear approach, consistent bridge surface, no route hidden by rocks or fences |
| Portrait and landscape | Clean world view, unclipped lower controls and no revived minimap/name/menu overlays |
| Animation recording | Anchored stem, blade overlap and variation, readable motion without noise or synchronized copies |

## Targeted changes and hold points

The new spatial contract and source overlays make placement review repeatable. Existing measured navigation has no disconnected service route among the six selected Legacy targets, so a global path or collision rewrite is unsupported. Hold the map geometry while the Lead Integrator introduces the actual animated banana. If gameplay captures show a local canopy overlap, change that instance's visual size/orientation or component shape first, then rerun source and runtime QA. Any road seam or boundary correction must identify the exact current screenshot and geometry cause before implementation.

Current gate: `VISUAL_REVIEW_REQUIRED`. No new full-map visual score or owner approval is assigned here.
