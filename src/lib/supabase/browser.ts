import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseCookieOptions } from './cookie-options';
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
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
