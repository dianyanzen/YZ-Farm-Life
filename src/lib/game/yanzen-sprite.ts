import type { ActivityFrame } from "./character-activities";
import type { FieldFrame } from "./field-engine";
import type { fishingGeometry } from "./fishing-visuals";
import { WORLD } from "./model";
import { a01Headings, a01QaActivity, a01RuntimeQaEnabled } from "./a01-runtime-qa";

const rows = { down: 0, left: 1, right: 2, up: 3 } as const;
function individualIdleEnabled() {
  try {
    return process.env.NEXT_PUBLIC_YZ_QA_INDIVIDUAL_IDLE === "1";
  } catch (error) {
    // Standalone browser fixtures may run without a Node process shim.
    if (error instanceof ReferenceError) return false;
    throw error;
  }
}
export const yanzenIdleCandidates = individualIdleEnabled()
  ? Object.fromEntries(Object.keys(rows).map(direction => [
    `qa-idle-${direction}`, `characters/motion/A01/basic/${direction}/frame-01.png`
  ]))
  : {};
// Last opaque body row per legacy frame (alpha >= 128). Both engines use the
// idle stance's foot baseline of tile Y + 17, before intentional weight shifts.
const GAIT_FEET = [
  [35,33,34,35,33,34], [35,35,35,35,35,35], [35,35,35,35,35,35], [35,33,34,35,33,34],
  [37,32,33,37,32,35], [36,35,34,36,35,35], [36,35,34,36,35,35], [37,32,33,37,32,35],
] as const;
const TURN_FEET: readonly (readonly number[])[] = [
  [37,37,38], [37,37,37], [36,36,36], [35,37,37],
  [35,37,37], [35,37,37], [36,36,36], [37,37,37],
];

type PlayerMotion = Pick<FieldFrame, "state" | "position" | "pose" | "running" | "weight" | "action">;
type HeldProp = { key: string; x: number; y: number; angle?: number };
type PlayerSprite = { x: number; y: number; prop?: HeldProp } & (
  { source: "asset"; key: string } |
  { source: "people" | "gaits" | "turns"; row: number; column: number; width: number; height: number }
);

const farmHands = {
  hoe: [[18,13],[20,21],[17,19]],
  seed: [[15,17],[19,22],[18,18]],
  water: [[18,16],[19,20],[19,19]],
  harvest: [[15,22],[18,23],[17,17]],
} as const;

// A partially loaded motion action must not alternate individual and legacy
// silhouettes across frames or directions. This is local QA selection only.
function qaMotionPackReady(body: string, loaded: (key: string) => boolean) {
  const action = body.split("-")[0];
  if (action === "basic") return Object.keys(rows).every(dir => loaded(`qa-a01-basic-${dir}-1`));
  if (action !== "walk" && action !== "run" && action !== "weight") return true;
  const headings = action === "weight" ? a01Headings : Object.keys(rows);
  const count = action === "weight" ? 3 : 6;
  return headings.every(dir => {
    for (let frame = 0; frame < count; frame++) {
      if (!loaded(`qa-a01-${action}-${dir}-${frame}`)) return false;
    }
    return true;
  });
}

/** Both renderers place the same body at the same world-space anchor. */
export function yanzenSprite(
  { state, position, pose, running, weight, action }: PlayerMotion,
  activity?: ActivityFrame,
  fish?: ReturnType<typeof fishingGeometry>,
  hasIndividualFrame?: (key: string) => boolean,
): PlayerSprite {
  const point = activity?.anchor ?? position;
  const x = Math.round(point.x * WORLD.tile);
  const y = Math.round(point.y * WORLD.tile);
  const atom = { source: "asset", x: x - 2, y: y - 12 } as const;
  if (a01RuntimeQaEnabled()) {
    const active = action && action.use.origin.x === state.player.x && action.use.origin.y === state.player.y ? action : undefined;
    const activityKey = activity?.key ?? (fish ? `fish-${position.dir}-${fish.spriteFrame + 1}`
      : active ? `${active.use.tool}-${active.use.origin.dir}-${active.frame + 1}` : undefined);
    const selection = activityKey ? a01QaActivity(activityKey) : undefined;
    const wide = !activityKey && (weight || pose !== null);
    const body = selection?.body ?? (activityKey ? undefined
      : weight ? `weight-${a01Headings[weight.row]}-${weight.column}`
      : pose !== null ? `${running ? "run" : "walk"}-${position.dir}-${pose}`
      : `basic-${position.dir}-1`);
    const key = "qa-a01-" + body;
    const item = selection?.item ? "qa-a01-" + selection.item : undefined;
    if (body && hasIndividualFrame?.(key) && (!item || hasIndividualFrame(item)) &&
        (activityKey || qaMotionPackReady(body, hasIndividualFrame))) {
      const socket = selection?.socket;
      const itemAnchor = selection?.itemAnchor;
      const prop = item && socket && itemAnchor ? {
        key: item, x: atom.x + socket[0] - itemAnchor[0], y: atom.y + socket[1] - itemAnchor[1]
      } : undefined;
      if (wide) return { ...atom, key, x: x - 6 + (weight?.shiftX ?? 0), y: y - 18 + (weight?.shiftY ?? 0) };
      if (body === "sleep-down-2") {
        // The sleep activity's world anchor is on the mattress. Align the
        // export's flank contact to that point rather than using a foot line.
        return { ...atom, key, x: x + 10 - 12, y: y + 2 - 14 };
      }
      if (active && !activity && !fish) {
        const { tool, origin } = active.use;
        const index = active.frame as 0 | 1 | 2;
        const [handX, handY] = farmHands[tool][index];
        if (tool !== "harvest" || index !== 0) return { ...atom, key, prop: {
          key: `held-${tool}`, x: atom.x + (origin.dir === "left" ? 24 - handX : handX),
          y: atom.y + handY - (origin.dir === "up" ? 2 : 0),
          angle: (origin.dir === "left" ? -1 : 1) * (index - 1) * (tool === "hoe" ? 0.65 : 0.25),
        } };
      }
      return { ...atom, key, prop };
    }
  }
  if (activity) {
    const prop = activity.propKey ? { key: activity.propKey, x: atom.x, y: atom.y } : undefined;
    return { ...atom, key: activity.key, prop };
  }
  if (fish) return { ...atom, key: `fish-${position.dir}-${fish.spriteFrame + 1}` };
  if (action && action.use.origin.x === state.player.x && action.use.origin.y === state.player.y) {
    const { tool, origin } = action.use;
    const index = action.frame as 0 | 1 | 2;
    const [handX, handY] = farmHands[tool][index];
    const x = origin.dir === "left" ? 24 - handX : handX;
    const y = handY - (origin.dir === "up" ? 2 : 0);
    const angle = (origin.dir === "left" ? -1 : 1) * (index - 1) * (tool === "hoe" ? 0.65 : 0.25);
    return { ...atom, key: `${tool}-${origin.dir}-${index + 1}`,
      prop: tool === "harvest" && index === 0 ? undefined :
        { key: `held-${tool}`, x: atom.x + x, y: atom.y + y, angle } };
  }
  if (weight) {
    return { source: "turns", row: weight.row, column: weight.column, width: 32, height: 40,
      x: x - 6 + weight.shiftX, y: y + 17 - TURN_FEET[weight.row][weight.column] + weight.shiftY };
  }
  if (pose !== null) {
    const row = rows[position.dir] + (running ? 4 : 0);
    return { source: "gaits", row, column: pose,
      width: 32, height: 40, x: x - 6, y: y + 17 - GAIT_FEET[row][pose] };
  }
  const idleKey = `qa-idle-${position.dir}`;
  if (Object.hasOwn(yanzenIdleCandidates, idleKey) && hasIndividualFrame?.(idleKey)) {
    // The candidate anchor (12,30) lands on world tile (10,18),
    // preserving the existing sprite origin and actor depth.
    return { ...atom, key: idleKey };
  }
  return { source: "people", row: rows[position.dir], column: 1, width: 24, height: 32, x: atom.x, y: atom.y };
}
