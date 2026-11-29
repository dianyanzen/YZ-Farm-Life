const directions = ["down", "left", "right", "up"];
export const a01Headings = ["down", "down-left", "left", "up-left", "up", "up-right", "right", "down-right"];
const items = ["kopi-hitam", "teh-hangat", "bala-bala", "nasi-tutug"];
const states = ["full", "partial", "empty"];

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
  if (!item) return { body: `${action}-${direction}-${frame}` };
  const drink = item === "kopi-hitam" || item === "teh-hangat";
  const index = Number(frame);
  const state = index <= 2 ? "full" : index === 3 ? "partial" : "empty";
  // Provisional target-canvas sockets for QA. These need individual visual calibration.
  const sockets = [[17, 19], [17, 15], [15, 11], [17, 16], [17, 20]];
  return { body: `${drink ? "drink" : "eat"}-down-${frame}`,
    item: !drink && state === "empty" ? undefined : `item-${item}-${state}`,
    socket: sockets[index - 1] };
}
