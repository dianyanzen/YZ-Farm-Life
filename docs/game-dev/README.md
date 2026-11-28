# YZ Farm Life — indeks pengetahuan aktif

Repository khusus game sejak 26 November 2026. Mulai dari [AGENTS.md](../../AGENTS.md); baca domain sesuai tugas, bukan seluruh pustaka. Kebijakan rilis tunggal: [DEPLOYMENT_POLICY.md](../DEPLOYMENT_POLICY.md).

| Domain | Rujukan utama |
| --- | --- |
| Aset individual dan skala | [Atomic assets](ATOMIC_ASSET_AND_YANZEN_SCALE_STANDARD.md), [World scale](WORLD_SCALE_AND_PROPORTION_STANDARD.md), [Audit animasi Yanzen](YANZEN_ANIMATION_SCALE_AUDIT_20261124.md) |
| Visual dan kurasi | [Visual identity](YZ_VISUAL_IDENTITY_BIBLE.md), [Retention](ASSET_REDESIGN_LIFECYCLE.md), [Visual audit baseline](ASSET_VISUAL_AUDIT_20261123.md), [Art direction](ART_DIRECTION.md), [Asset library](ASSET_LIBRARY_MASTER.md) |
| Pedagang dan potret | [Merchant standard](SUNDANESE_COZY_MERCHANT_STANDARD.md), [Active NPC portraits](ACTIVE_NPC_PORTRAIT_STANDARD.md) |
| Narasi dan UI | [Text style](GAME_TEXT_STYLE_GUIDE.md), [Humanizer pipeline](HUMANIZER_DIALOGUE_PIPELINE.md), [Player/developer boundary](PLAYER_DEVELOPER_CONTENT_BOUNDARY.md), [Story system](STORY_SYSTEM.md) |
| NPC dan Warga | [NPC publication](NPC_PUBLICATION_POLICY.md), [Warga & Kronik](YZ_PHONE_WARGA_KRONIK.md), canonical JSON dan wiki characters/ |
| Misi dan cutscene | [Quest assets](QUEST_ASSETS_ACTIONS_PASIRLUYU.md), [Cutscene concepts](NPC_QUEST_CUTSCENE_CONCEPT.md), [Production](CUTSCENE_PRODUCTION_STANDARD.md) |
| Migrasi dan cleanup | [Migration](STANDALONE_GAME_MIGRATION_20261126.md), [Cleanup](REPOSITORY_CLEANUP_20261127.md), [Web boundary](WEB_INTEGRATION_BOUNDARY.md) |

Skills: routing wajib di AGENTS.md. QA: Node 24, `npm ci`, `npm run qa:check` atau `npm run qa:release`. Hasil tes fixture tidak membuktikan login/save live.

## Hierarki data
Runtime adalah kode dan tes, 248 identitas dari roster canonical, Character Bible dari JSON per NPC, wiki sebagai turunan, legacy cast hanya untuk cerita aktif yang terhubung secara sah. Kronik hanya kejadian save. Jangan menilai semua NPC, quest atau lokasi sudah playable dari katalog.

## Historis / desain, bukan perintah runtime
Dokumen GDD, atlas Bandung, blueprint, reference documents, tools, audit tanggal lama, handoff NPC dan laporan migrasi memberi konteks. Rujukan lama 16px/atlas/cutting/shared assets, satu-repo pertanian, staging preview rutin atau nomor versi lama tidak berlaku sebagai instruksi aktif. Jangan menghapus data NPC atau aset aktif berdasarkan dokumen historis. 
