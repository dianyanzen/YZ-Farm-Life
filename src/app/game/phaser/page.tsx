import GameEntry from "../game-entry";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = { title: "YZ Farm Life — Phaser" };

export default function PhaserPage() {
  return <GameEntry engine="phaser" />;
}
