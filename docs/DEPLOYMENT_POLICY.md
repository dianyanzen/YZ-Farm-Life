# Deployment YZ Farm Life — migrasi 26 November 2026

## Mandat pemilik 1 Desember 2026 — tepat dua URL Vercel permanen

Aturan ini mengatasi semua larangan historis project baru khusus untuk satu Tester dan semua gate Vercel historis khusus Tester. Official tetap https://yanzen-fl.vercel.app (project existing prj_NShhHPImzY1zNXHRksrYAOHGYkJ5). Tester satu-satunya https://yanzen-fl-tester.vercel.app (prj_ILDAG2g3JDJy9QzkXPZegbJF25e8). Dilarang membuat project/domain/alias tambahan untuk game; URL deployment internal otomatis Vercel bukan endpoint publik yang dipromosikan. Nonaktifkan auto Git deploy dan preview rutin. Semua eksperimen melalui subpath /lab pada Tester; deployment manual terkontrol. Official tetap wajib full QA release SHA final main, Docker smoke/login/save dan approval visual. Tester boleh prototype/dummy/QA kandidat belum lulus full QA, tetapi wajib build dasar, keamanan, smoke sesuai scope, label experimental, tanpa data/secret/save produksi, tanpa perubahan DB/RLS produksi. Tester wajib static/client-only, publik tanpa login aplikasi maupun Vercel Auth/password, tanpa database apa pun (termasuk Supabase QA), tanpa backend/API produksi, tanpa kredensial atau data pemain nyata. Semua NPC, inventory, ekonomi, quest dan save menggunakan fixture dummy; state hanya in-memory atau browser lokal dengan namespace Tester. Dilarang mengimpor modul auth/database produksi. Gunakan aset yang diizinkan untuk publik; smoke test akses anonim dan pastikan tidak ada request database. Aturan ini mengatasi izin backend QA terisolasi sebelumnya khusus Tester. Jangan deploy wilayah planning-only atau spoiler. Docker internal HTTP tetap berlaku. Jangan sentuh proyek pertanian terpisah. Alias legacy redirect yanzen-e-farmer-staging.vercel.app bukan endpoint game yang diizinkan; audit dependensi sebelum pelepasan agar tidak memutus auth atau pengguna lama. Jangan mengklaim Tester live sebelum deployment dan verifikasi domain berhasil.


## Mandat aktif — Docker QA internal dahulu, Vercel production gate (29 November 2026)

Work order aktif: [Issue #10](https://github.com/dianyanzen/YZ-Farm-Life/issues/10), penerus QA/release dari #5 yang sudah ditutup. Issue #10 tidak otomatis memicu sesi Codex.

Keputusan pemilik terbaru, berlaku permanen untuk YZ Farm Life dan mengatasi semua kalimat lama yang mewajibkan Docker dan Vercel selalu sama SHA atau full QA sebelum Docker. Docker Server 7 (${YZ_SERVER7_ORIGIN}/game, LAN tepercaya) adalah DEV/QA, bukan production publik. Kandidat yang belum lulus full QA, atomic/motion/fidelity, atau review visual boleh dibangun, dijalankan dan diuji di Docker; jangan menyebutnya release atau mengaktifkan wilayah planning-only. Vercel hanya menerima SHA final main yang lulus seluruh gate, termasuk approval visual wajib, npm ci && npm run qa:release, smoke/login/save Docker, dan keamanan. FAIL/BLOCKED/NOT RUN pada gate wajib = NO VERCEL DEPLOY (termasuk preview dan staging). Tidak ada auto-deploy dari Git; gunakan CLI terkontrol setelah QA, --prod --skip-domain, uji kandidat Vercel lalu promote. Jangan memalsukan PASS atau menonaktifkan validator.

Docker: gunakan checkout bersih, image berlabel SHA aktual dan status QA_CANDIDATE, mode build eksplisit YZ_DOCKER_BUILD_MODE=qa (next build tanpa menjalankan rangkaian tes terlebih dahulu; typecheck/compile tetap berlaku), origin HTTP tetap, env QA terisolasi, akun QA, tanpa data pemain produksi, service-role key, perubahan schema/RLS atau reset save. Jika build gagal, perbaiki; dev server internal terisolasi boleh untuk diagnosis, bukan release. Jangan membuka port ke internet. Simpan image/rollback sebelumnya dan catat hasil smoke, SHA, PASS/FAIL/BLOCKED/NOT RUN; jalankan semua tes independen meski strict gate pertama gagal. Fix → deploy ulang Docker → retest sampai lulus. Kandidat Docker tidak perlu rollback hanya karena Vercel belum lulus; rollback Docker jika tidak dapat dipakai untuk QA atau membahayakan data. Docker boleh lebih maju dari Vercel; pada rilis sukses keduanya harus melaporkan SHA yang sama, lalu Docker boleh maju lagi pada siklus berikutnya. QA final diulang jika SHA berubah. Scope no-deploy/planning-only tetap berlaku. Perintah end-to-end mencakup Docker QA dahulu dan Vercel setelah lulus tanpa konfirmasi rutin. Jangan meminta HTTPS untuk Server 7.



## Mandat terbaru — Server 7 HTTP internal

**Mandat pemilik — Server 7 HTTP internal (29 November 2026):** origin Docker yang resmi adalah nilai `YZ_SERVER7_ORIGIN` dari environment lokal yang disetujui pemilik (HTTP, IPv4 privat, port 3002; game `/game`). Jangan commit nilai aktual, jangan gunakan fallback, dan jangan lanjutkan verifikasi bila variabel belum diatur. HTTPS/TLS pada Server 7 bukan persyaratan release; jangan meminta pemilik menyediakan sertifikat, CA, domain atau reverse proxy HTTPS. Vercel tetap HTTPS dengan validasi TLS normal. Verifikasi Server 7 dengan HTTP pada origin persis tersebut, tanpa redirect, cocokkan SHA/roster dan uji gameplay/login/save sesuai gate yang berlaku. HTTP tidak mengenkripsi trafik; jangan membuka origin ini ke internet atau melemahkan kontrol auth, cookie, RLS, origin maupun validasi TLS Vercel. Gunakan akun QA non-produksi pada jaringan tepercaya; laporkan kegagalan autentikasi/secure-context yang nyata, bukan memaksa HTTPS. Semua gate aset dan QA lain tetap wajib.

## Mandat terbaru — release satu perintah (29 November 2026)

**MANDAT PEMILIK TERBARU — ONE COMMAND, END-TO-END RELEASE (29 November 2026).** Untuk perintah implementasi yang meminta penyelesaian seluruh tahap atau sampai deployment, satu perintah merupakan otorisasi seluruh siklus dalam scope tersebut: analisis → desain → produksi → implementasi → test → fix/retest → review → commit/push → integrasi main → QA release SHA final → deploy Vercel dan Docker Server 7 → verifikasi → dokumentasi. Tidak perlu meminta perintah atau konfirmasi rutin lagi di setiap tahap. Mandat ini juga berlaku untuk work order Asset Remediation & Runtime Stabilization / Issue #5 saat dijalankan. Baca `docs/game-dev/END_TO_END_RELEASE_WORK_ORDER.md` dan `docs/DEPLOYMENT_POLICY.md`. Ini menggantikan pembatas historis “no deployment” untuk work order aset yang secara eksplisit diperintahkan sampai deployment, **bukan** larangan aktivasi wilayah baru, perintah planning-only, atau gate kualitas. Audit/analisis saja tetap read-only; perubahan docs-only tetap [skip vercel]. Otorisasi release bersyarat tidak membatalkan approval wajib, branch protection, akses dan keselamatan data. Jangan berhenti pada laporan atau meminta izin rutin bila langkah berikutnya sudah diotorisasi; lanjutkan semua langkah yang dapat dilakukan, termasuk diagnosis dan perbaikan kegagalan QA. Hanya eskalasi blocker nyata yang tidak bisa diselesaikan dengan akses dan izin yang ada; jangan memalsukan hasil atau bypass gate.

Perintah end-to-end mencakup merge dan aktivasi kedua target game yang telah diverifikasi, tanpa konfirmasi rutin tambahan. Jalankan gate sebelum integrasi; validasi SHA final main sebelum staging dan promosi. Jika SHA berubah akibat merge, tes ulang SHA final. Vercel harus menggunakan project ID yang tercantum di bawah, verifikasi kepemilikan alias `yanzen-fl.vercel.app` dan alias staging aktual; Server 7 verifikasi origin HTTP internal yang ditetapkan pemilik (`${YZ_SERVER7_ORIGIN}`). Jangan alihkan trafik Vercel sebelum semua gate wajib lulus. Docker QA internal boleh aktif lebih dahulu dan boleh tetap menjadi kandidat aman saat Vercel tertahan; rollback Vercel bila verifikasi rilis gagal. Tidak mengubah konfigurasi akses, protection, DB, kredensial, atau target tanpa otorisasi yang sesuai. Bukti release hanya setelah kedua live SHA dan smoke/login/save lulus.

**Aktif untuk repository baru, status kandidat.** Repository pertanian dianyanzen/Yanzen-E-Farmer dihibernasikan, tidak dihapus. Repository game dianyanzen/YZ-Farm-Life privat. 76 branch identik saat migrasi. Main historis belum diubah. Branch migration/game-only-20261126 untuk QA pemisahan dari baseline 982fb5d; kandidat visual qa/merchant-visual-20261126 harus diintegrasikan setelah perbaikan QA.

Target tunggal: team dianyanzens-projects, project yanzen-e-farmer-staging, ID prj_NShhHPImzY1zNXHRksrYAOHGYkJ5, domain https://yanzen-e-farmer-staging.vercel.app/game. Project pertanian prj_xdgYmmEYYaldB4TVzjvIFrp7qepl tidak boleh disentuh untuk revisi game. Koneksi staging masih repository lama sampai pemilik mengalihkan di Vercel. Alias web lama pernah menunjuk deployment staging historis, wajib verifikasi isolasi aktual sebelum deploy. Jangan membuat project atau domain baru.

## Gate
1. Kandidat game-only tidak memiliki entrypoint farm/admin; debug route hanya dihapus dari checkout Vercel. Komponen bersama, riwayat SQL dan aset dipertahankan sampai audit dependensi.
2. Pada checkout bersih SHA kandidat di Server 7 (Node 24), jalankan `npm ci` lalu `npm run qa:release`. Gate ini mencakup audit batas game, typecheck, indeks/kualitas aset, seluruh test:game (termasuk save/RLS dan aset), browser Canvas/Phaser, roster dan lint, lalu Next build. GitHub Actions menjalankan `npm run qa:check` sebagai pemeriksaan tambahan dari definisi yang sama. Simpan log aktual untuk SHA penuh, screenshot, hasil regresi save dan bukti QA login/save terpisah. Tidak boleh merilis Vercel jika QA gagal atau belum dijalankan; konsolidasi source main mengikuti aturan integrasi yang berlaku, bukan persetujuan rilis.
3. Pertahankan akun, RLS, tabel yz_game_saves, env, private roster 248 dan deployment rollback. Tidak ada migration/reset database live sebagai bagian pemisahan repo.
4. Setelah QA, rilis commit game teruji dari Server 7 ke **project staging yang sudah ada** melalui Vercel CLI. GitHub menyimpan source dan hasil QA Server 7 menjadi bukti rilis untuk jalur ini. Pastikan project ID, commit dan alias. Build npm run build:vercel:game-playtest dengan NEXT_PUBLIC_YZ_GAME_PLAYTEST=1. Siapkan deployment produksi tanpa mengalihkan domain sebelum pengujian.
5. Jangan membuat preview rutin; docs-only [skip vercel]. Pertahankan satu live + dua rollback sebagai target; tidak menghapus tanpa audit alias dan izin. Jangan mengklaim deploy jika belum diverifikasi.

Dokumen historis satu-repo pada riwayat lama bukan kebijakan aktif. Pemisahan kode tidak memisahkan database secara fisik. 

## QA tunggal — Server 7 / Codex / GitHub Actions

Gunakan checkout kandidat yang terpisah dari layanan live, tanpa kredensial produksi untuk pengujian fixture. Jalankan dari root repository menggunakan Bash:

```bash
set -euo pipefail
test -z "$(git status --porcelain)"
sha="$(git rev-parse HEAD)"
log="$(mktemp "${TMPDIR:-/tmp}/yz-qa-${sha:0:12}-XXXXXX.log")"
{
  printf 'QA SHA: %s\n' "$sha"
  node --version
  npm --version
  npm ci && npm run qa:release
} 2>&1 | tee "$log"
printf 'QA PASS: %s; log: %s\n' "$sha" "$log"
```

Log disimpan di luar repository. Tinjau dan redaksi data sensitif sebelum membagikan bukti. Exit nonzero menghentikan gate; jangan mengulang tanpa diagnosis. `qa:check` tidak melakukan deploy, mutasi database live atau build produksi; `qa:release` menambahkan `next build` setelah typecheck dan test:game sudah berhasil, setara dengan bagian build pada `npm run build` tanpa mengulang keduanya. Jangan gunakan Vercel route pruning pada checkout kerja QA. Build Vercel khusus tetap mengikuti perintah dan guard rilis yang ada. Browser fixture bukan bukti login/save live. Jika Actions startup_failure dengan nol job, catat NOT RUN untuk hosted QA; gunakan bukti QA Server 7 yang lengkap untuk SHA sama, bukan mengabaikan gate. Periksa aturan branch protection/required checks sebelum integrasi; jangan menonaktifkan kontrol tersebut otomatis. Jangan pasang self-hosted runner berakses LAN/secret pada workflow PR tidak tepercaya.

## Rilis game bersama Server 7

Gunakan SHA penuh dari checkout bersih yang sama untuk kedua target. Jalankan gate QA di Server 7 dan simpan hasilnya untuk SHA itu. Siapkan paket game di Server 7 dan buat deployment di project Vercel staging dengan `vercel deploy --prod --skip-domain --project prj_NShhHPImzY1zNXHRksrYAOHGYkJ5 --scope dianyanzens-projects`. Teruskan SHA yang sudah diuji sebagai `YZ_RELEASE_SHA` ke runtime kedua target. Simpan deployment serta paket yang sedang aktif untuk rollback.

Uji roster, login dan save pada kedua kandidat sebelum mengalihkan trafik. Setelah aktivasi, jalankan pemeriksaan di kedua URL:

```sh
node scripts/deploy/verify-mirrored-release.mjs <sha-penuh> https://yanzen-e-farmer-staging.vercel.app/game "$YZ_SERVER7_ORIGIN/game"
```

Pemeriksaan gagal jika salah satu target tidak melaporkan SHA yang diminta atau roster 248 belum siap. Jika hanya satu target berhasil beralih, gunakan paket atau deployment sebelumnya pada target tersebut. Verifikasi login dan save secara terpisah dengan akun QA.

Jalankan pemeriksaan dari mesin atau runner pada jaringan internal tepercaya yang dapat mengakses kedua target. Server 7 memakai HTTP pada origin tetap; Vercel tetap memvalidasi sertifikat TLS secara normal.

Saat menjalankan Docker di balik port mapping atau reverse proxy, set `YZ_GAME_PUBLIC_ORIGIN` ke origin yang persis dibuka pemain, termasuk protokol dan port, tanpa path atau slash terakhir. Save dan reset memeriksa origin tersebut sebelum memproses perubahan.

## Pemulihan kata sandi

Tambahkan `https://yanzen-e-farmer-staging.vercel.app/login?mode=recovery` ke Redirect URLs di Supabase Auth. Untuk Server 7, gunakan origin HTTP internal yang ditetapkan pemilik; verifikasi dukungan redirect dari konfigurasi Auth yang berlaku sebelum perubahan apa pun. Jangan mengubah konfigurasi Auth tanpa otorisasi. Template Reset Password harus memakai tautan konfirmasi Supabase yang meneruskan redirect tersebut. Untuk penggunaan pemain umum, siapkan pengiriman email melalui SMTP dan uji dengan akun QA. Pemain membuka tautan di browser yang dipakai untuk memintanya karena alur PKCE memerlukan verifier yang tersimpan di browser itu.

Sebelum promosi, pastikan domain pertanian tidak terpasang pada deployment staging dan cegah integrasi Git lama mengambil alih domain staging pada push berikutnya. Promosikan kandidat Vercel yang sudah diuji, aktifkan paket yang sama di Server 7, lalu cocokkan SHA keduanya.

## Pengecualian konsolidasi sumber 28 November 2026

Atas instruksi pemilik, main boleh menerima satu konsolidasi kandidat sumber sebelum QA lengkap. Main hasil konsolidasi berstatus UNRELEASED_CANDIDATE, bukan izin deployment. Seluruh gate QA sebelum rilis, verifikasi target dan perlindungan data tetap berlaku. Ini bukan perubahan permanen aturan merge. Lihat docs/game-dev/MAIN_SOURCE_CONSOLIDATION_20261128.md untuk SHA asal, batasan dan rollback.

## Pengecualian konsolidasi sumber 29 November 2026 — Work Order #5

Instruksi pemilik terbaru: “Push ke main dulu dong semuanya”. Otorisasi satu kali untuk mengintegrasikan kandidat source Work Order #5 (PR #9, head yang diperiksa `add8ef995b7b01bcb590bc1ca1dbdd949d7a1d81`) beserta pekerjaan terkait yang sudah terintegrasi di dalamnya, sebelum seluruh gate rilis selesai. Main berstatus UNRELEASED_CANDIDATE, bukan release approval. Pertahankan main terbaru, atlas/dossier RW planning-only, semua branch protection, data, dan histori; gunakan merge normal, bukan force push. Gunakan `[skip vercel]` pada commit konsolidasi; jangan menjalankan deployment atau promosi. QA hosted startup_failure/NOT RUN, strict atomic/motion/fidelity, visual Sit dan 25 height exceptions dari 84 ekspor kandidat masih belum lulus/terverifikasi pada SHA final. Server 7 HTTP internal sesuai mandat di atas. Seluruh gate produksi tetap wajib dan harus diuji ulang pada SHA final sebelum release; Issue #5 tetap terbuka. Pengecualian ini bukan izin merge permanen atau untuk branch historis yang sudah tergantikan.
