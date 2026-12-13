import { isAllowedGameOrigin } from "@/lib/game/request-origin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AUTH_METHODS: Record<string, readonly string[]> = {
  "auth/v1/signup": ["POST"],
  "auth/v1/token": ["POST"],
  "auth/v1/logout": ["POST"],
  "auth/v1/recover": ["POST"],
  "auth/v1/user": ["GET", "PUT"],
  "auth/v1/verify": ["POST"],
  "auth/v1/resend": ["POST"],
  "auth/v1/otp": ["POST"],
};
const MAX_BODY_BYTES = 256 * 1024;
const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "apikey",
  "authorization",
  "content-type",
  "prefer",
  "x-client-info",
  "x-supabase-api-version",
] as const;
const FORWARDED_RESPONSE_HEADERS = [
  "cache-control",
  "content-type",
  "expires",
  "retry-after",
  "x-kong-request-id",
  "x-request-id",
] as const;

type RouteContext = { params: Promise<{ path: string[] }> };

function jsonError(status: number, message: string) {
  return Response.json({ error: message }, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

async function readBoundedBody(request: Request): Promise<ArrayBuffer | undefined> {
  if (!request.body) return undefined;
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) throw new RangeError();

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new RangeError();
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body.buffer as ArrayBuffer;
}

async function proxyAuth(request: Request, context: RouteContext) {
  const method = request.method.toUpperCase();
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const refererOrigin = referer ? (() => {
    try { return new URL(referer).origin; } catch { return null; }
  })() : null;
  const safeReadOrigin = method === "GET" && (
    isAllowedGameOrigin(request, refererOrigin) ||
    (request.headers.get("sec-fetch-site") === "same-origin" &&
      isAllowedGameOrigin(request, new URL(request.url).origin))
  );
  if (!isAllowedGameOrigin(request, origin) && !safeReadOrigin) {
    return jsonError(403, "Permintaan tidak valid.");
  }

  const { path } = await context.params;
  if (!Array.isArray(path) || path.length !== 3 ||
      path.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) {
    return jsonError(404, "Rute akun tidak ditemukan.");
  }
  const authPath = path.join("/");
  const methods = AUTH_METHODS[authPath];
  if (!methods) return jsonError(404, "Rute akun tidak ditemukan.");
  if (!methods.includes(method)) return jsonError(405, "Metode tidak didukung.");

  const upstreamValue = process.env.SUPABASE_URL_INTERNAL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!upstreamValue) return jsonError(503, "Layanan akun belum tersedia.");
  let upstreamUrl: URL;
  try {
    upstreamUrl = new URL(upstreamValue);
    if (!(["http:", "https:"].includes(upstreamUrl.protocol)) || upstreamUrl.username || upstreamUrl.password ||
        upstreamUrl.pathname !== "/" || upstreamUrl.search || upstreamUrl.hash) {
      return jsonError(503, "Layanan akun belum tersedia.");
    }
  } catch {
    return jsonError(503, "Layanan akun belum tersedia.");
  }

  let body: ArrayBuffer | undefined;
  try {
    body = method === "GET" ? undefined : await readBoundedBody(request);
  } catch (error) {
    if (error instanceof RangeError) return jsonError(413, "Permintaan akun terlalu besar.");
    return jsonError(400, "Permintaan akun tidak dapat dibaca.");
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value && value.length <= 4096) headers.set(name, value);
  }
  if (!headers.has("apikey")) return jsonError(400, "Kunci aplikasi tidak tersedia.");
  if (origin && isAllowedGameOrigin(request, origin)) headers.set("origin", origin);

  const requestUrl = new URL(request.url);
  if (requestUrl.search.length > 2048) return jsonError(414, "Permintaan akun terlalu panjang.");
  const target = new URL(`/${authPath}${requestUrl.search}`, upstreamUrl.origin);
  try {
    const response = await fetch(target, {
      method,
      headers,
      ...(body ? { body } : {}),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]),
    });
    if (response.status >= 300 && response.status < 400) {
      return jsonError(502, "Layanan akun memberi respons yang tidak valid.");
    }
    const responseHeaders = new Headers({ "Cache-Control": "private, no-store" });
    for (const name of FORWARDED_RESPONSE_HEADERS) {
      const value = response.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch {
    return jsonError(503, "Layanan akun belum merespons.");
  }
}

export const GET = proxyAuth;
export const POST = proxyAuth;
export const PUT = proxyAuth;
