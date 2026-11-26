export function hasGameRequestOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const expectedOrigin = process.env.YZ_GAME_PUBLIC_ORIGIN || new URL(request.url).origin;
  return origin === expectedOrigin;
}
