import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const createClient = () => {
  // Fail loudly and clearly rather than letting createBrowserClient throw an
  // opaque error (or fire requests at "undefined") when env vars are missing.
  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Supabase is not configured: NEXT_PUBLIC_SUPABASE_URL and " +
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set."
    );
  }
  return createBrowserClient(supabaseUrl, supabaseKey);
};
