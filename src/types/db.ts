export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type AppRole = "member" | "organizer";
export type SeasonStatus = "active" | "completed";
export type EventStatus = "published" | "completed";
export type RsvpStatus = "going" | "not_going";
export type AttendanceStatus = "registered" | "attended" | "no_show";
export type TitleKind = "common" | "event" | "auto";
export type TitleStatMode = "role" | "event" | "none";
export type CharacterStatus = "active" | "retired";
export type AwardSource = "attendance" | "title" | "auto";
export type StatCode = "str" | "dex" | "int" | "cha";

export type StatTotals = Record<StatCode, number>;

export interface StatProfile {
  primary?: StatCode;
  secondary?: StatCode | null;
  secondary_share?: number;
}

export interface Profile {
  id: string;
  display_name: string;
  role: AppRole;
  adventure_mode: boolean;
  created_at: string;
  updated_at: string;
}

export interface CommunitySettings {
  id: boolean;
  name: string;
  slug: string;
  adventure_mode_default: boolean;
  current_season_id: string | null;
}

export interface Season {
  id: string;
  label: string;
  name: string;
  starts_at: string;
  ends_at: string;
  status: SeasonStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventType {
  id: string;
  code: string;
  name: string;
  primary_stat: StatCode;
  secondary_stat: StatCode | null;
  secondary_share: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EventRow {
  id: string;
  season_id: string;
  event_type_id: string;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string;
  status: EventStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Title {
  id: string;
  code: string;
  name: string;
  kind: TitleKind;
  bonus_points: number;
  stat_mode: TitleStatMode;
  event_id: string | null;
  is_cosmetic: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventParticipant {
  id: string;
  event_id: string;
  profile_id: string;
  rsvp_status: RsvpStatus | null;
  attendance_status: AttendanceStatus;
  title_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileTitle {
  id: string;
  profile_id: string;
  title_id: string;
  season_id: string;
  event_id: string | null;
  awarded_at: string;
  awarded_by: string | null;
}

export interface Character {
  id: string;
  profile_id: string;
  season_id: string;
  status: CharacterStatus;
  positive_points: number;
  level: number;
  stat_totals: StatTotals;
  total_stat_points: number;
  stage: string;
  avatar_seed: string | null;
  points_final: number | null;
  rank_final: number | null;
  snapshot: CharacterSnapshot | null;
  retired_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CharacterSnapshot {
  season_id?: string;
  season_label?: string;
  season_name?: string;
  display_name?: string;
  level?: number;
  stage?: string;
  stat_totals?: StatTotals;
  total_stat_points?: number;
  points_final?: number;
  rank_final?: number;
  avatar_seed?: string | null;
  attended_events?: number;
  titles?: string[];
  retired_title?: string;
}

export interface PointAward {
  id: string;
  season_id: string;
  character_id: string;
  event_id: string | null;
  title_id: string | null;
  source: AwardSource;
  points: number;
  stat_delta: Partial<StatTotals>;
  stat_profile: StatProfile;
  conversion_rate: number;
  dedupe_key: string;
  awarded_by: string | null;
  created_at: string;
  revoked_at: string | null;
  revoked_by: string | null;
  revoked_reason: string | null;
}

export interface LevelThreshold {
  level: number;
  min_points: number;
}

export interface StageThreshold {
  stage: string;
  min_level: number;
  min_stat: number | null;
  stat_count: number;
  sort_order: number;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Json;
  created_at: string;
}

export interface AwardAttendanceResult {
  character: Character;
  participant: EventParticipant;
  base_award_id: string;
  title_award_id: string | null;
  auto_titles_added: number;
  level_up: boolean;
}

export interface CloseSeasonResult {
  season_id: string;
  already_closed: boolean;
  retired_characters: number;
}

type Insert<T> = Partial<T> & Record<string, unknown>;
type Update<T> = Partial<T> & Record<string, unknown>;

export type Database = {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Insert<Profile>; Update: Update<Profile>; Relationships: [] };
      community_settings: {
        Row: CommunitySettings;
        Insert: Insert<CommunitySettings>;
        Update: Update<CommunitySettings>;
        Relationships: [];
      };
      seasons: { Row: Season; Insert: Insert<Season>; Update: Update<Season>; Relationships: [] };
      event_types: {
        Row: EventType;
        Insert: Insert<EventType>;
        Update: Update<EventType>;
        Relationships: [];
      };
      events: { Row: EventRow; Insert: Insert<EventRow>; Update: Update<EventRow>; Relationships: [] };
      titles: { Row: Title; Insert: Insert<Title>; Update: Update<Title>; Relationships: [] };
      event_participants: {
        Row: EventParticipant;
        Insert: Insert<EventParticipant>;
        Update: Update<EventParticipant>;
        Relationships: [];
      };
      profile_titles: {
        Row: ProfileTitle;
        Insert: Insert<ProfileTitle>;
        Update: Update<ProfileTitle>;
        Relationships: [];
      };
      characters: {
        Row: Character;
        Insert: Insert<Character>;
        Update: Update<Character>;
        Relationships: [];
      };
      point_awards: {
        Row: PointAward;
        Insert: Insert<PointAward>;
        Update: Update<PointAward>;
        Relationships: [];
      };
      level_thresholds: {
        Row: LevelThreshold;
        Insert: Insert<LevelThreshold>;
        Update: Update<LevelThreshold>;
        Relationships: [];
      };
      stage_thresholds: {
        Row: StageThreshold;
        Insert: Insert<StageThreshold>;
        Update: Update<StageThreshold>;
        Relationships: [];
      };
      audit_logs: {
        Row: AuditLog;
        Insert: Insert<AuditLog>;
        Update: Update<AuditLog>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      ensure_profile: { Args: Record<string, never>; Returns: Profile };
      ensure_character: { Args: { p_season_id?: string | null }; Returns: Character };
      rsvp_event: {
        Args: { p_event_id: string; p_rsvp: RsvpStatus };
        Returns: EventParticipant;
      };
      award_attendance: {
        Args: {
          p_event_id: string;
          p_profile_id: string;
          p_title_id?: string | null;
          p_idempotency_key?: string | null;
        };
        Returns: AwardAttendanceResult;
      };
      mark_attendance: {
        Args: { p_event_id: string; p_profile_id: string; p_status: AttendanceStatus };
        Returns: EventParticipant;
      };
      revoke_award: { Args: { p_award_id: string; p_reason: string }; Returns: Character };
      close_season: { Args: { p_season_id: string }; Returns: CloseSeasonResult };
      set_adventure_mode: { Args: { p_enabled: boolean }; Returns: boolean };
      create_event_title: {
        Args: { p_event_id: string; p_name: string; p_bonus_points: number };
        Returns: Title;
      };
    };
    Enums: {
      app_role: AppRole;
      season_status: SeasonStatus;
      event_status: EventStatus;
      rsvp_status: RsvpStatus;
      attendance_status: AttendanceStatus;
      title_kind: TitleKind;
      title_stat_mode: TitleStatMode;
      character_status: CharacterStatus;
      award_source: AwardSource;
      stat_code: StatCode;
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
