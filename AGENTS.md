# AGENTS.md — YZ Farm Life

## 1. Batas project dan keputusan
Repository privat `dianyanzen/YZ-Farm-Life` khusus Sundanese Cozy Farming RPG di Pasirluyu, Bandung. Pemilik menentukan visi dan persetujuan strategis. Jangan mengubah repository/project Yanzen-E-Farmer yang dihibernasikan.
Kandidat migrasi belum dirilis. Ikuti `docs/DEPLOYMENT_POLICY.md` dan skill `.agents/skills/yz-farm-deployment/SKILL.md`: project staging yang sudah ada, QA sebelum merge main/relink/deploy, isolasi alias, rollback, tanpa preview rutin, project/domain baru, perubahan database/RLS/save atau kredensial tanpa izin. Konflik instruksi pemilik dan repository wajib dicatat serta disinkronkan sebelum rilis; jangan menebak target.

## 2. Sumber kebenaran
- Runtime dan tes: `src/app/game/`, `src/lib/game/model.ts`, `src/lib/game/personal-quests.ts`, `src/lib/game/phone-story.ts`, save schema. Proposal bukan fitur aktif.
- **248 NPC canonical:** `game-assets/catalog/npc-public-roster.json`, `public/game/data/npc/index.json`. ID, nama, profesi, portrait key dan fingerprint terkunci; perubahan hanya atas persetujuan pemilik dan audit.
- Character Bible 12 kategori: `public/game/data/npc/{ID}.json`, draf fiksi; wiki `docs/game-dev/characters/{ID}.md` diturunkan dari JSON. Jangan menghapus daftar atau menambah data pribadi. Public JSON bukan penyimpanan rahasia.
- Legacy aktif: `game-assets/catalog/cast.json` dan `game-assets/characters/profiles/`. Hubungan ke 248 hanya lewat `approvedLegacyId` yang disetujui manual; jangan mencocokkan berdasarkan nama, ID atau potret saja.
- Rencana 30 kecamatan/151 kelurahan belum berarti playable. Dokumen historis tidak mengalahkan standar aktif.

## 3. Hard rules aset dan gameplay
**100% individual assets, master dan runtime:** satu entitas/instance, varian, pose, arah, ekspresi atau frame per file. Dilarang spritesheet, atlas, contact sheet sebagai aset, cutting/cropping, multi-frame WebP, packed runtime, crop sub-rectangle drawImage, CSS background-position untuk ekspresi, sharing lintas entitas dan salinan byte-identik sebagai akal-akalan. Loader membaca file individual. Legacy yang masih digunakan = LEGACY_BLOCKED_FOR_NEW_USE hingga pengganti lulus QA.
**Original Detail Lock:** analisis visual tiap aset secara individual; pertahankan detail, identitas dan kualitas asli. Migrasi wajib faithful recreation tanpa cutting; perubahan fundamental membutuhkan persetujuan pemilik. Baca `docs/game-dev/ASSET_FIDELITY_STANDARD.md`; bukti fidelity terpisah dari technical admission dan runtime QA.
**Height lock:** ukuran tubuh Yanzen konsisten di semua animasi/lokasi/renderer; grid 20px dan idle 24×32px (verifikasi kode). Ukur body-only alpha bounds, foot pivot dan proporsi; pose berdiri ekuivalen toleransi 0–1 px pada world scale. Tidak stretch/zoom; perubahan siluet karena gerakan wajar boleh.
**Visual:** hangat, natural, Sunda/Bandung, tidak ramai; fungsi, perspektif, density, pintu, footprint, collision, jalur dan interaksi harus sesuai gambar. Standar indoor/outdoor sama. Scale lab dan rumah Yanzen sebagai pilot; jangan generate ulang massal.
**Retensi:** KEEP/POLISH/REDESIGN/FUTURE_KEEP/ARCHIVE/QUARANTINE/REMOVE_CANDIDATE. Jangan hapus master, aset referensi/ekspansi berkualitas, atau aset aktif tanpa audit dependensi, QA pengganti, rollback dan persetujuan pemilik terpisah. Master yang memiliki ekspor runtime simpan di `game-assets/masters/`, bukan public. Regenerasi katalog dan indeks kategori setelah perubahan media.

## 4. Routing skill dan standar (baca yang relevan)
Root dokumen domain: `docs/game-dev/`; root skill: `.agents/skills/`. Jangan membaca seluruh koleksi untuk tugas sederhana.
- **Setiap pekerjaan aset:** `yz-farm-atomic-assets/SKILL.md`, `ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md`, `YANZEN_ANIMATION_SCALE_AUDIT_20261124.md`; `yz-farm-art-director/SKILL.md`, `YZ_VISUAL_IDENTITY_BIBLE.md`, `ASSET_REDESIGN_LIFECYCLE.md`, `ASSET_VISUAL_AUDIT_20261123.md` sebagai baseline, bukan verdict terkini. Untuk karakter/furnitur/interior/rumah/gudang baca `WORLD_SCALE_AND_PROPORTION_STANDARD.md`. Tetapkan fungsi, skala, footprint dan akses sebelum generate; uji mobile dan Canvas/Phaser.
- **Potret aktif Ryan/Ayu/Nani/Widi/Inggit:** `ACTIVE_NPC_PORTRAIT_STANDARD.md` dan `tests/game-active-portrait-standard.mjs`. Potret profesi bukan ekspresi dialog; pertahankan pilihan Widi PR #43 (256px, bukan kandidat 512px); uji mobile/sprite dunia.
- **Pedagang dan seluruh lokasi:** `SUNDANESE_COZY_MERCHANT_STANDARD.md`. Widi baseline interaksi; Iyan NPC independen di depan lapak, Ayu/Widi frontage, Inggit boleh di balik konter. Komponen/katalog/dialog/transaksi bersama tanpa menghilangkan suara tokoh. Atomic assets dan canonical NPC tetap wajib.
- **Setiap teks pemain:** `humanizer/SKILL.md` (upstream dan lisensi terkunci, jangan diedit), `yz-farm-dialogue/SKILL.md`, `GAME_TEXT_STYLE_GUIDE.md`, `PLAYER_DEVELOPER_CONTENT_BOUNDARY.md`. Bahasa Indonesia alami, dialek Sunda secukupnya, dialog kontekstual, bukan jargon atau template. Humanizer editorial development, tidak ada AI runtime atau pengiriman save/dialog pemain ke layanan AI.
- **Warga/Kronik:** tambah `yz-farm-encyclopedia/SKILL.md`, `NPC_PUBLICATION_POLICY.md`, `YZ_PHONE_WARGA_KRONIK.md`. Satu menu Warga, allowlist `wargaPlayerView`, jangan tampilkan 12 kategori mentah, ID, JSON, draf, catatan internal. Akses profil tanpa pengumuman level; bondLevel mengatur progres, bukan akses umum. Kronik hanya kejadian save. Kameo P01/P02: fakta publik bersumber, konflik sumber dicatat; jangan mengarang motif, psikologi, kisah intim atau dukungan politik.
- **Quest NPC:** `QUEST_ASSETS_ACTIONS_PASIRLUYU.md`. Aset misi di rumah pemilik, kecuali dua pot Nani di gang. Render/collision/interaksi hanya saat quest diterima belum selesai. Akses rumah saat quest aktif 07.00–20.30 walau bond 0 atau NPC di luar; cabut sesudah selesai tanpa mengubah kedekatan. Jaga route NPC, prasyarat, idempotensi reward, reset newGame() dan save lama.
- **Cutscene:** `NPC_QUEST_CUTSCENE_CONCEPT.md` dan `yz-farm-cutscene/SKILL.md` saat relevan. Tujuh kandidat masih konsep; trigger/video/runtime baru memerlukan instruksi eksplisit. Video Google Flow dibuat/diserahkan pemilik.
- **Rilis:** deployment skill dan policy adalah satu sumber aturan; jangan gunakan petunjuk historis satu-repo.

## 5. Workflow dan quality gate
Analyze → Design → Plan → Implement → Test → Review → Document → Deploy → Verify.
Temukan consumer aktif, data canonical, referensi dinamis dan dependensi sebelum perubahan. Utamakan diff kecil, aksesibilitas/tap/keyboard, collision/pathfinding, keamanan, performa, kompatibilitas save. Jangan ubah ID, flags, mekanik, ekonomi, jadwal atau skema save diam-diam; jangan edit 248 JSON untuk perubahan presentasi.
Gunakan tes terkait selama development; `npm run qa:check` untuk QA menyeluruh, `npm run qa:release` untuk kandidat build (lihat deployment policy). Untuk Warga cek `tests/game-portraits-ui.mjs`; aset/gameplay perlu screenshot before/after, navigasi, collision, ketajaman, overlap, mobile, Canvas dan Phaser. Audit katalog, regresi save, login/save dan SHA aktual kedua target sebelum rilis. Dokumentasi saja tidak membuktikan runtime; laporkan PASS/FAIL/NOT RUN, blocker, keputusan tanpa arahan pemilik dan rollback. Jangan klaim bebas bug atau selesai tanpa bukti.

## AI Game Studio — workflow review
## Workflow AI Game Studio
Gunakan `docs/game-dev/AI_GAME_STUDIO.md` untuk routing skill dan peran reviewer. Untuk review perubahan gameplay, aset, keamanan, UI atau kesiapan rilis, gunakan `.agents/skills/yz-farm-quality-review/SKILL.md`. Subagent opsional; kebijakan wajib di dokumen ini tetap berlaku.
