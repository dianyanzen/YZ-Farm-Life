# Software and Dependency Matrix

Local tool inventory as of 2026-12-12. Package presence means an import or CLI was checked; it does not mean every package has passed an asset-production task.

| Tool | Observed/pinned version | Status | Notes |
|---|---:|---|---|
| Blender portable | 4.5.17 LTS | Installed; actual Banana V3.1 CPU renders completed | Blender's bundled Python environment left intact |
| CPython | 3.12.10 | Installed; isolated `.venv` used | Do not install into system or Blender Python |
| NumPy | 2.5.5 | Locked/import checked | `requirements.lock` |
| SciPy | 1.18.1 | Locked/import checked | BSD family license; numerical/geometry tooling |
| Trimesh | 5.2.3 | Locked/import checked | MIT; geometry inspection/utilities |
| Shapely | 2.2.0 | Locked/import checked | BSD; GEOS runtime carries separate LGPL terms |
| OpenCV headless | 5.1.0.95 | Locked/import checked | Apache-2.0; avoids GUI dependencies |
| scikit-image | 0.26.0 | Locked/import checked | BSD; image metrics |
| Pillow | 13.0.0 | Locked/import checked | Image IO/QA |
| psutil | 7.2.2 | Locked/import checked | Process metrics |
| FFmpeg | 9.1 Gyan full build | Present and queried | Build has `--enable-gpl --enable-version3`; not bundled; verify FFmpeg and codec licensing for any distribution |
| Khronos glTF Validator | 2.0.0-dev.3.10 | Installed in local npm workspace; candidate GLB validated | Validator reported 0 errors and 0 warnings on current master candidate; informational messages remain |
| glTF Transform CLI | 4.5.1 | Installed and version-pinned | No production optimization result claimed yet |
| Meshoptimizer | Transitive through glTF Transform lock | Present as locked transitive dependency | Not independently deployed or measured as a mesh-quality workflow |
| PyMeshLab | — | Not installed | GPL licensing; add only if a concrete need and distribution boundary are approved |
| KTX Software | — | Not installed | Optional for KTX2 workflows; current PNG/glTF pilot does not require it |

Python pins are in `tools/asset-worker-v2/requirements.in` and `requirements.lock`; Node exact pins and overrides are in `tools/asset-worker-v2/node-tools/package.json` and lockfile. The npm audit was rerun after pinning the nested glob override and reported zero known vulnerabilities at the time of the audit. This is not a permanent security guarantee.

## External dependency controls

- Keep Python dependencies in the project virtual environment; never mutate Blender's embedded Python.
- Resolve versions from the lock files, review license and transitive dependencies before updates, and run package audits before invoking new toolchains.
- Do not execute downloaded repository scripts before source, revision, license, compatibility and behavior review.
- Do not distribute the installed GPL-enabled FFmpeg executable without reviewing the selected build configuration and distribution obligations.
- Khronos Validator and glTF Transform are used locally; output files stay in the isolated Tester Lab.
- No external AI service, Meshy, CUDA, or network service is a runtime requirement.

## References

- [Blender 4.5 Python API](https://docs.blender.org/api/4.5/)
- [Blender 4.5 Manual](https://docs.blender.org/manual/en/4.5/)
- [FFmpeg legal information](https://ffmpeg.org/legal.html)
- [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator)
- [glTF Transform](https://github.com/donmccurdy/glTF-Transform)
- [Meshoptimizer](https://github.com/zeux/meshoptimizer)
- [KTX Software](https://github.com/KhronosGroup/KTX-Software)
- [PyMeshLab](https://github.com/cnr-isti-vclab/PyMeshLab)
