import {
  buyWarungItem,
  INGGIT_WARUNG,
  interactPoultry,
  meetNpc,
  warungCounterStaffed,
  type Dialogue,
  type GameState,
  type WarungItem,
} from "./model";

export type HdWarungInteraction = {
  state: GameState;
  dialogue: Dialogue | null;
  message: string;
};

export function interactHdWarung(state: GameState): HdWarungInteraction {
  if (state.location !== "field") {
    return { state, dialogue: null, message: "Warung Inggit ada di kebun." };
  }
  if (!warungCounterStaffed(state.minutes)) {
    return { state, dialogue: null, message: "Warung Inggit buka pukul 06.00–15.00." };
  }
  const dialogue = meetNpc(state, "C08");
  return { state: dialogue.state, dialogue, message: "" };
}

function atHdWarungCounter(state: GameState): GameState {
  return {
    ...state,
    location: "field",
    player: { x: INGGIT_WARUNG.x, y: INGGIT_WARUNG.y + 1, dir: "up" },
  };
}

function preserveHdPosition(original: GameState, updated: GameState): GameState {
  return {
    ...updated,
    location: original.location,
    player: original.player,
    hdPosition: original.hdPosition,
  };
}

export function buyHdWarungItem(state: GameState, item: WarungItem) {
  if (state.location !== "field") {
    return { state, message: "Pesan langsung ke Inggit saat warung buka." };
  }
  const counterState = atHdWarungCounter(state);
  const result = buyWarungItem(counterState, item);
  return result.state === counterState
    ? { state, message: result.message }
    : { state: preserveHdPosition(state, result.state), message: result.message };
}

export function sellHdEggsToInggit(state: GameState) {
  if (state.location !== "field") {
    return { state, message: "Jual telur langsung ke Inggit saat warung buka." };
  }
  const counterState = atHdWarungCounter(state);
  const result = interactPoultry(counterState, "sell-eggs");
  return result.state === counterState
    ? { state, message: result.message }
    : { state: preserveHdPosition(state, result.state), message: result.message };
}
