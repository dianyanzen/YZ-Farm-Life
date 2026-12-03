# AI Game Studio — struktur dan tata kelola
Tanggal: 27 November 2026; diperbarui 29 November 2026. Status: pedoman development aktif, bukan persetujuan rilis game.

## Tujuan
GitHub menjadi sumber kebenaran bersama ChatGPT dan Codex. AGENTS.md tetap kontrak utama; jangan menyalin kebijakan ke beberapa file. Baca dokumen domain yang relevan, bukan seluruh repository. Perintah pemilik yang mengubah kebijakan harus didokumentasikan sebelum rilis; konflik dilaporkan, bukan diabaikan.

## Pemetaan struktur Claude Code
| Konsep | Implementasi YZ Farm Life |
| --- | --- |
| CLAUDE.md | AGENTS.md yang sudah ada; scoped AGENTS.md hanya bila perlu |
| rules Markdown | AGENTS.md dan dokumen canonical di docs/game-dev; jangan duplikasi |
| commands / skills | .agents/skills/*/SKILL.md; tujuh skill lama dipertahankan; workflow review baru |
| agents | .codex/agents/*.toml, spesialis review read-only |
| settings / MCP | .codex/config.toml dapat digunakan kelak jika diperlukan; koneksi ChatGPT terpisah, least privilege, secret di luar Git |
| hooks | CI yang sudah ada adalah gate otomatis; hook lokal Codex ditunda sampai ada pengujian dan trust |
| local overrides | konfigurasi personal di luar Git; tidak mengalahkan batas keamanan |

Dokumentasi vendor: https://learn.chatgpt.com/docs/build-skills ; https://learn.chatgpt.com/docs/agent-configuration/subagents ; https://learn.chatgpt.com/docs/config-file/config-basic ; https://learn.chatgpt.com/docs/hooks .
File konfigurasi Codex tidak otomatis mengaktifkan peran di chat biasa; ChatGPT membaca GitHub secara eksplisit. Gunakan subagent bila tersedia dan memang membantu, tidak untuk setiap tugas.

## Mode operasional
Ikuti mandat eksekusi mandiri di AGENTS.md §1A. Parent agent adalah pelaksana, bukan hanya koordinator laporan. Untuk tugas implementasi, mulai pekerjaan teknis yang aman setelah inspeksi singkat; paralelkan pekerjaan independen apabila alat tersedia. Subagent, persetujuan visual, CI hosted atau akses live yang tidak tersedia bukan alasan menunda engineering independen. Gunakan satu work order untuk bukti dan blocker, bukan banyak dokumen status yang redundan.
A01 v2: pemilik/Imagen memproduksi artwork; Codex mengerjakan technical admission, runtime preparation dan QA. Persetujuan visual tidak boleh dipalsukan atau digantikan oleh ukuran/hash. Work order aktif: https://github.com/dianyanzen/YZ-Farm-Life/issues/10; #5 merupakan riwayat. PR #19 menjadi kandidat integrasi sementara; main adalah satu-satunya jalur source permanen.

## Routing
- Aset: yz-farm-atomic-assets dan yz-farm-art-director, standar atomic/scale dan visual di AGENTS.md.
- Dialog: humanizer dan yz-farm-dialogue; Warga: yz-farm-encyclopedia. Cutscene: yz-farm-cutscene dengan persetujuan eksplisit untuk produksi.
- Review gameplay, keamanan, QA: yz-farm-quality-review; game_reviewer dan security_reviewer dapat membantu paralel; visual_reviewer hanya untuk perubahan visual.
- Deployment: yz-farm-deployment dan docs/DEPLOYMENT_POLICY.md; tidak ada deploy otomatis.
- Parent agent mengintegrasikan temuan, memperbaiki, menguji, dan menulis laporan; reviewer tidak mengedit. Jangan membagikan secret atau data pemain ke reviewer.

## Siklus dan bukti
Analyze → Design → Plan → Implement → Test → Review → Document → Deploy → Verify. Untuk docs-only: inspeksi diff, link, konfigurasi, CI sesuai kebutuhan; tidak ada deployment [skip vercel]. Untuk runtime: jalankan gate yang relevan dan gate rilis lengkap sebelum promosi. Catat base/head SHA, command, hasil aktual, test tidak dijalankan, risiko, dan rollback. Jangan nyatakan lulus dari konfigurasi saja.
Catatan historis: branch kandidat migrasi awal bukan lagi satu-satunya basis; gunakan main dan branch terkini yang sudah diverifikasi. Gunakan dua project ID dan domain Official/Tester dari mandat 1 Desember di docs/DEPLOYMENT_POLICY.md, bukan alias historis. Verifikasi target sebelum rilis, bukan sebelum coding/testing independen. Jangan mengubah alias atau konfigurasi tanpa izin.

## Penegakan
Instruksi Markdown dan instruksi reviewer bukan sandbox keamanan. Izin konektor, RLS, approval, branch protection, dan CI adalah lapisan terpisah. Jangan aktifkan akses luas, hook deploy, MCP credential, atau perubahan environment tanpa kebutuhan dan verifikasi. Evaluasi skill dengan kasus gameplay, aset, dan save yang nyata sebelum menyatakan efektif. Pangkas instruksi yang tidak menambah nilai berdasarkan bukti, bukan secara massal.
