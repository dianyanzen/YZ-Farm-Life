import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { newGame } from "@/lib/game/model";
import { nextSaveRevision } from "@/lib/game/save-revision";
import { hasGameRequestOrigin } from "@/lib/game/request-origin";

const noStore = { "Cache-Control": "private, no-store" };

/** Reset only the authenticated player's save, never auth, roster or other accounts.
 * Only invoked after the player confirms the destructive action in YZ Phone.
 */
export async function resetPlayerProgress(request: Request) {
  if (!hasGameRequestOrigin(request)) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 403, headers: noStore });
  }

  const db = await createClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Sesi permainan tidak ditemukan." }, { status: 401, headers: noStore });
  }

  // The save is the sole private progress record. Replace it with the canonical
  // first-day state, including NPC relationships, missions, choices and rewards.
  const { data: previous, error: readError } = await db.from("yz_game_saves")
    .select("updated_at").eq("user_id", user.id).maybeSingle();
  if (readError) {
    console.error("YZ game reset read error:", readError.code);
    return NextResponse.json({ error: "Catatan permainan belum bisa direset." }, { status: 503, headers: noStore });
  }

  const initial = newGame();
  const expected = previous?.updated_at ?? null;
  const row = { user_id: user.id, version: 1, data: initial, updated_at: nextSaveRevision(expected) };
  // A concurrent save or reset must not be overwritten using the same revision.
  // Do not retry a destructive action automatically after a conflict.
  const operation = expected === null
    ? db.from("yz_game_saves").insert(row).select("updated_at").single()
    : db.from("yz_game_saves").update(row).eq("user_id", user.id)
        .eq("updated_at", expected).select("updated_at").maybeSingle();
  const { data, error } = await operation;
  if (error?.code === "23505" || (!error && !data)) {
    return NextResponse.json({ error: "Progres permainan sudah berubah di perangkat lain. Muat ulang untuk melihat catatan terbaru." },
      { status: 409, headers: noStore });
  }
  if (error || !data) {
    console.error("YZ game reset error:", error?.code);
    return NextResponse.json({ error: "Reset gagal. Progres lama tidak diubah." }, { status: 503, headers: noStore });
  }

  return NextResponse.json({ reset: true, updatedAt: data.updated_at }, { headers: noStore });
}
