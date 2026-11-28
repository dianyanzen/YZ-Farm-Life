# TMP — Inbox aset manual YZ Farm Life

Tempat transit upload artwork dari ChatGPT/Image Generation. Pemilik dapat mengunggah PNG asli melalui GitHub tanpa Codex; integrator menggunakan Git blob yang sudah tersedia di repository untuk menempatkan aset ke master tanpa mengirim ulang atau mengubah byte.

## Upload berikutnya

1. Buka folder `tmp/` pada branch `main`, pilih **Add file → Upload files**.
2. Ekstrak paket ZIP di perangkat. Unggah **file PNG individual asli**, bukan ZIP, screenshot, atau JPEG preview. Gunakan nama unik sesuai manifest; subfolder batch boleh digunakan.
3. Pertahankan resolusi, transparansi, nama file dan SHA-256. Dilarang spritesheet, gambar gabungan, foto pribadi, save, kredensial, atau data rahasia.
4. Commit dengan pesan `chore(assets): upload candidate artwork to tmp [skip vercel]`. Upload bukan izin deployment.

## Prosedur integrasi

- Inbox bukan direktori runtime atau master dan tidak boleh digunakan loader.
- Cocokkan Git blob dengan byte lokal terverifikasi atau baca byte untuk memeriksa SHA-256, PNG, dimensi dan alpha. Review fidelity, skala, serta kontinuitas.
- Pindahkan blob yang sudah diverifikasi ke master yang tepat. Pertahankan aset lama, NPC lain, save dan database; jangan menimpa master berbeda tanpa audit dan persetujuan.
- Perbarui manifest dan katalog, jalankan QA yang relevan. Status kandidat bukan persetujuan runtime.
- Setelah path master dan SHA terverifikasi, bersihkan hanya salinan transit dari batch tersebut. Simpan README dan file lain yang belum diproses. Git history menyediakan pemulihan upload asli.
- Jangan menjalankan deployment dari intake; ikuti kebijakan rilis repository.

## Checkpoint — A01 body masters, 28 November 2026

Empat PNG individual 1024×1536 RGBA berhasil diimpor sebagai kandidat master pada commit `5787a43644ad531be1edf3b79bb38bc04e61210a`, dengan Git blob SHA dan SHA-256 yang identik dengan paket asli. Alpha maksimum 254 pada seluruh file, dan review alpha edge, outfit serta runtime tetap pending. Katalog dan indeks karakter diperbarui; full checkout QA belum dijalankan.

| File | Git blob SHA |
| --- | --- |
| body-back.png | 7687019906ef60f45fbe33ed2aa0f4e1e2ea2717 |
| body-front.png | de21f06ae44096154d6145965c947cc79722ab38 |
| body-left.png | 51bcae40939af1a51fa6c7e44462ad5df2b9cc50 |
| body-right.png | 4542e2c65191eb80b7255aad408d3fa55127cdb3 |

Master: `game-assets/masters/characters/A01/identity-v2/`. Manifest: `game-assets/catalog/yanzen-identity-v2-batch-001.json`. Portrait-front, happy (batch 001), dan worried (batch 002) masih menunggu binary. Tidak ada aktivasi runtime.

ZIP dan tujuh file hasil ekstrak batch tubuh telah diproses dan salinan transit dibersihkan setelah verifikasi master. Seluruh upload awal dapat dipulihkan dari commit `5787a43644ad531be1edf3b79bb38bc04e61210a`. Folder siap menerima batch berikutnya.

## Checkpoint — A01 portrait upload

11 portrait candidates stored under canonical master paths with original Git blob SHA preserved. Full binary SHA-256, PNG decode, dimensions, alpha and fidelity QA pending (connector cannot read >1 MB binary). This is candidate storage, not technical admission or runtime approval. Mapping and upload provenance: `game-assets/catalog/yanzen-identity-v2-batch-003.json`. Keep originals in Git history; only identical transit paths may be removed after destination verification. Do not use these masters as approved production references before QA.

Destination metadata verification: all 11 source and destination blob SHAs and sizes matched at commit `c317c54703c51fe1f086c727c9a339a0ad471666`. Identical TMP transit copies removed, originals recoverable from upload commit `a04f405bf832e3729ba442e83a60973c54a5fec6`. Binary/visual QA remains pending. Inbox ready for next approved batch.
