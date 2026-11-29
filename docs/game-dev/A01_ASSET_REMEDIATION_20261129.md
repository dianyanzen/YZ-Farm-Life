# A01 asset remediation — 29 November 2026

Status: kandidat QA lokal, belum disetujui atau dipromosikan menjadi runtime produksi.

## Perubahan non-destruktif

- Sleep 1–3: tiga pose rebah yang koheren menggantikan kandidat tegak/tidak konsisten pada pemilih QA. Sumber lama tetap tersimpan dan intake menandainya superseded.
- Kopi hitam dan teh hangat: cup tanpa saucer dengan geometri konsisten untuk state penuh, sebagian, dan kosong. Exporter membatasi siluet ke 6×5 piksel serta menempatkan grip pada handle.
- Staging kini otomatis menandai kandidat lama sebagai superseded, memperbarui pointer katalog, dan tidak pernah menimpa PNG lama.

## Provenance image generation

Tool: OpenAI image generation/editing, transparent background. Sumber hasil asli tetap berada di folder generator lokal; salinan ber-padding transparan masuk melalui `stage-a01-frame.mjs` dan tercatat SHA-256 di `yanzen-a01-production-intake.json`.

Prompt intent:

- Sleep: pertahankan identitas dan outfit A01, seluruh tubuh rebah menyamping, mata tertutup, tiga perubahan gerak kecil, tanpa ranjang/latar/objek.
- Kopi/teh: pertahankan gaya pixel-art dan identitas cup, hilangkan saucer, buat state full/partial/empty yang jelas, satu objek terisolasi.

Kandidat aktif terbaru:

- `A01-sleep-1` v02, `A01-sleep-2` v03, `A01-sleep-3` v02.
- `kopi-hitam`: full v02, partial v03, empty v02.
- `teh-hangat`: full/partial/empty v02.

## QA yang dijalankan

- Export 185 body/motion + 12 item + 11 portrait sources: PASS.
- Kontrak pipeline A01 dan resolver motion: PASS.
- TypeScript typecheck: PASS.
- Browser Canvas dan Phaser, desktop/mobile, decode 197 body/item URLs, fallback texture, sleep, konsumsi, save/reload, held-pad: PASS.
- Pemeriksaan alpha bounds cup: seluruh state kopi/teh 6×5 piksel.

## Gate yang masih wajib

Promosi produksi tetap dilarang sampai visual review menyetujui kandidat, Sit memiliki sumber duduk dan hip contact yang benar, migrasi atomic global selesai, serta seluruh `npm run qa:release` lulus pada SHA final.
