# Toolchain and references

Pin verified versions on the actual workstation. Start with supported Blender LTS and compatibility-test add-ons; no version is assumed installed.

| Tool | Stage | Role |
|---|---|---|
| Blender built-ins | all | sculpt, modeling, UV, texture paint, armature, animation, orthographic rendering, Python |
| MPFB | base mesh | parametric humanoid; customize identity |
| RetopoFlow | retopology | guided surface retopo; GPL source, commercial distribution/support also exists |
| Rigify | rigging | generated humanoid control rig |
| CloudRig | rigging | Studio rig-generation alternative/enhancement if compatible |
| Easy Weight | skinning | weight editing and checks |
| Pose Shape Keys | deformation | pose corrective shapes |
| Rokoko Blender plugin | motion | optional retargeting; check service and motion licenses |
| Sprite Sheet Maker | render | candidate baking; compare native bpy |
| SpriteForge (arqsbo3d) | render | batch multi-direction sprites; validate pivot/asymmetry |
| Pixelorama | finish | pixel edits and playback |
| Blender MCP | automation | optional interactive control; local only; not artist review |
| Blender CLI + bpy | automation | preferred reproducible headless QA |

Sources:
- https://studio.blender.org/tools/artist-guide/asset-creation/modeling
- https://studio.blender.org/tools/pipeline-overview/asset-creation/rigging
- https://studio.blender.org/tools/addons/overview
- https://extensions.blender.org/add-ons/mpfb/
- https://github.com/CGCookie/retopoflow
- https://docs.blender.org/manual/en/latest/addons/rigify/index.html
- https://studio.blender.org/tools/addons/cloudrig/introduction
- https://studio.blender.org/tools/addons/easy_weight
- https://studio.blender.org/tools/addons/pose_shape_keys
- https://support.rokoko.com/hc/en-us/articles/4410463481489-Retarget-an-animation-in-Blender
- https://extensions.blender.org/add-ons/sprite-sheet-maker/
- https://github.com/arqsbo3d/spriteforge
- https://github.com/luan/spriteforge
- https://github.com/ahujasid/mcp-for-blender
- https://developers.openai.com/plugins/build/skills

Do not redistribute external code, motion or textures unless permitted. Record licenses and attribution. Audit external skills before installation.
