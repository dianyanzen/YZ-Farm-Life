import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ asset: string }> }) {
  const { asset } = await context.params;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname);
  const localHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(request.headers.get("host") ?? "");
  if (!local || !localHost || process.env.VERCEL || process.env.YZ_A01_RUNTIME_QA !== "1" ||
      !/^[a-z][a-z0-9-]{0,60}$/.test(asset)) return new Response(null, { status: 404 });
  const bytes = await readFile(resolve("tmp/a01-runtime-qa", asset + ".png")).catch(() => null);
  if (!bytes) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
  });
}
