# PSL-02 ImageGen execution queue — 6 December 2026

Status: PLANNING / CODEX HANDOFF / NOT ADMITTED. Filtered view of the [209-type master inventory](../../game-assets/catalog/psl02-master-asset-inventory.json); not a second runtime catalog. Baseline: `99e36cb95fbd9726dc985d3518c89a9ace7d7bd9`. Preserve PR #21 and existing source.

115 ImageGen-related types: 96 direct IG, 15 hybrid IG+PY, 4 conditional EX/IG. 8 already have identified master candidates. These are types, not final PNG counts or confirmed missing artwork.

## Required reading

- [AGENTS.md](../../AGENTS.md), [Art direction](ART_DIRECTION.md), [Visual identity bible](YZ_VISUAL_IDENTITY_BIBLE.md).
- [Art director skill](../../.agents/skills/yz-farm-art-director/SKILL.md), [Atomic asset skill](../../.agents/skills/yz-farm-atomic-assets/SKILL.md), [Atomic asset standard](ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md).
- [Existing scoped HD queue](PSL02_HD_ASSET_PRODUCTION_QUEUE_20261205.md), [Revitalization V2 / zoning / hydrology](world-geography/PSL02_INTEGRATED_REVITALIZATION_V2.md), [World V2](../../experiments/pasirluyu-hd-vertical-slice/WORLD_V2.md).
- [Terrain master manifest](../../game-assets/masters/terrain/psl-02/revitalization-v2/manifest.json), [YWIS W01–W14 manifest](../../game-assets/candidates/environments/psl02/ywis-hd/manifest.json).

## First executable batch

1. Reconcile the 14 existing YWIS masters, starting with W02 faucet and W01 tank. Do NOT regenerate these simply because the older task list requests them. Validate silhouette, alpha, ownership, dimensions, display anchor and style against A01. Preserve all original files. The YWIS manifest reports runtime registration NOT_STARTED and no placements.
2. Audit FRM-09 nursery (15,1) and LST-13 compost (43,15). Both are existing lab owners with procedural candidates; if no suitable artistic master exists, generate one independent master each, sequentially. Begin with nursery for representative scale/style review. Compost stays separate from food and clean water.
3. Review existing mango/banana/croton and the tree owner assignments. Mango/banana master ground decorations require atomic review; no slicing. Then select a single genuinely missing, placement-reviewed object from the queue.
4. Hold new water intake, pump placement, outlet, channel, crossing, bridge structural changes and extra infrastructure until geometry/hydrology and owner review. WAT-12, WAT-16–20 and INF-08–13 require resolved function/placement where applicable. Related W12 drain and W13 settling basin are not automatically equivalent to road drain or a clean storage basin. Preserve all W01–W14 candidates without claiming approved hydraulic connectivity.

## Individual generation contract

Original high-resolution adult-chibi cozy farming RPG environment, fictional Sundanese Pasirluyu, Bandung; warm greens, cream/wood, wet-earth umber, terracotta, muted teal/rain-blue water. Shared 25-degree orthographic artwork starting point, coherent material shading, silhouette, light direction and detail weight. Calibrate against actual A01 V3, 58 world px reference, 40 world px tile, 1920 x 960 review lab. Preserve character identity, portraits, geography, collision, gameplay and saves. One independent object/material per native ImageGen image; transparent RGBA for objects, seamless surface when appropriate; no spritesheet, atlas, multi-object cutout, unrelated baked decoration, checkerboard, watermark or unapproved text. One independent file per owner/instance/frame/variant. Keep approved existing art.

For every item audit exact source/runtime consumer and existing masters; define owner, footprint, position, display size, ground anchor and purpose before generation. If existing suitable asset found, record KEEP and proceed. Otherwise generate one master, verify, commit/push its original bytes and provenance before moving on. Record asset ID, master path, SHA-256, Git blob, dimensions, alpha, pivot, placement, depth, rights, export, consumer and QA. Use Python only for calibrated derivatives and tests, not as a silent replacement for original art. No mass generation until representative review. If native ImageGen is unavailable in Codex, mark BLOCKED_IMAGEGEN_UNAVAILABLE and hand off the individual brief to ChatGPT; no new paid service or provider fallback.

## Complete ImageGen-related queue

### Roads and infrastructure

| ID | Asset (Indonesian) | Priority | Lane |
|---|---|---|---|
| INF-08 | Permukaan jembatan | P0 | HYBRID_MASTER |
| INF-09 | Pagar jembatan | P0 | IMAGEGEN_MASTER |
| INF-10 | Fondasi jembatan | P0 | IMAGEGEN_MASTER |
| INF-11 | Ramp pendekat jembatan | P0 | HYBRID_MASTER |
| INF-12 | Saluran drainase jalan | P0 | HYBRID_MASTER |
| INF-13 | Gorong-gorong | P0 | IMAGEGEN_MASTER |
| INF-14 | Papan penunjuk arah | P0 | IMAGEGEN_MASTER |
| INF-15 | Tiang penerangan jalan | P0 | IMAGEGEN_MASTER |
| INF-16 | Pagar pembatas jalan | P0 | IMAGEGEN_MASTER |

### Water and irrigation

| ID | Asset (Indonesian) | Priority | Lane |
|---|---|---|---|
| WAT-04 | Tepian sungai berbatu | P0 | HYBRID_MASTER |
| WAT-05 | Dinding penahan tanah | P0 | IMAGEGEN_MASTER |
| WAT-06 | Batu sungai kecil | P0 | IMAGEGEN_MASTER |
| WAT-07 | Batu sungai besar | P0 | IMAGEGEN_MASTER |
| WAT-12 | Saluran irigasi terbuka | P0 | REUSE_REVIEW |
| WAT-13 | Pintu air | P0 | IMAGEGEN_MASTER |
| WAT-14 | Keran air | P0 | REUSE_REVIEW |
| WAT-15 | Tangki penampungan | P0 | REUSE_REVIEW |
| WAT-16 | Fondasi tangki | P0 | REUSE_REVIEW |
| WAT-17 | Pipa lurus | P0 | REUSE_REVIEW |
| WAT-18 | Sambungan pipa siku | P0 | IMAGEGEN_MASTER |
| WAT-19 | Katup pengatur aliran | P0 | REUSE_REVIEW |
| WAT-20 | Bak penampungan air | P0 | IMAGEGEN_MASTER |

### Yanzen home

| ID | Asset (Indonesian) | Priority | Lane |
|---|---|---|---|
| HOM-03 | Dinding samping rumah | P0 | IMAGEGEN_MASTER |
| HOM-07 | Fondasi batu | P0 | IMAGEGEN_MASTER |
| HOM-08 | Teras rumah | P0 | IMAGEGEN_MASTER |
| HOM-09 | Tangga teras | P0 | IMAGEGEN_MASTER |
| HOM-10 | Bangku teras | P0 | IMAGEGEN_MASTER |
| HOM-11 | Lampu teras | P0 | IMAGEGEN_MASTER |
| HOM-12 | Keset pintu | P0 | IMAGEGEN_MASTER |
| HOM-13 | Pot bunga | P0 | IMAGEGEN_MASTER |
| HOM-14 | Jemuran pakaian | P0 | IMAGEGEN_MASTER |
| HOM-15 | Pagar pekarangan | P0 | IMAGEGEN_MASTER |
| HOM-16 | Gerbang pekarangan | P0 | IMAGEGEN_MASTER |

### Tool shed

| ID | Asset (Indonesian) | Priority | Lane |
|---|---|---|---|
| SHD-03 | Dinding samping gudang | P0 | IMAGEGEN_MASTER |
| SHD-05 | Pintu gudang tertutup | P0 | IMAGEGEN_MASTER |
| SHD-06 | Rak peralatan | P0 | IMAGEGEN_MASTER |
| SHD-07 | Tumpukan kayu bakar | P0 | IMAGEGEN_MASTER |
| SHD-08 | Karung pupuk | P0 | IMAGEGEN_MASTER |
| SHD-09 | Karung benih | P0 | IMAGEGEN_MASTER |
| SHD-10 | Peti kayu | P0 | IMAGEGEN_MASTER |
| SHD-11 | Ember | P0 | IMAGEGEN_MASTER |
| SHD-12 | Tempat penyimpanan alat | P0 | IMAGEGEN_MASTER |

### Farming

| ID | Asset (Indonesian) | Priority | Lane |
|---|---|---|---|
| FRM-08 | Rambatan tanaman | P0 | IMAGEGEN_MASTER |
| FRM-09 | Persemaian bibit | P0 | IMAGEGEN_MASTER / pilot |
| FRM-10 | Rak persemaian | P0 | IMAGEGEN_MASTER |
| FRM-13 | Pagar bambu lurus | P0 | IMAGEGEN_MASTER |
| FRM-14 | Pagar bambu sudut | P0 | IMAGEGEN_MASTER |
| FRM-15 | Tiang pagar bambu | P0 | IMAGEGEN_MASTER |
| FRM-16 | Pintu pagar kebun | P0 | IMAGEGEN_MASTER |
| FRM-17 | Orang-orangan sawah | P0 | IMAGEGEN_MASTER |
| FRM-18 | Gerobak dorong | P0 | IMAGEGEN_MASTER |
| FRM-19 | Tumpukan hasil panen | P0 | IMAGEGEN_MASTER |

### Inggit warung

| ID | Asset (Indonesian) | Priority | Lane |
|---|---|---|---|
| WRG-12 | Gelas kopi | P1 | IMAGEGEN_MASTER |
| WRG-13 | Gelas teh | P1 | IMAGEGEN_MASTER |
| WRG-14 | Piring makanan | P1 | IMAGEGEN_MASTER |
| WRG-15 | Toples kerupuk | P1 | IMAGEGEN_MASTER |
| WRG-16 | Etalase makanan | P1 | IMAGEGEN_MASTER |
| WRG-17 | Papan menu | P1 | IMAGEGEN_MASTER |
| WRG-18 | Lampu gantung | P1 | IMAGEGEN_MASTER |
| WRG-19 | Kanopi tambahan | P1 | IMAGEGEN_MASTER |
| WRG-20 | Tempat sampah | P1 | IMAGEGEN_MASTER |

### Poultry and compost

| ID | Asset (Indonesian) | Priority | Lane |
|---|---|---|---|
| LST-02 | Pintu kandang | P1 | IMAGEGEN_MASTER |
| LST-03 | Pagar kandang | P1 | IMAGEGEN_MASTER |
| LST-04 | Sarang ayam | P1 | IMAGEGEN_MASTER |
| LST-05 | Telur ayam | P1 | CONDITIONAL_EXISTING_FIRST |
| LST-07 | Tempat minum ayam | P1 | IMAGEGEN_MASTER |
| LST-08 | Ayam jantan | P1 | CONDITIONAL_EXISTING_FIRST |
| LST-09 | Ayam betina | P1 | CONDITIONAL_EXISTING_FIRST |
| LST-10 | Anak ayam | P1 | CONDITIONAL_EXISTING_FIRST |
| LST-11 | Jerami | P1 | IMAGEGEN_MASTER |
| LST-12 | Karung pakan | P1 | IMAGEGEN_MASTER |
| LST-13 | Wadah kompos | P1 | IMAGEGEN_MASTER / pilot |
| LST-14 | Tumpukan kompos | P1 | IMAGEGEN_MASTER |
| LST-15 | Sekop kompos | P1 | IMAGEGEN_MASTER |

### Tropical vegetation

| ID | Asset (Indonesian) | Priority | Lane |
|---|---|---|---|
| VEG-01 | Pohon pisang dewasa | P0 | REUSE_REVIEW |
| VEG-02 | Pohon pisang muda | P0 | HYBRID_MASTER |
| VEG-03 | Pohon mangga | P0 | REUSE_REVIEW |
| VEG-04 | Pohon jambu | P0 | IMAGEGEN_MASTER |
| VEG-05 | Pohon kelapa | P0 | IMAGEGEN_MASTER |
| VEG-06 | Pohon pepaya | P0 | IMAGEGEN_MASTER |
| VEG-07 | Pohon rambutan | P0 | IMAGEGEN_MASTER |
| VEG-08 | Pohon nangka | P0 | IMAGEGEN_MASTER |
| VEG-09 | Rumpun bambu | P0 | IMAGEGEN_MASTER |
| VEG-10 | Pohon peneduh | P0 | IMAGEGEN_MASTER |
| VEG-11 | Semak hijau rendah | P0 | HYBRID_MASTER |
| VEG-12 | Semak hijau tinggi | P0 | HYBRID_MASTER |
| VEG-13 | Semak berbunga | P0 | HYBRID_MASTER |
| VEG-15 | Tanaman talas | P0 | IMAGEGEN_MASTER |
| VEG-18 | Bunga melati | P0 | IMAGEGEN_MASTER |
| VEG-19 | Bunga sepatu | P0 | IMAGEGEN_MASTER |
| VEG-20 | Bunga kertas | P0 | IMAGEGEN_MASTER |
| VEG-24 | Tunggul pohon | P0 | IMAGEGEN_MASTER |
| VEG-25 | Batang kayu tumbang | P0 | IMAGEGEN_MASTER |

### Environmental props

| ID | Asset (Indonesian) | Priority | Lane |
|---|---|---|---|
| DEC-01 | Batu kecil | P1 | HYBRID_MASTER |
| DEC-02 | Batu sedang | P1 | HYBRID_MASTER |
| DEC-03 | Batu besar | P1 | IMAGEGEN_MASTER |
| DEC-04 | Tumpukan batu | P1 | IMAGEGEN_MASTER |
| DEC-05 | Pot tanah liat | P1 | IMAGEGEN_MASTER |
| DEC-06 | Pot semen | P1 | IMAGEGEN_MASTER |
| DEC-07 | Gentong tradisional | P1 | IMAGEGEN_MASTER |
| DEC-08 | Bakul anyaman bambu | P1 | IMAGEGEN_MASTER |
| DEC-09 | Tampah | P1 | IMAGEGEN_MASTER |
| DEC-10 | Bangku bambu | P1 | IMAGEGEN_MASTER |
| DEC-11 | Lampu taman | P1 | IMAGEGEN_MASTER |
| DEC-12 | Papan informasi warga | P1 | IMAGEGEN_MASTER |
| DEC-13 | Bebatuan pijakan | P1 | HYBRID_MASTER |
| DEC-14 | Tumpukan bambu | P1 | IMAGEGEN_MASTER |

### Ambient wildlife

| ID | Asset (Indonesian) | Priority | Lane |
|---|---|---|---|
| ANI-02 | Capung | P1 | HYBRID_MASTER |
| ANI-03 | Lebah | P1 | HYBRID_MASTER |
| ANI-04 | Burung gereja | P1 | IMAGEGEN_MASTER |
| ANI-05 | Burung kutilang | P1 | IMAGEGEN_MASTER |
| ANI-06 | Kucing kampung | P1 | IMAGEGEN_MASTER |
| ANI-07 | Katak | P1 | IMAGEGEN_MASTER |
| ANI-08 | Ikan sungai | P1 | IMAGEGEN_MASTER |
| ANI-10 | Siput | P1 | IMAGEGEN_MASTER |

## Completion

Report in Indonesian: ID, KEEP / NEEDS_REWORK / MISSING / GENERATED / INTEGRATED / APPROVED (with actual evidence), path, hashes, commit, visual and technical checks, blocker, next ID. Never fabricate approval. No GitHub Actions, Astra, main merge, deployment, new infrastructure, production data or approval bypass. Owner visual approval remains mandatory. This document does not start a Codex session. The current 22 environment parts and Python assets remain in place.
