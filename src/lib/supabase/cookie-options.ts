export function getSupabaseCookieOptions() {
  const name = process.env.NEXT_PUBLIC_SUPABASE_COOKIE_NAME;
  return name ? { name } : undefined;
}
