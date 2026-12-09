const env = import.meta.env;

export const config = {
  appVersion: __APP_VERSION__,
  supabaseUrl: String(env.VITE_SUPABASE_URL || "").trim(),
  supabaseAnonKey: String(env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || "").trim(),
  communityName: String(env.VITE_COMMUNITY_NAME || "Community Quest").trim(),
  communitySlug: String(env.VITE_COMMUNITY_SLUG || "community-quest").trim(),
  showCommunityIdentity: String(env.VITE_SHOW_COMMUNITY_IDENTITY || "false").trim() === "true",
  turnstileSiteKey: String(env.VITE_TURNSTILE_SITE_KEY || "").trim(),
  onesignalAppId: String(env.VITE_ONESIGNAL_APP_ID || "").trim(),
  refreshIntervalMs: 30_000,
};

export const isSupabaseConfigured =
  config.supabaseUrl.length > 0 &&
  config.supabaseAnonKey.length > 0 &&
  !config.supabaseAnonKey.includes("replace-with");

export function authCallbackUrl(): string {
  return `${window.location.origin}/auth/callback`;
}
