# Private Character Bible boundary — candidate 2026-12-01

Scope: security hardening, pending merge and full QA. No production data accessed.

- Both raw private Bible endpoints require authenticated users on the exact editor allowlist. The resident endpoint retains approved-only default and explicit draft preview for authorized editors. Missing allowlist denies all. Unauthorized requests are rejected before reading files; the player A01 is not a resident.
- Active Phone Warga and encyclopedia fetch the public fictional JSON and use the existing presenter, not the private endpoint. Search and static review found historical rollout documentation and packaging references, not an active player consumer of the raw endpoint. External consumers are unverified. Ordinary logged-in access to raw approved private Bible is intentionally removed. No roster, narrative, public dossier, portrait, quest, save or mapping changes.
- The 12 sections remain available to authorized editors. A future player API must use a separately approved explicit response schema; do not use a raw private Bible. Public dossiers remain public and still require content and rights review.
- Docker context exclusions expanded for ignored private files and common key material at any depth. This does not prove absence of private files under arbitrary filenames, nor scrub past images, build caches or Git history.
- New mocked route test is included in the existing editor API test command. Docker ignore assertion checks pattern presence only; actual context/image testing is required.
- GitHub Actions blocked by owner-reported billing. Do not retry paid runner or disable existing gates; verify offline and in final clean QA checkout. No merge or deployment authorized.
