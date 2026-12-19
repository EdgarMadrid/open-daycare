import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/**
 * Server-only admin client (service role key). Bypasses RLS — use ONLY in
 * Route Handlers for flows that run without a user session, e.g. the
 * invitation lookup during account activation (SPEC 11).
 */
export function createAdminClient(): SupabaseClient {
  return createSupabaseClient(supabaseUrl!, serviceRoleKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
