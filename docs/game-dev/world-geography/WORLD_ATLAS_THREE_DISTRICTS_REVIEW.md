# Grand World Atlas — Three Districts Research Review

**Status: PARTIAL; candidate only.** Source polygons: Bandung Geodata WFS `geonode:administrasi_ar_5k` (technical verification 2025; portal published 2026-07-14). Raw polygons remain in external cache because GeoNode metadata says license `not_specified`. OSM features are © OpenStreetMap contributors, ODbL 1.0. None of the candidate slots or edges is activated in the game.

## Geographic coverage

All 18 official polygon features were found, valid, and have matching historical administrative codes. EPSG:4326 was transformed to EPSG:32748 for area, length, and the single global grid. Historical polygons are comparators. The 18 official polygons yield 35 shared-boundary pairs over 1 m and no pairwise overlaps over 1 m²; gaps outside this three-district subset are not assessed.

| Kecamatan | Kelurahan | Official km² | Historical km² | V1 slots | Candidate cells 300×150 / 450×225 / 600×300 m | Road / water / bridge / POI / landuse references | Named road examples | Water names |
|---|---|---:|---:|---:|---:|---:|---|---|
| Regol | Ancol | 0.7882 | 0.7365 | 5 | 15/7/5 | 262/3/11/9/57 | Jalan BKR, Jalan Srimolek | Ci Kapundung |
| Regol | Balonggede | 0.5466 | 0.5466 | 0 | 13/7/3 | 192/7/5/115/36 | Koridor BRT Cekungan Bandung, Jalan Dewi Sartika | Saluran Cipalasari, Ci Kapundung |
| Regol | Ciateul | 0.6399 | 0.6399 | 0 | 17/7/5 | 267/4/6/31/43 | Jalan Otto Iskandardinata, Jalan Mohammad Toha | Saluran Cipalasari, Saluran Air PLN Sakudal |
| Regol | Cigereleng | 0.7671 | 0.7658 | 0 | 20/10/4 | 298/38/3/19/12 | Jalan BKR, Jalan Mochammad Ramdhan | Saluran Cipalasari |
| Regol | Ciseureuh | 0.6524 | 0.6340 | 5 | 18/10/4 | 346/33/5/14/22 | Jalan Mohammad Toha, Jalan Soekarno-Hatta | Saluran Cipalasari |
| Regol | Pasirluyu | 0.8286 | 1.0387 | 4 | 24/9/5 | 307/8/13/7/29 | Jalan Soekarno-Hatta, Jalan Batumas I | Ci Kapundung, Saluran Cipalasari |
| Regol | Pungkur | 0.3969 | 0.3969 | 0 | 9/4/2 | 168/27/6/20/24 | Jalan Dewi Sartika, Jalan Pangampaan | Saluran Cipalasari |
| Lengkong | Burangrang | 0.4675 | 0.4675 | 6 | 11/4/1 | 208/2/2/45/13 | Jalan Sadakeling, Jalan Karapitan | Ci Kapundung |
| Lengkong | Cijagra | 1.1113 | 1.1113 | 6 | 22/11/6 | 435/4/15/58/97 | Jalan Buah Batu, Jalan Soekarno-Hatta | Ci Karees, Ci Kapundung |
| Lengkong | Cikawao | 0.3619 | 0.3618 | 0 | 9/2/4 | 126/2/4/30/8 | Jalan Lengkong Besar, Jalan Lengkong Dalam | Ci Kapundung |
| Lengkong | Lingkar Selatan | 1.2554 | 1.2554 | 0 | 32/16/8 | 425/0/2/75/37 | Jalan Pelajar Pejuang 45, Jalan Jenderal Gatot Subroto | — |
| Lengkong | Malabar | 0.6851 | 0.6850 | 0 | 16/9/6 | 229/5/3/62/58 | Jalan Burangrang, Jalan Malabar | Ci Kapundung Kolot |
| Lengkong | Paledang | 0.3622 | 0.3622 | 0 | 9/5/3 | 147/1/2/26/13 | Jalan Lengkong Kecil, Jalan Cikawao | — |
| Lengkong | Turangga | 1.5521 | 1.5524 | 0 | 39/15/9 | 611/8/1/94/147 | Jalan Pelajar Pejuang 45, Jalan Buah Batu | — |
| Bandung Kidul | Batununggal | 1.8261 | 1.8246 | 10 | 45/18/11 | 589/6/12/36/68 | Jalan Buah Batu, Jalan Soekarno-Hatta | Ci Kapundung, Ci Kapundung Kolot |
| Bandung Kidul | Kujangsari | 1.1726 | 1.1588 | 0 | 34/16/10 | 439/19/25/14/61 | Jalan Buah Batu, Simpang Susun Buah Batu | Ci Kapundung Kolot |
| Bandung Kidul | Mengger | 1.4534 | 1.5451 | 9 | 37/17/10 | 301/15/14/9/9 | Simpang Susun Buah Batu, Jalan Batununggal Indah VIII | Saluran Cipalasari, Ci Kapundung |
| Bandung Kidul | Wates | 0.8371 | 0.7047 | 7 | 22/9/6 | 189/14/6/0/4 | Jalan Naradireja, Jembatan Sekekuda | Saluran Cipalasari, Ci Tepus |

The counts above indicate intersecting source features, not complete real-world inventories. No water name in a row means no named OSM waterway in this extraction, not proof of a dry village. `Peternakan Wates` and other V1 concepts are fictional land use until separately approved.

## One global metric frame

Grid orientation: col increases east, row increases south. For every scenario, origin `(E0,N0)` in EPSG:32748 defines cell `col,row` as `[E0+col·W,E0+(col+1)·W] × [N0-(row+1)·H,N0-row·H]`. One width/height and one origin apply to all 18 villages. The starting anchor aligns the center of four existing Pasirluyu scene cells with the **official** Pasirluyu polygon centroid; a small translation is searched to keep all four cells owned by Pasirluyu. This is a provisional calibration, not a measured registration of game pixels to Earth.

| Scenario | Origin E,N (m) | Shift from centroid anchor (m) | Cells | Grid-neighbor edges | V1 coordinates with different/no polygon owner | River-adjacent edges needing bridge review | Connected components |
|---|---|---|---:|---:|---:|---:|---:|
| GLOBAL_300X150M | [789218.4, 9231463.9] | [180.0, -60.0] | 392 | 727 | 29/52 | 144 | 1 |
| GLOBAL_450X225M | [788985.9, 9231501.4] | [135.0, -135.0] | 176 | 315 | 24/52 | 75 | 1 |
| GLOBAL_600X300M | [788783.4, 9231568.9] | [120.0, -180.0] | 102 | 176 | 28/52 | 57 | 1 |

These are **three sensitivity scenarios**, not a choice of final slot count. The 10% cell-coverage threshold is an analysis rule, not a gameplay requirement. Smaller cells add coverage/detail but multiply candidate slots and crossings; larger cells compress several real features into one candidate. The graph test only proves cardinal grid neighbors connect; it does not prove walkable roads, bridges, or terrain. The four existing Pasirluyu positions remain at their V1 `col,row` coordinates and are the only `EXISTING_PLAYABLE` records in every scenario.

**Important WAT-01 conflict:** at its unchanged V1 coordinate `(0,2)`, all three rigid-grid scenarios assign the largest official-polygon overlap to **Pasirluyu**, not Wates. This does not change the owner's Wates candidate or the story river route; it shows that the current anchor plus an undistorted geographic grid cannot certify that administrative identity. WAT-01 remains a planning candidate requiring a calibrated game-to-Earth transform, documented compression/distortion, or an owner decision after reviewing alternatives. No runtime scene or slot is moved.

## Boundary and area conflicts

Official WFS Pasirluyu measures 0.8286 km² (geodesic check 0.8275), consistent with [BPS 2023 0.83 km²](https://bandungkota.bps.go.id/id/statistics-table/1/NDEyNCMx/luas-daerah-menurut-kelurahan-di-kecamatan-regol--2023.html). Historical polygon 1.0387 km² and OSM relation 1.0366 km² share an older/larger footprint; their agreement is not independent confirmation. Official WFS Wates measures 0.8371 km² (geodesic 0.8361), historical 0.7047 km², while [BPS 2022 reports 1.57 km²](https://bandungkota.bps.go.id/id/statistics-table/1/MjIxMCMx/total-population--percentage-distribution-of-population--area--population-density--and-sex-ratio-o-by-village-in-bandung-kidul-subdistrict--2022.html). The same 1.57 km² appears in [BPS Bandung Kidul Dalam Angka 2019, sourced from kelurahan offices](https://ppid.bandung.go.id/storage/ppid_pembantu/informasi_berkala/NjETAPdlNjFQqj3sGB1hPX2KtSrTOQvzP3vweUIl.pdf). A third official reference, [RDTR Bandung 2024–2044, Pasal 10](https://jdih.bandung.go.id/index.php/media/1661f413-41e3-4e92-a96d-71ba515ad0ee?download=true), calls block VII.A.1 the entire Wates village and lists 59.94 ha (0.5994 km²). These three values conflict; the differences are not UTM projection artifacts. Their boundary definitions and source versions must be reconciled before deciding Wates area or slot count. Official WFS area sum for the four Bandung Kidul villages is 5.2892 km², versus BPS table total 6.08 km²; the difference is concentrated around Wates but not fully explained.

## Roads, water and crossings

The full 18-village OSM extraction contains 5189 road ways, 174 water ways, 111 bridge-tagged road ways, 664 named public POI nodes and 725 landuse ways. 80 bridge-tagged ways geometrically intersect a water way. This supports candidates for closer inspection, not official or field verification. Each candidate cell carries source IDs and lengths/areas where observed. Edges remain `UNVERIFIED_EVEN_IF_COMMON_WAY`; water-adjacent edges are `REQUIRES_BRIDGE_REVIEW` rather than opened as roads.

Owner-defined game Cikapundung continuity **PSL-02 → WAT-01 → PSL-04** is preserved as a story adaptation. Actual Ci Kapundung, Ci Kapundung Kolot and Saluran Cipalasari remain distinct source features. No real-world flow direction is inferred from LineString vertex order; elevations/hydrologic evidence remain outstanding.

## Visual comparison and limits

A browser overview was inspected in [Google Maps](https://www.google.com/maps/@-6.945,107.622,14z) and [Google Earth](https://earth.google.com/web/@-6.945,107.622,1000a,10000d,35y,0h,0t,0r) on 2026-11-29. It showed dense urban blocks, major east–west roads, river corridors and the southern toll corridor at overview scale. This is a **regional visual check only**; individual 18-village imagery, measurements, bridges and land use are not certified from those views. No imagery or Google-derived geometry is stored in the repo.

The official WFS has a public download endpoint and technical-verification remark, but its GeoNode metadata license is `not_specified`; raw geometry stays outside GitHub. OSM road/landuse coverage is incomplete and time-dependent. No candidate grid is final, no atlas V1 IDs are replaced, no runtime or save is changed, and only Pasirluyu remains playable.
