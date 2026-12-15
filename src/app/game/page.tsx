import RosterUnavailable from "./roster-unavailable";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {readPrivateResidents} from "@/lib/game/private-residents";
import GameClient from "./game-client";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = {
  title: "YZ Farm Life | Kota Bandung",
  description: "Rawat kebun, kenali tetangga, dan jalani hari-harimu di Kota Bandung."
};

export default async function GamePage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login");
  const residents=await readPrivateResidents();
  if(residents.length!==248)return <RosterUnavailable/>;
  return <GameClient engine="phaser" residents={residents} />;
}
