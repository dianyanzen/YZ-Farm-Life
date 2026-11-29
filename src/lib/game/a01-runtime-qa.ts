const directions = ["down", "left", "right", "up"];
export const a01Headings = ["down", "down-left", "left", "up-left", "up", "up-right", "right", "down-right"];
const items = ["kopi-hitam", "teh-hangat", "bala-bala", "nasi-tutug"];
const states = ["full", "partial", "empty"];
// Hand positions read from the normalized individual down-facing PNGs.
// The last two eat frames have no attachment after the second bite.
const eatSockets = [[15, 10], [8, 11], [9, 8]] as const;
const drinkSockets = [[10, 11], [9, 9], [11, 7], [8, 16], [8, 17]] as const;
const consumptionPhases = [
  { event: "hold", state: "full" },
  { event: "raise", state: "full" },
  { event: "first-bite-or-sip", state: "partial" },
  { event: "last-bite-or-sip", state: "empty" },
  { event: "lower", state: "empty" },
] as const;

export function a01RuntimeQaEnabled() {
  if (typeof window === "undefined" || !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)) return false;
  try {
    return process.env.NEXT_PUBLIC_YZ_A01_RUNTIME_QA === "1";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
}

export function a01RuntimeQaAssets(): Record<string, string> {
  if (!a01RuntimeQaEnabled()) return {};
  const assets: Record<string, string> = {};
  function add(key: string) {
    assets["qa-a01-" + key] = "/api/game/a01-runtime-qa/" + key;
  }
  function group(action: string, headings: string[], count: number, start: number) {
    for (const dir of headings) for (let i = start; i < start + count; i++) add(`${action}-${dir}-${i}`);
  }
  group("basic", directions, 3, 0);
  for (const gait of ["walk", "run"]) group(gait, directions, 6, 0);
  group("weight", a01Headings, 3, 0);
  for (const action of ["hoe", "seed", "water", "harvest", "fish", "faucet", "take"]) group(action, directions, 3, 1);
  for (const [action, count] of [["sit", 4], ["sleep", 3], ["eat", 5], ["drink", 5]] as const) {
    group(action, ["down"], count, 1);
  }
  for (const item of items) for (const state of states) add(`item-${item}-${state}`);
  return assets;
}

export function a01QaActivity(key: string) {
  const match = /^(.+?)(?:-(down|left|right|up))?-(\d+)$/.exec(key);
  if (!match) return;
  const [, action, direction = "down", frame] = match;
  const item = items.find(value => value === action);
  // Reviewed Sit candidates are standing poses, so keep the legacy seating
  // path until a seated source with a defensible hip contact is available.
  if (action === "sit") return;
  if (!item) return { body: `${action}-${direction}-${frame}` };
  const drink = item === "kopi-hitam" || item === "teh-hangat";
  const index = Number(frame);
  const phase = consumptionPhases[index - 1];
  if (!phase) return;
  const { state, event } = phase;
  const sockets = drink ? drinkSockets : eatSockets;
  return { body: `${drink ? "drink" : "eat"}-down-${frame}`,
    item: !drink && state === "empty" ? undefined : `item-${item}-${state}`,
    socket: sockets[index - 1], itemAnchor: [10, 10] as const, event };
}
