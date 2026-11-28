A01 v2.0 — four body candidate masters
Branch: fix/phase7-main-qa-windows-20261128
Manifest-only commit: 3058e1b2b6dd81de59a21518de8ed22ccd0e0827

From the existing Git checkout, ensure clean working tree and switch to the candidate branch. Pull fast-forward only. Run:
  node /path/to/extracted/import-four.mjs .
The subset importer validates exact binary and GitHub manifest, refuses differing overwrites, and preserves the face/happy entries and old runtime artwork. Regenerate assets:index and assets:categories per repository instructions, review diff and stage candidate PNGs and relevant generated indexes. Commit/push candidate branch, then verify remote blobs against checksums. Update manifest import status only after verification. No deploy or merge before QA.
Original PNGs preserved. Alpha edge artifacts and outfit continuity QA pending. The two turnaround sheets are excluded.
