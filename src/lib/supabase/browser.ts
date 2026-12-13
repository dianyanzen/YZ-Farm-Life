import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseCookieOptions } from './cookie-options';
export function createClient() {
  // The browser reaches Auth through this app's same-origin route. The server
  // route forwards only the allowlisted Auth API calls over the private Docker
  // network, so phones do not need direct access to Supabase's host port.
  const supabaseUrl = typeof window === 'undefined'
    ? process.env.NEXT_PUBLIC_SUPABASE_URL!
    : `${window.location.origin}/supabase/`;
  return createBrowserClient(
    supabaseUrl,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: getSupabaseCookieOptions(),
      global: {
        fetch: (input, init) => {
          const timeout = AbortSignal.timeout(12_000);
          const originalSignal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
          const signal = originalSignal ? AbortSignal.any([originalSignal, timeout]) : timeout;
          return fetch(input, { ...init, signal });
        },
      },
    },
  );
}
