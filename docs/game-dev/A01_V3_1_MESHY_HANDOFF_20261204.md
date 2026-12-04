# A01 V3.1 — natural motion and HD texture handoff

Recorded on 4 December 2026. Status: experimental candidate; binary import, rigging, animation retargeting and visual approval remain pending.

## Design scope

The owner accepts the existing adult chibi design: black Sundanese pangsi, patterned batik on the right hip, brown leather satchel on the left hip and tarumpah sandals. Preserve facial identity, hair, body proportions and accessory placement. Existing dialogue portraits and Indonesian player-facing content remain unchanged.

The locomotion problem is the unnatural arm and hand posture in the previous rigged V3 model, particularly upward-facing open palms during running. The earlier rig has no individual finger bones. A new motion clip alone cannot guarantee finger articulation. Inspect wrist orientation, elbow and shoulder motion, arm-leg coordination, skinning and accessory clipping before deciding whether a Blender rig correction is necessary.

## Meshy production checkpoint

The following tasks were checked through the connected Meshy account and returned SUCCEEDED at 100% on 4 December. The identifiers are task references, not public download URLs or credentials.

| Stage | Task ID | Verified status |
|---|---|---|
| Original geometry source | `4f010fd4-1a94-5e34-afa9-dfaf2a8df805` | Existing source used for retexture |
| Existing V3 remesh (baseline) | `595e2983-8682-4df7-9dea-deb6bece6191` | SUCCEEDED |
| V3.1 Meshy 7 PBR 4K retexture | `01a23f9a-a3da-76dd-be98-06658f81a5bd` | SUCCEEDED |
| V3.1 target 30K quad remesh | `01a23f9c-28ea-77d0-b0d1-01ec13e9d210` | SUCCEEDED |
| Custom walking motion, Prime, 2 seconds | `01a23f9c-98bc-7794-805d-faaa7034b66b` | SUCCEEDED |
| Custom running motion, Prime, 2 seconds | `01a23f9c-a908-715e-9856-6b2eda3d4d11` | SUCCEEDED |

The connector did not support retexturing the existing textured baseline directly. A separate candidate was created from the original untextured geometry, then remeshed. The old model remains unchanged. A target of 30,000 quad faces is a requested setting, not a measured triangle count. The new remesh has not been inspected or rigged.

The earlier recorded balance changed from 1,043 to 1,008 credits (35 credits used during texture, remesh and two custom motions). No additional paid task was started for this GitHub handoff.

## Motion and material intent

Walking: short, even steps, gentle alternating arm swing, soft elbow bend, neutral wrists and palms facing the thighs or inward. Running: compact steps, slight forward lean, opposite arm-leg rhythm, elbows around 80–90 degrees and relaxed hands facing inward. Both requested in-place, repeatable movement; the generated clips are not yet verified as seamless or retargeted to A01.

Texture: warm skin, subtle facial hair, swept black hair with soft highlights, matte charcoal-black fabric with readable folds, brown/cream batik, brown leather and restrained brass reflections. Avoid baked directional shadows, texture bleed around collars/cuffs and new accessories. These describe the requested texture, not verified visual results.

## Import and validation

The container could not resolve the Meshy asset host, so the new GLB bytes could not be retrieved or uploaded to GitHub. This handoff contains no binary model, signed download link, private reference photograph or motion file. Do not treat task success as asset admission. Obtain fresh files through the authorized Meshy account; motion tasks may expire after a few days.

1. Retrieve the remeshed textured candidate and preserve it outside public runtime delivery. Inspect actual geometry, UVs, material maps, triangle count, alpha and provenance. Keep previous V3 assets as rollback.
2. Check rig eligibility, then rig the candidate and apply the existing two custom motions to its skeleton if supported and authorized. Do not generate replacement motion tasks merely because export is unavailable. Export a rigged master plus independent named clips; retain idle as the third locomotion baseline. Check whether finger bones exist.
3. Verify exported GLB hashes, mesh/skin integrity, loop boundaries, natural wrist orientation, skinning, foot contact, root motion, satchel/batik clearance and identical body scale. Correct individual fingers in Blender if necessary.
4. Use the existing individual-frame renderer at the 25-degree camera candidate. Review idle, walk and run at actual mobile scale in the existing PSL-02 Tester lab with dummy data. Do not mass-produce the full action catalog before visual calibration.
5. Record provenance, publication permission and exact file hashes before Git admission; use a non-runtime candidate path under the existing master-asset structure only after reviewing its conventions. No signed URLs, secrets or private face references. Do not replace canonical assets or modify manifests until the candidate passes applicable checks and visual approval.

## Release boundary

Main remains an unreleased source candidate. Issue #10 and the existing stored-motion, runtime-motion, fidelity and atomic gates remain open. No runtime source, asset manifest, dialogue, database or deployment configuration changes are authorized by this handoff. Do not deploy. See [Art direction](ART_DIRECTION.md), [Asset fidelity](ASSET_FIDELITY_STANDARD.md), [deployment policy](../DEPLOYMENT_POLICY.md) and [public roadmap](../../ROADMAP.md).
