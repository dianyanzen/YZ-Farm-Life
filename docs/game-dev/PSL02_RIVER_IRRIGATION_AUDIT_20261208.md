# PSL-02 river irrigation asset audit

Scope: anonymous HD Tester. The pictured game system draws from the river through an intake, a buried supply line, a raised tank, a shutoff tap and an open garden channel. It is not a real hydraulic simulation. Legacy state, player saves, terrain, official release and existing master files are unchanged.

| Asset | Runtime use | Admission decision |
| --- | --- | --- |
| WAT-14-CLOSED / WAT-14-OPEN | One tap in two poses, same thread contact and scale, open jet meets the channel inlet | Use the matching checked-alpha pair. Do not mix in the earlier red-handled faucet. |
| WAT-18 | Short elbow at the tank coupling | Use only as a fitting; do not stretch it into a straight pipe. |
| WAT-08 | Small intake ripple when open | Use only within the river mouth; off when the tap is closed. |
| WAT-11 | Small momentary water cue where the jet enters the catch channel | Use at the endpoint, not as a static strip for the entire canal. |
| water-tank-01 / tank-stand-01 | Two independent sprites mounted together, with raised supply connection | Use both; keep separate master ownership, no merged master image. |
| Older straight-pipe design reference W07 | Not found as a runtime asset in this checkout | Draw the short exposed pipe sections at gameplay scale using coherent finish; keep the long run buried. Don't depict an exposed pipe across the village road or crop cells. |
| INF-12 / WAT-20 | Road drainage / cistern | Exclude from this installation; these have different roles. |

QA: verify seven source and output hashes, transparent corners and uniform scaling, endpoints at real river and bank collision geometry, source-to-tank-to-tap order, visible outer channel outside all 48 cells, access to the tap, and open/close state keeping existing moisture. Render portrait with all 48 planting cells visible. The buried section is intentionally not a blocked path.
