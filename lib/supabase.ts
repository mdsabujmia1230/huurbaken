import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client (service role).
 * Never import this from a Client Component — the service-role key
 * must never reach the browser. Used only in app/api/leads/route.ts.
 *
 * Returns null when the env vars are not configured yet, so the site
 * keeps working in demo mode before Sabuj adds the keys in Vercel.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) return null;
  if (url.includes("your-project-ref") || serviceRoleKey.includes("your-")) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
