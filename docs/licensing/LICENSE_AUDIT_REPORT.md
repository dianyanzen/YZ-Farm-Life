# License activation audit — 2026-12-01

Status: BLOCKED pending rights review. Public repository; root LICENSE absent at audit. Existing readiness policy proposes MIT for approved original software only. Character packs use LicenseRef-YZ-Owner-Review; no public reuse grant established. Source catalog lists five CC0 and three restricted candidates; two Kenney packs marked reviewed. Humanizer MIT notice exists. No exhaustive scan or clean-clone test performed.

## Required local evidence
1. Record exact commit and tracked file inventory (`git ls-files`).
2. Run ScanCode Toolkit on an isolated clean checkout; review file-level findings and unknowns manually. Keep sensitive reports local.
3. Run Syft or equivalent SBOM and verify all lockfile dependency licenses and notices.
4. Map asset hashes to original sources, rights, and redistribution approval; review AI references, geographic data, fonts and audio. Verify restricted packs are absent or authorized.
5. Complete history/security review per docs/OPEN_SOURCE_READINESS.md. Never publish sensitive findings.
6. Obtain owner approval of explicit code allowlist; separate mixed files; publish unmodified MIT text for approved scope and SPDX metadata; retain upstream notices. Validate clean clone with synthetic fixtures.

No deployment or license grant is authorized by this report. No gameplay or asset changes.
