# A01 V3 calibrated full-shaft impact correction — 2026-12-04

Status: IMPACT_BLOCKOUT_CONTACT_PASS / SINGLE_STEP_KEY_ONLY / NOT_ADMITTED. Source SeatContact SHA256 45b1d9a7de24fbfed387544d186e1b495e95c6ca39c823ef7d12188f2890ed31. Selected candidate SHA256 9bb868474b8c7c0990bda7ab29d93becb9f8ab990d725b6d435938dc8007d462. P0 hoe blockout SHA256 a8e5157d98a2d573c531bae11f05568bbbd467be0480b77f40e27c8fb995f2be. No new Meshy credits, Blender, main changes or deployment.

## Root cause and calibrated sockets

A full 1.6-unit diagnostic capsule through the original curl center along bind Y intersects 217 left and 139 right nondegenerate triangles selected by any dominant-hand vertex. Rigid distal-only geometry can be clear while mixed-weight hand geometry intersects. Tested 7925 offset/axis combinations per hand, with 464 left and 520 right projected eligible solutions. Verified selected axes using exact segment-triangle distance. Radius .018, no scale change. Chosen bind-space sockets:
- Left center [0.58,0.9069294476391798,0.06405926168246802], axis [0,0.9659258262890682,0.25881904510252074], reference min distance .021373477.
- Right center [-0.58,0.909,0.05633185507215548], axis [-0.25,0.9330127018922193,-0.25881904510252074], reference min distance .020475535.
These are calibrated bind-mesh references, not proof of physical grasp.

## Coupled search and actual tool fit

Fixed 1.15-unit shaft, .018 radius, left/right local y .82/1.01. Search 144 target configurations across four hip/torso stances; 35 met reach, extension proxy and upper-arm thresholds. Initial minimum-cost candidate passed full capsule, extension proxies 1.52/1.41 degrees. Exhaustive ranked evaluation of the same 35 eligible poses yielded 13 full-capsule/floor passes. Selected a more forward grip and reduced forearm displacement, not the minimum-extension candidate. Selected extension proxies 2.7953/23.5820 degrees. Both grip centers forward of body, z .315714/.261429. Upper-arm changes 38.74/60.39 degrees, forearm changes 62.88/38.38 degrees; wrist world rotation changes 80.43/113.06 degrees remain visual-review concerns. No hip drop or extra torso lean needed in selected solution; only six arm rotation tracks changed at Hoe_Pilot phase 2. Other nine clips, other Hoe keys, original BIN prefix, base mesh, morphs, skeleton and textures verified unchanged after reloading saved GLB.

Selected pose reloaded QA: zero full shaft capsule triangle intersections; closest surface distance .0202413995; max grip error 2.78e-8 model units; max axis error 4.68e-6 degrees; body floor .0010000064; left/right foot minima .0010000064/.0010369229. Actual existing P0 hoe blockout fitted using 720 shaft twist angles. Selected twist 75.5 degrees; rotation xyzw [-0.2533613133878324,0.5899473326157496,0.08506830377387373,0.7619275380972856]; translation [0.35,0.025,0.55]. Minimum blade/tool height -0.0000312327 model units, within -.001 numerical floor tolerance. Zero conservative body triangle AABB overlaps with blade in tool-local coordinates. This is plane contact with diagnostic blockout, not actual soil collision or full motion. Four independent 512x512 RGBA body sprites rendered at 25 degrees, fixed 220 px/model unit and anchor 256/448. Depth-composited tool images are QA only. Visual review: forward grip improved, but upper arm/hand posture still needs polish. No physical grasp, individual thumb control, self-collision, trajectory, Khronos, browser/runtime or release approval. Preparation/recovery keys remain unchanged and unverified with calibrated full shaft.

## Local handoff

A01_V3_HoeImpact_Correction_Package.zip (25 files, ZIP integrity PASS), SHA256 eef765afe146dd77ff0462f868dd45ff43f5dc8fda575e9493544e9befe71b89. Exact source, diagnostic reports, GLB, four body sprites, previews and original P0 hoe blockout. Executed script SHA256:
- a01_grip_axis_calibration.py 8b43d30b022ef755fc948a3f08e8916dee7991cef6b9177a766f4b993db90e3c
- solve_fullbody_ranked.py c7e83bce6bc5f33551d2c1499aa5369f9e6b19923ac55ce343544b81b6b6f993
- apply_impact_candidate.py 2b591af6418e464d3f38e2d90d86d0b11ea4e9313f530457e099b125175397cf

Source and binary package remain local, documentation only committed in this checkpoint. Next: solve preparation and recovery using same calibrated sockets and fixed tool; test continuous trajectory, body self-collision and actual visual grip. Keep all original masters and existing PR #20.
