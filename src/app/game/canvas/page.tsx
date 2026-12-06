import GameEntry from "../game-entry";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = { title: "YZ Farm Life — Canvas fallback" };

export default function CanvasPage() {
  return <GameEntry engine="canvas" />;
}
