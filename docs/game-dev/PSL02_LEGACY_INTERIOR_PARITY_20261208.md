# PSL-02 HD: Legacy contract for house, shed and storage

Scope: phase after coherent farm/irrigation. The static HD Tester is anonymous and its crop session is temporary. Passing the outdoor smoke does not establish indoor or save parity. Do not release HD Official until the following behavior runs with the same canonical state and passes on desktop and touch.

## Source of truth

| Behavior | Legacy source | HD adoption |
| --- | --- | --- |
| Enter and exit | `src/lib/game/model.ts`: `interactDoor`, `HOME`, `SHED`, `INTERACTION_HITBOXES` | Use canonical transitions on saved/real game. Translate the exterior HD owner/approach through the existing projection; do not replace Legacy door/save coordinates with map art anchors. |
| Indoor walkability | `homeBlocked` and canonical room layout; `src/lib/game/yanzen-interior-art.ts` | Reuse published rooms, collision and furniture slots. Test scenery width/depth independently; furniture silhouette is not the whole collider. |
| Sleep | `canSleep`, `nextDay`, bedroom bed hitbox | In canonical game sleep belongs to the bed. Keep the outdoor Tester rest shortcut until indoor route and farming smoke are jointly verified; do not copy that shortcut into the real HD game. |
| Storage | `canManageTools`, `transferTool`, `upgradeToolBag` / `ToolWarehouse` in client | Reuse the rack-facing gate and existing panel/state; no second inventory, implicit new item, duplicate transfer, or capacity change. |
| Save | `safeLoad` and existing persistence adapter | A location transition is not a new game. Preserve existing location/position, crop IDs, inventory, equipped tool, money, quest progress and irrigation fields across save reload and renderer switch. |

## Implementation sequence

1. Start with one building: shed. Use the existing shed interior art/layout and rack interaction, and enter/exit via mapped exterior anchors. Verify no overlap discourages door use. Layout and preview use existing assets; a new asset has to replace an incumbent only when scale and placement improve.
2. Exercise actual store/take with the existing tool warehouse, including a full bag, a missing item, an equipped tool being stored, and attempted interaction away from the rack. Keep focus returned to game when the panel closes.
3. Port the house indoor entrance, approach bed, and day transition. Verify one sleep advances only one day; the correct wet crops advance; irrigation and tool equipment persist; exit lands outside the corresponding door facing outward.
4. Add parity to the existing `tests/game-starter-room-ui.mjs` or use equivalent public UI events in the target flow. Reuse its existing cases for safe DOM-driven movement, room asset decoding, doors, sleep, storage, and save. Test both renderer paths, keyboard/touch, old-save fixture, repeated round trips, slow cold load, and no external requests in the anonymous Tester.
5. Treat these as independently testable changes. A static demo can use a local test fixture, never point it at Supabase or let it masquerade as save parity. No Official rollout, production migration, or replacement of Legacy until the canonical flow and rollback are verified.

## Baseline anchors, not renderer coordinates

Legacy house exterior door (5,4); shed exterior door (11,4). Both interior spawn at (12,12), exterior return triggered by exit at (12,13). Bed and rack are respectively at (9,7) in their own scenes. These are canonical logical tiles; do not copy them blindly onto a scaled or projected HD floor. The 48 canonical crop IDs are unchanged.
