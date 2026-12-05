import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { readPrivateResidents } from "@/lib/game/private-residents";
import GameClient from "./game-client";
import RosterUnavailable from "./roster-unavailable";

/** Shared authenticated entry for the canonical game and internal renderer routes. */
export default async function GameEntry({ engine }: { engine: "canvas" | "phaser" }) {
  const db = await createClient();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) redirect("/login");
  const residents = await readPrivateResidents();
  if (residents.length !== 248) return <RosterUnavailable />;
  return <GameClient engine={engine} residents={residents} />;
}
