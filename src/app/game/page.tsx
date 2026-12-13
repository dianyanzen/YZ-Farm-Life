import RosterUnavailable from "./roster-unavailable";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {readPrivateResidents} from "@/lib/game/private-residents";
import GameClient from "./game-client";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = {
  title: "YZ Farm Life — Pasirluyu, Kota Bandung",
  description: "Prototype game pertanian pixel-art dan cerita Pasirluyu, Kota Bandung."
};

export default async function GamePage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login");
  const residents=await readPrivateResidents();
  if(residents.length!==248)return <RosterUnavailable/>;
  return <GameClient hdMotionQa={process.env.YZ_HD_MOTION_QA==="1" && process.env.YZ_DOCKER_BUILD_MODE==="qa" && !process.env.VERCEL} engine="phaser" residents={residents} />;
}
