import {NextResponse} from "next/server";
import {readPrivateResidents} from "@/lib/game/private-residents";
export const dynamic="force-dynamic";
export const runtime="nodejs";
/** No roster contents or identities are ever returned by this endpoint. */
export async function GET(){
 const residents=await readPrivateResidents();
 const ready=residents.length===248;
 const releaseSha=process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.YZ_RELEASE_SHA;
 const revision=releaseSha && /^[a-f0-9]{40}$/.test(releaseSha) ? releaseSha : null;
 return NextResponse.json(
  {ready,count:ready?residents.length:0,source:"private-canonical-roster",version:"2026-11-22",revision},
  {status:ready?200:503,headers:{"Cache-Control":"private, no-store"}}
 );
}
