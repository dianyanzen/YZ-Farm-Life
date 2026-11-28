---
name: yz-farm-quality-review
description: Review changes to YZ Farm Life gameplay, UI, assets, save/auth, or release readiness; inspect regression risks and actual QA evidence before merging. Not for routine copy edits alone.
---

# Review kualitas YZ Farm Life
1. Baca AGENTS.md dan diff terhadap base yang tepat; pastikan repository game, bukan pertanian. Pilih skill domain yang berlaku dan telusuri jalur runtime, bukan hanya dokumen desain.
2. Untuk aset, periksa bukti original-versus-candidate sesuai `docs/game-dev/ASSET_FIDELITY_STANDARD.md`; standalone review dan technical admission bukan fidelity atau runtime approval. Periksa invariant yang tersentuh: identitas NPC canonical, atomic assets dan scale/pivot, collision/interaksi Canvas dan Phaser, mobile/keyboard, quest reward idempotency, save lama, ownership/RLS, secret dan pemisahan konten pemain/developer.
3. Gunakan subagent reviewer bila tersedia dan manfaatnya jelas. Minta temuan dengan severity, file/simbol, dampak, reproduksi atau bukti, serta tes yang kurang. Reviewer tidak mengedit atau deploy.
4. Jalankan tes yang sesuai dari package.json dan AGENTS.md; untuk rilis ikuti docs/DEPLOYMENT_POLICY.md tanpa pengecualian. Jika akses runtime/Server 7 tidak tersedia, tandai NOT RUN. Jangan mengarang hasil atau mengubah tes untuk menyembunyikan bug.
5. Laporkan PASS/FAIL/BLOCKED/NOT RUN per gate, SHA, blocker, keputusan tanpa arahan pemilik, dan risiko residual. Perbaikan oleh parent agent; ulangi tes terkait. Jangan merge runtime atau deploy jika gate wajib belum lulus. Blocker review/rilis tidak menghentikan implementasi, tes dan PR draft yang independen. Ikuti AGENTS.md §1A; perbaiki temuan dalam scope tanpa meminta approval teknis rutin, ulangi tes terkait dan catat temuan yang membutuhkan keputusan pemilik. Reviewer opsional; parent dapat melakukan review sendiri jika subagent tidak tersedia.
