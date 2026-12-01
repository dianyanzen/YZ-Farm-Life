# YZ Farm Life

**Sundanese Cozy Farming RPG & Life Simulation**

*Tentang sebuah permainan yang pernah aku cintai, sebuah masa kecil yang aku rindukan, dan sebuah tempat yang ingin aku hidupkan kembali.*

## English overview

YZ Farm Life is an actively developed cozy farming RPG and life simulation inspired by rural Sundanese culture and childhood memories of Pasirluyu, Bandung, Indonesia. The project combines traditional village life with modern technology, using Next.js, TypeScript, Phaser, and Supabase.

The repository contains practical development workflows for automated testing, 2D sprite and asset validation, and controlled release verification. These workflows are being evaluated for reuse by independent game developers. The project is early in adoption; no claims of broad external usage or production readiness are made.

- **Local development:** Node.js 24, `npm ci`, then `npm run dev` with an isolated development environment. Never use production credentials. Some private data and assets are intentionally not distributed; a clean public setup may require further work.
- **Quality checks:** `npm run qa:check` and `npm run qa:release` where prerequisites are available. Report missing prerequisites or failed gates honestly.
- **Contributions:** [CONTRIBUTING.md](CONTRIBUTING.md).
- **Security reporting:** [SECURITY.md](SECURITY.md).
- **Licensing and readiness:** [docs/OPEN_SOURCE_READINESS.md](docs/OPEN_SOURCE_READINESS.md). Public visibility is not an open-source license. The proposed license scope must be reviewed before activation.
- **Project status:** development in progress; planning-only areas are not playable, and deployment requires the existing release gates.

## Dari hati sang pencipta

Ada dua alasan mengapa aku ingin membuat YZ Farm Life.

Yang pertama adalah pengalaman bermain Harvest Moon, terutama Friends of Mineral Town. Bagiku, Harvest Moon bukan sekadar permainan tentang menanam, memanen, dan mencari uang. Ada perasaan nyaman ketika menjalani kehidupan sederhana di sebuah desa, mengenal penduduknya, merawat kebun, dan menantikan hari berikutnya. Dunia kecil itu membuatku merasa memiliki kehidupan lain yang bisa aku jalani dengan caraku sendiri.

Yang kedua, dan yang jauh lebih personal, adalah kerinduanku terhadap masa kecilku di Pasirluyu, Bandung.

Dulu, Pasirluyu yang aku kenal masih menyimpan begitu banyak keindahan alam. Sawah, ladang, hamparan hijau, dan suasana pedesaan Sunda masih menjadi bagian dari kehidupan sehari-hari. Ada ketenangan dan kehangatan yang kini semakin sulit aku temukan di tengah perkembangan kota.

Waktu terus berjalan. Bandung tumbuh, bangunan bertambah, dan sawah semakin sulit ditemukan. Aku memahami bahwa perubahan adalah bagian dari kehidupan. Namun, ada bagian dari masa lalu itu yang tetap ingin aku simpan. Aku merindukan suasana Sunda yang akrab, kehidupan yang dekat dengan alam, dan kesederhanaan yang dahulu terasa begitu biasa, tetapi sekarang menjadi sesuatu yang berharga.

Aku tidak bisa memutar kembali waktu atau mengembalikan Pasirluyu persis seperti dahulu. Tetapi melalui game ini, aku ingin membangun sebuah dunia yang mampu menghidupkan kembali perasaan itu.

Aku ingin ada tempat di mana kita masih bisa melihat sawah yang hijau, berjalan di pematang, beristirahat di saung, memancing di sungai, menikmati kopi di warung, dan mengenal orang-orang di sekitar kita. Tempat di mana rumah, kebun, pasar, makanan, bahasa, dan kebiasaan masyarakat membawa kehangatan budaya Sunda.

Aku juga tidak ingin dunia ini berhenti di masa lalu. Teknologi tetap hadir: kita bisa menggunakan HP, berkomunikasi, dan menikmati kemudahan kehidupan modern. Bagiku, kemajuan tidak harus menghilangkan identitas, dan teknologi tidak harus membuat kita kehilangan kedekatan dengan alam maupun sesama.

YZ Farm Life adalah caraku mempertemukan dua hal yang aku cintai: pengalaman bermain Harvest Moon dan kenangan tentang tanah tempat aku tumbuh.

Mungkin game ini tidak akan pernah bisa mengembalikan masa kecilku. Namun, aku berharap setiap kali memasuki dunia ini, aku bisa merasakan sedikit kehangatan yang dahulu aku kenal. Dan semoga orang lain yang memiliki kerinduan serupa juga bisa menemukan tempat untuk pulang, meskipun hanya di dalam sebuah permainan.

**Untuk Pasirluyu yang pernah aku kenal, untuk Bandung yang aku cintai, dan untuk suasana Sunda yang selalu aku rindukan.**

— Sang pencipta YZ Farm Life

## Visi dunia

Bandung adalah fondasi geografis game ini, tetapi pedesaan Sunda adalah jiwanya. Dunia YZ Farm Life merupakan interpretasi fiktif yang terinspirasi oleh kenangan masa kecil dan budaya Sunda, bukan replika Kota Bandung saat ini maupun rekonstruksi sejarah yang persis.

- **Nostalgia Harvest Moon:** kehidupan sederhana, pertanian, hubungan sosial, kebebasan bermain, dan rasa memiliki.
- **Identitas Sunda:** sawah, ladang, alam, rumah, warung, kuliner, bahasa, tradisi, dan kehidupan masyarakat yang hangat.
- **Tradisi berdampingan dengan teknologi:** HP dan teknologi modern tetap menjadi bagian dunia tanpa menghapus suasana pedesaan.
- **Dunia yang hidup:** pertanian, peternakan, memancing, perdagangan, hubungan sosial, eksplorasi, serta cerita yang berkembang.
- **Visual orisinal:** detailed HD pixel art bernuansa Sunda, aset individual, material alami, dan lingkungan fungsional. Harvest Moon adalah inspirasi pengalaman bermain, bukan sumber aset untuk disalin.

Pasirluyu adalah titik awal. Pengembangan wilayah Bandung dilakukan bertahap, satu RW pada satu waktu sesuai keputusan pemilik, tanpa mengorbankan kedalaman kehidupan di setiap wilayah. Rencana wilayah bukan klaim bahwa wilayah tersebut telah playable.

## Project & pengembangan

Repository publik khusus YZ Farm Life. Visibilitas publik tidak otomatis memberikan hak distribusi ulang; lihat [status lisensi dan persiapan open-source](docs/OPEN_SOURCE_READINESS.md). Aplikasi pertanian Yanzen-E-Farmer tetap berada di repository terpisah dan dihibernasikan; jangan mengubahnya dalam pengembangan game.

| Komponen | Keterangan |
| --- | --- |
| GitHub | [YZ Farm Life](https://github.com/dianyanzen/YZ-Farm-Life) |
| Vercel | [yanzen-fl.vercel.app](https://yanzen-fl.vercel.app/) — target publik, bukan pernyataan bahwa kandidat terbaru telah dirilis |
| Docker Server 7 | DEV/QA internal melalui HTTP pada LAN tepercaya; lihat kebijakan deployment |
| Stack | Next.js, React, TypeScript, Phaser, Canvas |
| Database | Supabase PostgreSQL, Auth dan Row Level Security |

Gunakan Node 24:

```bash
npm ci
npm run dev
npm run qa:check
npm run qa:release
```

Jalankan perintah sesuai kebutuhan: `dev` untuk pengembangan lokal, `qa:check` untuk pemeriksaan, dan `qa:release` untuk QA lengkap serta build kandidat. Server 7 menyimpan bukti QA berdasarkan SHA. Docker boleh menjalankan kandidat untuk QA internal; Vercel hanya menerima kandidat final yang lulus seluruh gate wajib. Jangan menjalankan migrasi database lama di live, gunakan environment lokal yang sesuai, dan jangan commit secret.

## Dokumentasi pengembangan

- [AGENTS.md](AGENTS.md) — mandat pemilik dan aturan pengembangan aktif.
- [Deployment policy](docs/DEPLOYMENT_POLICY.md) — QA, Docker, Vercel, dan release gate.
- [Sundanese Cozy Merchant Standard](docs/game-dev/SUNDANESE_COZY_MERCHANT_STANDARD.md) — standar visual dan pedagang.
- [Standalone Game Migration](docs/game-dev/STANDALONE_GAME_MIGRATION_20261126.md) — riwayat migrasi.
- [Work Order #10](https://github.com/dianyanzen/YZ-Farm-Life/issues/10) — pekerjaan QA/release yang tercatat aktif dalam mandat 29 November 2026.

Catatan historis: migrasi 26 November 2026 berasal dari Yanzen-E-Farmer; 76 branch dicocokkan. README sebelumnya mencatat branch `migration/game-only-20261126`, baseline deployment `3de31f615`, aturan `982fb5d`, kandidat visual `4c2fd9f` pada `qa/merchant-visual-20261126`, dan URL historis https://yanzen-e-farmer-staging.vercel.app/game. Rujukan ini merupakan riwayat, bukan status deployment terkini. Ikuti mandat terbaru dalam AGENTS.md dan verifikasi SHA aktual sebelum release.

---

*Melestarikan kenangan masa lalu tanpa meninggalkan kehidupan masa kini.*
