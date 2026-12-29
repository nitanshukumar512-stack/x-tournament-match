import { createServerClient, type SetAllCookies } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
function publicKey() { return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; }
export function configured() { return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && publicKey() && process.env.SUPABASE_SERVICE_ROLE_KEY); }
export async function sessionClient() {
  const jar=await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,publicKey()!,{cookies:{getAll:()=>jar.getAll(),setAll:(items:Parameters<SetAllCookies>[0])=>{try {items.forEach(({name,value,options})=>jar.set(name,value,options));} catch { /* Server components cannot write cookies. */ }}}});
}
export function db() { return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}}); }
export async function identity() {
  if(!configured()) return null;
  const client=await sessionClient(); const {data:{user}}=await client.auth.getUser();
  if(!user) return null;
  const {data:profile}=await db().from('profiles').select('*').eq('id',user.id).single();
  return profile && !profile.banned ? profile : null;
}
