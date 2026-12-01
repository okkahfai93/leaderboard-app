import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/db";
import { config, isSupabaseConfigured } from "@/lib/config";

export { isSupabaseConfigured };

const fallbackUrl = "http://127.0.0.1:54321";
const fallbackKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiJ9.placeholder";

export const supabase = createClient<Database>(
  isSupabaseConfigured ? config.supabaseUrl : fallbackUrl,
  isSupabaseConfigured ? config.supabaseAnonKey : fallbackKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
    },
  },
);
