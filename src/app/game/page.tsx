import GameEntry from "./game-entry";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = {
  title: "YZ Farm Life — Pasirluyu, Kota Bandung",
  description: "Prototype game pertanian pixel-art dan cerita Pasirluyu, Kota Bandung."
};

export default function GamePage() {
  return <GameEntry engine="phaser" />;
}
