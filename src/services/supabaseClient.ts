import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Centralized Supabase client.
 *
 * Vite only exposes environment variables that are prefixed with `VITE_`,
 * and they are read through `import.meta.env` (never `process.env`).
 *
 * Required variables (see `.env`):
 *   - VITE_SUPABASE_URL              -> your project URL
 *   - VITE_SUPABASE_PUBLISHABLE_KEY  -> your publishable key
 *
 * The publishable key is designed to be public and is the ONLY key that may
 * live in frontend code. Never place the Supabase secret / service_role key
 * in a `VITE_` variable, as it would be bundled into the browser.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing Supabase environment variables. Please set VITE_SUPABASE_URL and ' +
      'VITE_SUPABASE_PUBLISHABLE_KEY in your .env file (see .env.example), then ' +
      'restart the dev server.'
  );
}

export const supabase: SupabaseClient = createClient(
  supabaseUrl,
  supabasePublishableKey
);

/**
 * Lightweight connectivity check.
 * Pings the Supabase Auth health endpoint with the publishable key.
 * Useful to confirm that the URL and key are configured correctly.
 */
export async function testSupabaseConnection(): Promise<boolean> {
  const response = await fetch(`${supabaseUrl}/auth/v1/health`, {
    headers: { apikey: supabasePublishableKey },
  });
  return response.ok;
}
