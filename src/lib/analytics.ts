import { useEffect, useRef } from "react";
import i18n from "@/i18n";
import { config, isSupabaseConfigured } from "@/lib/config";
import { supabase } from "@/lib/supabase";
import type { Json, NotificationKind } from "@/types/db";

export const ANALYTICS_SESSION_KEY = "community-quest-analytics-session";

export type AnalyticsMode = "standard" | "adventure";
export type AnalyticsLanguage = "en" | "zh-CN";
export type ShareTarget = "event" | "community_join" | "feedback" | "other";
export type ShareChannel = "native" | "copy" | "whatsapp" | "telegram" | "email";

export type AnalyticsPayloads = {
  app_opened: { mode: AnalyticsMode; language: AnalyticsLanguage };
  leaderboard_viewed: { mode: AnalyticsMode };
  event_viewed: {
    surface: "member_event" | "public_event";
    status: "published" | "completed";
  };
  share_started: { target: ShareTarget; channel: ShareChannel };
  notification_opened: { kind: NotificationKind };
  whats_new_viewed: { version: string };
  retired_character_viewed: { surface: "own_profile" | "other_profile" };
  adventure_mode_toggled: { enabled: boolean; previous_enabled: boolean };
  leaderboard_searched: {
    query_length: number;
    result_count: number;
    mode: AnalyticsMode;
  };
  leaderboard_help_opened: { topic: "points" | "ranks"; mode: AnalyticsMode };
};

export const ANALYTICS_EVENT_NAMES: readonly (keyof AnalyticsPayloads)[] = [
  "app_opened",
  "leaderboard_viewed",
  "event_viewed",
  "share_started",
  "notification_opened",
  "whats_new_viewed",
  "retired_character_viewed",
  "adventure_mode_toggled",
  "leaderboard_searched",
  "leaderboard_help_opened",
];

export interface TrackOptions {
  eventId?: string | null;
  seasonId?: string | null;
  /** Optional sessionStorage flag for once-per-session events. */
  sessionKey?: string;
  /** Re-run key for usePageView, usually the record id. */
  key?: string;
  /** Skip tracking when false; useful while a public page resolves a session. */
  enabled?: boolean;
}

let fallbackSessionId: string | null = null;
const seen = new Set<string>();

function newSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function getAnalyticsSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(ANALYTICS_SESSION_KEY);
    if (existing) return existing;
    const generated = newSessionId();
    window.sessionStorage.setItem(ANALYTICS_SESSION_KEY, generated);
    return generated;
  } catch {
    if (!fallbackSessionId) fallbackSessionId = newSessionId();
    return fallbackSessionId;
  }
}

export function analyticsLanguage(): AnalyticsLanguage {
  const language = i18n.resolvedLanguage ?? i18n.language ?? "en";
  return language.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
}

export function analyticsMode(adventure: boolean): AnalyticsMode {
  return adventure ? "adventure" : "standard";
}

export async function track<K extends keyof AnalyticsPayloads>(
  name: K,
  properties: AnalyticsPayloads[K],
  options: TrackOptions = {},
): Promise<void> {
  if (!isSupabaseConfigured || options.enabled === false) return;

  try {
    await supabase.rpc("track_event", {
      p_event_name: name,
      p_session_id: getAnalyticsSessionId(),
      p_event_id: options.eventId ?? null,
      p_season_id: options.seasonId ?? null,
      p_app_version: config.appVersion,
      p_properties: properties as Json,
    });
  } catch {
    // Analytics must never surface errors to the user.
  }
}

export function trackOnce<K extends keyof AnalyticsPayloads>(
  key: string,
  name: K,
  properties: AnalyticsPayloads[K],
  options: TrackOptions = {},
): void {
  if (options.enabled === false) return;
  if (seen.has(key)) return;

  if (options.sessionKey) {
    try {
      if (window.sessionStorage.getItem(options.sessionKey)) return;
      window.sessionStorage.setItem(options.sessionKey, "1");
    } catch {
      // Storage can be blocked; the module-level guard still applies.
    }
  }

  seen.add(key);
  void track(name, properties, options);
}

export function usePageView<K extends keyof AnalyticsPayloads>(
  name: K,
  properties: AnalyticsPayloads[K],
  options: TrackOptions = {},
): void {
  const key = options.key ?? (name as string);
  const enabled = options.enabled !== false;
  const propertiesRef = useRef(properties);
  const optionsRef = useRef(options);
  propertiesRef.current = properties;
  optionsRef.current = options;
  const lastKey = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (lastKey.current === key) return;
    lastKey.current = key;
    void track(name, propertiesRef.current, optionsRef.current);
  }, [enabled, key, name]);
}
