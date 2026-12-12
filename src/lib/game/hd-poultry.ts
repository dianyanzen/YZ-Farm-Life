import { interactPoultry, POULTRY, type GameState } from "./model";

export type HdPoultryCommand = "feed" | "collect";

/** Apply the canonical coop interaction after the HD scene has selected its feeder or nest. */
export function applyHdPoultryAction(state: GameState, command: HdPoultryCommand) {
  if (state.location !== "field") return { state, message: "Periksa kandang ayam di kebun." };
  const target = command === "feed" ? POULTRY.feeder : POULTRY.nest;
  const simulated: GameState = {
    ...state,
    player: { x: target.x, y: target.y - 1, dir: "down" },
  };
  const result = interactPoultry(simulated, command);
  return {
    state: result.state === simulated
      ? state
      : { ...result.state, location: state.location, player: state.player },
    message: result.message,
  };
}
