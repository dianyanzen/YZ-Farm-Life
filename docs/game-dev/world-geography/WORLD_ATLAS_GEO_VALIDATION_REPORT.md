# World Atlas Geographic Validation Report

Run 29 November 2026. Perintah: `python docs/game-dev/world-geography/audit.py` dan `python docs/game-dev/world-geography/validate.py`.

| Pemeriksaan | Hasil | Batas bukti |
|---|---:|---|
| Polygon historis diperiksa | 8 valid / 8 | Bukan batas resmi |
| Jalan dengan geometri OSM | 2544 way | Cakupan OSM, bukan seluruh jalan nyata |
| Aliran dengan geometri OSM | 75 way | Arah aliran belum dibuktikan |
| Way jalan bertag jembatan | 71 | 46 berpotongan dengan air OSM; 0 verifikasi resmi/lapangan |
| POI publik bernama | 178 | Titik OSM, belum verifikasi resmi |
| Slot dievaluasi | 52 / 52 | 0 footprint slot tergeoreferensi |
| Edge dievaluasi | 72 / 72 | 0 edge geografis terverifikasi |
| Keterjangkauan graf hipotetis | 52 / 52 | Bukan QA runtime/geografi |

**PASS:** integritas statis atlas, geometri OSM yang dapat diparse dan valid, 8 polygon pembanding valid. **PARTIAL:** overlay regional, jaringan jalan/air, kandidat jembatan dan landmark. **BLOCKED:** validasi batas resmi, konflik Wates, arah aliran, pemetaan slot global, penyeberangan resmi. **NOT RUN:** QA runtime (tidak ada perubahan runtime).

Kesimpulan `audit.py` dapat direproduksi dari URL manifest dan snapshot cache lokal. JSON hasil dan kode analisis disimpan di folder ini. Tidak ada raw polygon historis atau raw OSM XML di repo. Data OSM yang diturunkan dalam JSON memakai atribusi © OpenStreetMap contributors dan ODbL 1.0. Status keseluruhan pekerjaan: **PARTIAL**.
