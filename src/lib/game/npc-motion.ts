import { npcHere, type Direction, type GameState } from "./model";

type Point = { x: number; y: number };
export type NpcStep = Point & { dir: Direction; frame: number };

export const STEP_DURATION = 160;

export class NpcMotion {
  private clock?: Pick<GameState, "day" | "location" | "minutes">;
  private positions = new Map<string, Point>();
  private steps = new Map<string, { from: Point; to: Point; began: number }>();

  update(state: GameState, now: number, reduced: boolean) {
    const clock = this.clock;
    const sameScene = clock?.location === state.location && clock.day === state.day;
    if (!sameScene || reduced) this.steps.clear();

    if (!sameScene || clock.minutes !== state.minutes) {
      const next = new Map(npcHere(state).map(npc => [npc.id, { x: npc.x, y: npc.y }]));
      this.steps.clear();
      if (sameScene && !reduced && state.minutes > clock.minutes) {
        for (const [id, to] of next) {
          const from = this.positions.get(id);
          if (from && Math.abs(to.x - from.x) + Math.abs(to.y - from.y) === 1) {
            this.steps.set(id, { from, to, began: now });
          }
        }
      }
      this.positions = next;
      this.clock = { location: state.location, day: state.day, minutes: state.minutes };
    }

    const poses = new Map<string, NpcStep>();
    for (const [id, step] of this.steps) {
      const phase = Math.min(1, (now - step.began) / STEP_DURATION);
      if (phase === 1) {
        this.steps.delete(id);
        continue;
      }
      const dx = step.to.x - step.from.x, dy = step.to.y - step.from.y;
      const dir = dx > 0 ? "right" : dx < 0 ? "left" : dy > 0 ? "down" : "up";
      poses.set(id, { x: step.from.x + dx * phase, y: step.from.y + dy * phase,
        dir, frame: phase < 0.5 ? 0 : 2 });
    }
    return poses;
  }
}
