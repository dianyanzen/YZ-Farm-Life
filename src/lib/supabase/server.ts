import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseCookieOptions } from './cookie-options';
export async function createClient(){
  const store=await cookies();
  const url=process.env.SUPABASE_URL_INTERNAL||process.env.NEXT_PUBLIC_SUPABASE_URL!;
  return createServerClient(url,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{
    cookieOptions:getSupabaseCookieOptions(),
    cookies:{
      getAll(){return store.getAll()},
      setAll(values){try{values.forEach(({name,value,options})=>store.set(name,value,options))}catch{/* Server Components cannot write cookies; proxy refreshes sessions. */}}
    }
  });
}
