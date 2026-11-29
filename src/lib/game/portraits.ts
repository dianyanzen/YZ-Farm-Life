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
function individualA01PortraitQaEnabled() {
  try { return process.env.NEXT_PUBLIC_YZ_QA_A01_INDIVIDUAL_PORTRAITS === "1"; }
  catch (error) { if (error instanceof ReferenceError) return false; throw error; }
}
/** Candidate paths stay opt-in; callers must retain their legacy fallback on load failure. */
export function a01IndividualExpressionPath(id: string, emotion: string, enabled = individualA01PortraitQaEnabled()) {
  if (id !== "A01" || !enabled || !PORTRAIT_EMOTIONS.includes(emotion as PortraitEmotion)) return undefined;
  return `/game/assets/portraits/A01/identity-v2/expressions/${emotion}.png`;
}
export type A01SpecialPortrait = "phone" | "profession";
export function a01IndividualSpecialPortraitPath(variant: A01SpecialPortrait, enabled = individualA01PortraitQaEnabled()) {
  if (!enabled) return undefined;
  return `/game/assets/portraits/A01/identity-v2/${variant}.png`;
}
export function a01LegacySpecialPortraitPath(variant: A01SpecialPortrait) {
  return variant === "profession"
    ? "/game/assets/portraits/bandung/professions/work-A01.png"
    : "/game/assets/portraits/bandung/phone/phone-A01.png";
}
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
