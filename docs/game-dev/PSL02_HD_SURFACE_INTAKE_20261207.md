# PSL-02 HD surface intake — 7 December 2026

Nine individually owned scene surface candidates use the existing seamless RGB derivatives, exact manifest blob/hash, 256 px decoded runtime pattern and an explicit logical repeat period. No change to roads, paths, water, farms, collision or game state. Surface tiling is one continuous material per scene surface, not shared entity/instance artwork. Terrain, road, river and ground masks remain separate from solid props. The same fallback is retained when a candidate fails. The two-at-a-time surface decoder shares the existing serialized candidate queue.

| Asset | Consumer | Internal repeat period |
|---|---|---|
| TER-01 | grass | 48 |
| TER-02 | lush | 54 |
| TER-05 | yard | 42 |
| TER-12 | bank | 40 |
| INF-01 | road | 42 |
| INF-03 | village-road | 36 |
| INF-04 | footpath | 28 |
| INF-05 | shoulder | 36 |
| WAT-02 | water | 72 |

47 individual prop candidates plus 9 scene material bindings = 56 of the audited 251 masters represented. Three low-opacity organic lush-grass regions soften empty boundaries; verify their edges, texture scale, river finish, shoulder, village road, footpath and door landing on actual mobile/desktop. Native PNG/hash/seam tests added, not run. Browser smoke updated, not run. Exact inline scripts compile; existing isolated core 78 checks and 797 reachable tiles unchanged. Current full-resolution derivative transfer requires measurement and optimization before release. No deployment or visual approval.
