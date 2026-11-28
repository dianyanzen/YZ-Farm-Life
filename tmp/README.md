# TMP — Inbox aset manual YZ Farm Life

Folder ini disediakan atas instruksi pemilik (28 November 2026) sebagai tempat transit upload artwork dari ChatGPT/Image Generation. Konektor ChatGPT dapat menulis dokumentasi GitHub, tetapi belum berhasil mentransfer byte PNG asli; pemilik dapat mengunggah file langsung melalui GitHub tanpa Codex.

## Upload

1. Buka folder `tmp/` pada branch `main`, pilih **Add file → Upload files**.
2. Ekstrak paket ZIP dari ChatGPT di perangkat. Unggah PNG individual asli, bukan preview JPEG atau screenshot. Untuk batch A01, gunakan subfolder `tmp/A01/identity-v2/` jika memungkinkan, atau upload ke root tmp dengan nama unik.
3. Pertahankan nama file, resolusi, transparansi dan SHA-256. Jangan upload spritesheet, gambar gabungan, foto pribadi, kredensial, save atau data rahasia.
4. Commit dengan pesan `chore(assets): upload A01 candidates to tmp [skip vercel]`. Upload bukan izin deployment.

## Batch pertama — A01 body masters

| File | Tujuan master setelah QA | SHA-256 yang diharapkan |
| --- | --- | --- |
| body-front.png | game-assets/masters/characters/A01/identity-v2/body-front.png | 4e602b543e9a1d6a15e611e4cdbc6e14798c2f70729e50ae171dcb93d05d0615 |
| body-left.png | game-assets/masters/characters/A01/identity-v2/body-left.png | cf956cc204ebb77c01ecc37d1661bda59b438a257d873b84b83d2aff7f8e0284 |
| body-right.png | game-assets/masters/characters/A01/identity-v2/body-right.png | b4813920d7b4e03acf620a1af237ec92bc4474666d3fcefc686bf82e38e2966b |
| body-back.png | game-assets/masters/characters/A01/identity-v2/body-back.png | ec564a7e1304184139b0d412319aefb33c00216f6587d09763928c4063b09cc0 |

Keempat file diharapkan PNG RGBA 1024×1536. Manifest batch 001 terbaru sebelumnya tercatat pada commit 3058e1b2b6dd81de59a21518de8ed22ccd0e0827 di branch kandidat Phase 7. Cocokkan manifest terkini sebelum impor.

## Workflow integrasi

- Inbox bukan katalog master, bukan direktori public, dan bukan sumber runtime. Jangan referensikan tmp pada loader atau gameplay.
- Setelah upload, verifikasi blob, signature PNG, dimensi, alpha, SHA-256, visual fidelity, orientasi tas dan konstruksi pakaian.
- Impor byte asli ke path master yang tepat hanya setelah validasi; jangan menimpa master berbeda tanpa keputusan pemilik dan rollback. Perbarui manifest, ledger review dan indeks kategori/aset. Jangan menandai runtimeApproved sebelum QA.
- Pertahankan aset lama dan NPC lainnya. Tidak ada perubahan save/database, deployment, atau runtime dari upload inbox saja.
- Setelah master terverifikasi dan backup/riwayat aman, bersihkan salinan transit yang telah diintegrasikan; pertahankan README ini. Jangan hapus file yang belum diimpor.
- Jika katalog atau build memasukkan tmp, kecualikan folder ini dari proses tersebut sebelum promosi. Gate release tetap berlaku.

Status awal: menunggu upload binary oleh pemilik. Tidak ada klaim aset telah diimpor.

## Checkpoint penerimaan ZIP — 28 November 2026

- Paket `tmp/A01-v2-four-body-import.zip` (6.118.677 byte) diterima pada main. Git blob SHA-1 `55ba98cee4b513423639d98d593d4b8a2f17cca4` identik dengan paket lokal ChatGPT; integritas ZIP/CRC dan SHA-256 keempat PNG di dalam salinan identik tersebut lulus. Dimensi masing-masing 1024×1536 RGBA.
- Konektor dapat memeriksa metadata ZIP tetapi tidak dapat mengekstrak binary ZIP di server GitHub atau mengirim byte PNG dari lingkungan lokal. Fetch blob gagal UTF-8 dan fetch contents base64 untuk ZIP mengembalikan isi kosong. Master individual belum diimpor; runtimeApproved tetap false.
- Untuk integrasi sepenuhnya melalui konektor, unggah **empat PNG terpisah hasil ekstrak**, bukan ZIP, langsung ke `tmp/`: body-front.png, body-left.png, body-right.png, body-back.png. Setelah itu integrator dapat menggunakan blob SHA yang sudah berada di repository untuk membuat tree master tanpa upload ulang binary. Verifikasi checksum terhadap manifest atau blob lokal identik; regenerasi indeks dan QA masih wajib.
- Pertahankan ZIP sampai seluruh file master individual terverifikasi; jangan hapus upload asli sebelum itu. Tidak ada aktivasi runtime atau deployment dari checkpoint ini.

## Intake processing

Four separate PNG uploads verified against original ZIP and manifest. Master tree and catalog updated as candidates; no runtime activation. Archive and intake files retained until post-commit master verification. Continue uploading original individual PNG files here.
