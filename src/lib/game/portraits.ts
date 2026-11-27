import cast from "../../../game-assets/catalog/cast.json";

export const PORTRAIT_EMOTIONS = ["neutral", "happy", "sad", "worried", "surprised", "annoyed", "shy", "laughing"] as const;
// Horizontal offsets measured on the upper silhouette of each existing 192 px cell.
// These are display corrections for legacy art, not offsets for new source portraits.
const LEGACY_HEAD_OFFSETS: Readonly<Record<string, readonly number[]>> = {
  A01: [14, 10, 5, 4, 1, 5, -6, -9],
  A03: [11, 8, 6, 4, 3, 1, -6, -11],
  A04: [10, 11, 6, 2, 5, -3, -5, -12],
  C01: [7, 6, 6, 7, 8, -2, -3, 3],
  C08: [18, 21, 22, 20, 20, -5, 7, -2],
};
export function legacyPortraitTransform(id: string, column: number) {
  const offset = LEGACY_HEAD_OFFSETS[id]?.[column] ?? 0;
  const scale = id === "C08" ? 0.91 : 1;
  return `translateX(${-offset * scale / 192 * 100}%) scale(${scale})`;
}
export type PortraitEmotion = (typeof PORTRAIT_EMOTIONS)[number];
export function iyanPortraitFor(emotion: PortraitEmotion, neutral: string) {
  if (emotion === "neutral") return neutral;
  const version = neutral.split("?")[1];
  return `/game/assets/portraits/iyan/${emotion}.png${version ? "?" + version : ""}`;
}
export const EMOTION_LABELS: Record<PortraitEmotion, string> = {
  neutral: "Netral", happy: "Senang", sad: "Sedih", worried: "Khawatir",
  surprised: "Terkejut", annoyed: "Kesal", shy: "Malu", laughing: "Tertawa",
};
export const PORTRAIT_CHARACTERS = cast.characters.map(person => ({
  id: person.id, name: person.name, role: person.role, occupation: person.occupation,
  sheet: "/game/assets/portraits/" + person.id + ".png",
  hobby: person.hobby, personality: person.personality,
}));
export function portraitCharacter(id: string) { return PORTRAIT_CHARACTERS.find(person => person.id === id); }
export function portraitColumn(emotion: string) {
  const column = PORTRAIT_EMOTIONS.indexOf(emotion as PortraitEmotion);
  return column < 0 ? 0 : column;
}
