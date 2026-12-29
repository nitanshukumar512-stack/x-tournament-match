import { createClient } from '@supabase/supabase-js';

export const gameTopic = (id: string) => `x-match-game-${id}`;

let client: ReturnType<typeof createClient> | undefined;

export function gameRealtimeClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
