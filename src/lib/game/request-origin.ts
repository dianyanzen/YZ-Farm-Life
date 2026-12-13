function canonicalOrigin(value: string): string | null {
  try {
    const parsed = new URL(value);
    if (parsed.origin !== value || parsed.username || parsed.password || parsed.pathname !== "/" ||
        parsed.search || parsed.hash || !["http:", "https:"].includes(parsed.protocol)) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function isAllowedGameOrigin(request: Request, value: string | null): boolean {
  if (!value) return false;
  const origin = canonicalOrigin(value);
  if (!origin) return false;

  const requestOrigin = new URL(request.url).origin;
  const primaryOrigin = process.env.YZ_GAME_PUBLIC_ORIGIN || requestOrigin;
  const extraOrigins = (process.env.YZ_GAME_ALLOWED_ORIGINS || "")
    .split(",")
    .map(value => value.trim())
    .filter(Boolean);
  const allowed = [primaryOrigin, ...extraOrigins]
    .map(canonicalOrigin)
    .filter((candidate): candidate is string => candidate !== null);
  return allowed.includes(origin);
}

export function hasGameRequestOrigin(request: Request): boolean {
  return isAllowedGameOrigin(request, request.headers.get("origin"));
}
