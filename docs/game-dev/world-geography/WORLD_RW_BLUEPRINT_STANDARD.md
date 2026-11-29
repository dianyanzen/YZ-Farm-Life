# RW Master Blueprint — one RW at a time

Owner instruction 29 Nov 2026: do not physically build 1,142 RW simultaneously. Each RW has a design dossier; production only one explicitly selected slot. All 1,138 reserved remain locked; four Pasirluyu scenes protected. No runtime, save, DB, assets or deployment change.

Read `rw-dossiers/index.json`, district shard, `rw-content-standard.json`, infrastructure V3, and neighbor dossiers before selecting a map. Then review narrative/landmark reservations, canonical NPC verification for existing runtime quests only, tile mask, buildings/interiors, activities, assets, collision/pathfinding, portals, save, visual and mobile/desktop QA. Unknown content explicitly NOT_AUTHORED; proposed roles and fictional RW anchors not cadastral truth. No bulk construction or automatic release. Preserve old 72 edges and 11 outside roadworks closures.

Story: recovered original Library HTML documents dated 16 Nov 2026. Six chapters, four optional profession chapters, 15 night events, 151 exploration and 151 job entries, historical 39/69 NPC lists (overlap), 11 current runtime quest entries. Later year concepts recovered, detailed chapters not recovered. Current runtime takes precedence: original photo stays with Nani. Pesan Misterius recovered as partial concept. All hidden material in developer JSON, never publish or bundle to /maps. NPC runtime-only: misi belum diimplementasikan tidak memuat nama/ID/assignment NPC. 108 referensi historis dihapus dari 30 dossier aktif; 39/69 arsip tetap dapat ditelusuri pada commit sumber `46fde5b3f0c659b5472356de6d9a29ebe6b96613`, tidak disalin ke payload aktif. Roster canonical 248 dan 11 entri quest runtime tidak diubah.

Landmark: 32 prioritized reservations; only five village references supported by retrieved sources, 27 require address review; actual game RW is fictional. 664 existing OSM public POI references mapped to nearest adapted slot within matched village; not 664 unique landmark assets or citywide coverage. © OpenStreetMap contributors ODbL. Google Maps live visual not verified. No real worship site attached to fictional haunting.

QA sumber: isolated JS data integrity and HTML payload passed. Konsolidasi: pemeriksaan struktural 30 shard, 1.142 slot, empat scene playable, 327 konsep tanpa penetapan NPC, 11 entri runtime identik. Review editorial nama pengganti, browser/runtime dan qa:release belum dijalankan. No physical content built.

```json
{
  "rw": 1142,
  "districts": 30,
  "villages": 151,
  "playable": 4,
  "reserved": 1138,
  "main_chapters": 6,
  "profession_chapters": 4,
  "night_events": 15,
  "other_secret": 1,
  "exploration_missions": 151,
  "profession_jobs": 151,
  "historical_npc_original": 39,
  "historical_npc_extended": 69,
  "runtime_quest_entries": 11,
  "landmarks": 32,
  "landmark_village_supported": 5,
  "poi_reference": 664,
  "poi_mapped": 664,
  "external_closures": 11,
  "qa": "ISOLATED_JS_DATA_PASS",
  "browser": "NOT_RUN",
  "runtime": "NOT_RUN"
}
```
