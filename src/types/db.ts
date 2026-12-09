export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type AppRole = "member" | "organizer" | "admin";
export type SeasonStatus = "active" | "completed";
export type EventStatus = "published" | "completed";
export type RsvpStatus = "going" | "not_going";
export type AttendanceStatus = "registered" | "attended" | "no_show";
export type TitleKind = "common" | "event" | "auto";
export type TitleStatMode = "role" | "event" | "none" | "all";
export type CharacterStatus = "active" | "retired";
export type AwardSource = "attendance" | "title" | "auto";
export type StatCode = "str" | "dex" | "int" | "cha";
export type NotificationKind =
  | "release"
  | "tier_up"
  | "title"
  | "level_up"
  | "event_reminder"
  | "event_published"
  | "season_started"
  | "season_ended";

export type StatTotals = Record<StatCode, number>;

export interface StatProfile {
  primary?: StatCode;
  secondary?: StatCode | null;
  secondary_share?: number;
  mode?: "all";
}

export interface Profile {
  id: string;
  display_name: string;
  role: AppRole;
  adventure_mode: boolean;
  joined_as_guest: boolean;
  created_at: string;
  updated_at: string;
}

export interface CommunitySettings {
  id: boolean;
  name: string;
  slug: string;
  adventure_mode_default: boolean;
  current_season_id: string | null;
  time_zone: string;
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

export interface EventRow {
  id: string;
  season_id: string;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string;
  status: EventStatus;
  primary_stat: StatCode | null;
  secondary_stat: StatCode | null;
  series_id: string | null;
  series_starts_at: string | null;
  series_group_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventSeries {
  id: string;
  season_id: string;
  series_group_id: string;
  title: string;
  description: string | null;
  location: string | null;
  first_starts_at: string;
  duration_minutes: number;
  time_zone: string;
  rrule: string;
  primary_stat: StatCode | null;
  secondary_stat: StatCode | null;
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
  stat_code: StatCode | null;
  event_id: string | null;
  is_cosmetic: boolean;
  archived_at: string | null;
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
  celebrated_at: string | null;
}

export interface ProgressionCelebration {
  id: string;
  profile_id: string;
  character_id: string;
  season_id: string;
  from_stage: string;
  to_stage: string;
  from_stat_totals: StatTotals;
  to_stat_totals: StatTotals;
  avatar_seed: string | null;
  source: string;
  created_at: string;
  celebrated_at: string | null;
}

export interface AppNotification {
  id: string;
  profile_id: string;
  kind: NotificationKind;
  season_id: string | null;
  dedupe_key: string;
  payload: Json;
  read_at: string | null;
  created_at: string;
  expires_at: string | null;
  pushed_at?: string | null;
  push_attempts?: number;
  push_last_error?: string | null;
}

export interface NotificationFeedRow extends AppNotification {
  unread_count: number;
  total_count: number;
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
  min_total_stat: number | null;
  min_events: number;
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

export interface AppFeedback {
  id: string;
  profile_id: string;
  message: string;
  page_path: string | null;
  contact_email: string | null;
  image_paths: string[];
  resolved_at: string | null;
  resolved_by: string | null;
  resolution_note: string | null;
  created_at: string;
}

export type FeedbackView = "open" | "archive";

export interface AdminAppFeedbackParams {
  limit?: number;
  offset?: number;
}

export interface AdminAppFeedbackRow {
  id: string;
  profile_id: string;
  message: string;
  page_path: string | null;
  contact_email: string | null;
  image_paths: string[];
  created_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
  resolver_name: string | null;
  resolution_note: string | null;
  submitter_name: string;
  submitter_email: string | null;
  total_count: number;
}

export interface AdminAppFeedbackResult {
  rows: AdminAppFeedbackRow[];
  total: number;
}

export type AdminUserDirectorySort = "name" | "joined" | "points" | "last_seen";
export type AdminUserIdentityFilter = "all" | "guest" | "permanent";

export interface AdminUserDirectoryParams {
  search?: string;
  role?: AppRole | null;
  identity?: AdminUserIdentityFilter;
  sort?: AdminUserDirectorySort;
  limit?: number;
  offset?: number;
}

export interface AdminUserDirectoryRow {
  id: string;
  display_name: string;
  role: AppRole;
  adventure_mode: boolean;
  joined_as_guest: boolean;
  profile_created_at: string;
  account_created_at: string | null;
  email: string | null;
  email_confirmed_at: string | null;
  is_anonymous: boolean;
  providers: string[];
  last_sign_in_at: string | null;
  current_season_id: string | null;
  current_season_label: string | null;
  positive_points: number | null;
  level: number | null;
  stage: string | null;
  season_rank: number | null;
  total_count: number;
}

export interface AdminUserDirectoryResult {
  rows: AdminUserDirectoryRow[];
  total: number;
}

export interface AdminUserIdentity {
  email: string | null;
  email_confirmed_at: string | null;
  is_anonymous: boolean;
  providers: string[];
  last_sign_in_at: string | null;
  account_created_at: string | null;
}

export interface AdminUserCurrentSeason {
  season: Season | null;
  character: Character | null;
  rank: number | null;
  attended_events: number;
}

export interface AdminUserSeasonHistoryRow {
  season_id: string;
  season_label: string;
  season_name: string;
  season_status: SeasonStatus;
  starts_at: string;
  ends_at: string;
  character_id: string;
  status: CharacterStatus;
  positive_points: number;
  points_final: number | null;
  level: number;
  stage: string;
  rank_final: number | null;
  total_stat_points: number;
  stat_totals: StatTotals;
  retired_at: string | null;
  snapshot: CharacterSnapshot | null;
}

export interface AdminUserTitleRow {
  profile_title_id: string;
  title_id: string;
  code: string;
  name: string;
  kind: TitleKind;
  bonus_points: number;
  stat_mode: TitleStatMode;
  stat_code: StatCode | null;
  event_id: string | null;
  event_title: string | null;
  season_id: string;
  season_label: string;
  awarded_at: string;
  awarded_by: string | null;
  awarded_by_name: string | null;
}

export interface AdminUserEventRow {
  event_id: string;
  event_title: string;
  season_id: string;
  season_label: string;
  starts_at: string;
  ends_at: string;
  status: EventStatus;
  rsvp_status: RsvpStatus | null;
  attendance_status: AttendanceStatus;
  joined_at: string;
}

export interface AdminUserAwardRow {
  award_id: string;
  source: AwardSource;
  points: number;
  created_at: string;
  revoked_at: string | null;
  revoked_reason: string | null;
  event_id: string | null;
  event_title: string | null;
  title_id: string | null;
  title_name: string | null;
  character_id: string;
  season_id: string;
  awarded_by: string | null;
  awarded_by_name: string | null;
}

export interface AdminUserFeedbackRow {
  id: string;
  message: string;
  page_path: string | null;
  contact_email: string | null;
  image_paths: string[];
  created_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
  resolver_name: string | null;
  resolution_note: string | null;
}

export interface AdminUserAuditRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Json;
  created_at: string;
  actor_id: string | null;
  actor_name: string | null;
}

export interface AdminUserDetail {
  profile: Profile;
  identity: AdminUserIdentity;
  current_season: AdminUserCurrentSeason;
  season_history: AdminUserSeasonHistoryRow[];
  titles: AdminUserTitleRow[];
  event_history: AdminUserEventRow[];
  awards: AdminUserAwardRow[];
  feedback: AdminUserFeedbackRow[];
  recent_audit: AdminUserAuditRow[];
}

export interface AwardAttendanceResult {
  character: Character;
  participant: EventParticipant;
  base_award_id: string;
  title_award_id: string | null;
  auto_titles_added: number;
  level_up: boolean;
  progression_celebration: ProgressionCelebration | null;
}

export interface JoinEventResult {
  already_joined: boolean;
  revoked: boolean;
  revoked_reason: string | null;
  points: number;
  level_up: boolean;
  award_id: string;
  participant: EventParticipant;
  character: Character;
  progression_celebration: ProgressionCelebration | null;
}

export interface UndoJoinResult {
  undone: boolean;
  character: Character | null;
  participant: EventParticipant;
  removed_points: number;
  removed_title_awards: number;
}

export interface AdminDeleteEventResult {
  deleted_events: number;
  deleted_awards: number;
  deleted_titles: number;
  deleted_profile_titles: number;
  deleted_participants: number;
  deleted_series: number;
  recomputed_characters: number;
  series_group_id: string | null;
}

export interface EventTitleAssignment {
  character: Character;
  participant: EventParticipant | null;
  titles: Array<{
    id: string;
    name: string;
    points: number;
    stat_code: StatCode | null;
    stat_mode: TitleStatMode;
    award_id: string;
  }>;
  level_up: boolean;
  progression_celebration: ProgressionCelebration | null;
}

export interface ProgressionStageRequirement {
  stage: string;
  min_level: number;
  min_total_stat: number | null;
  min_events: number;
  met: boolean;
}

export interface CharacterProgression {
  character: Character;
  points: {
    base: number;
    titles: number;
    total: number;
  };
  stats: {
    growth: Partial<StatTotals>;
    baseline: StatTotals;
    displayed: StatTotals;
  };
  attended_events: number;
  level: number;
  next_level_threshold: number | null;
  stage: string;
  stage_requirements: ProgressionStageRequirement[];
  unmet_stages: string[];
  constants: {
    base_points: number;
    title_points_min: number;
    title_points_max: number;
    titles_per_event_max: number;
    title_points_per_event_max: number;
    conversion_rate: number;
    baseline_stat: number;
  };
}

export interface PublicEventPreview {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string;
  status: EventStatus;
  primary_stat: StatCode | null;
  secondary_stat: StatCode | null;
  season_status: SeasonStatus;
  community: {
    name: string;
    slug: string;
  };
  going_count: number;
  joined_count: number;
  rsvp_open: boolean;
  joinable: boolean;
  viewer: {
    rsvp_status: RsvpStatus | null;
    attendance_status: AttendanceStatus | null;
    attendance_award: {
      points: number;
      revoked_at: string | null;
      revoked_reason: string | null;
    } | null;
  } | null;
}

export interface CloseSeasonResult {
  season_id: string;
  already_closed: boolean;
  retired_characters: number;
}

export interface AnalyticsEventRow {
  id: number;
  occurred_at: string;
  profile_id: string | null;
  session_id: string | null;
  event_name: string;
  season_id: string | null;
  event_id: string | null;
  app_version: string | null;
  source: "client" | "server";
  properties: Json;
}

export interface PilotInsights {
  generated_at: string;
  season: {
    id: string;
    label: string;
    name: string;
    status: string;
    starts_at: string;
    ends_at: string;
  } | null;
  totals: {
    profiles: number;
    participants: number;
    participation_rate: number;
    joins: number;
    events: number;
    completed_events: number;
    points: number;
  };
  weekly: Array<{
    week_start: string;
    active_members: number;
    joined_members: number;
    app_opens: number;
  }>;
  latest_weekly_active: {
    week_start: string;
    active_members: number;
    joined_members: number;
    app_opens: number;
    partial: boolean;
  } | null;
  retention: {
    d7: { eligible: number; returned: number; rate: number };
    d14: { eligible: number; returned: number; rate: number };
    cohorts: Array<{
      cohort_week: string;
      cohort_size: number;
      week_1: number;
      week_2: number;
      week_4: number;
    }>;
  };
  modes: {
    standard: number;
    adventure: number;
    toggled_to_adventure: number;
    toggled_to_standard: number;
  };
  event_funnel: {
    viewed: number;
    rsvp: number;
    joined: number;
    completed_events: number;
  };
  event_rows: Array<{
    event_id: string;
    title: string;
    starts_at: string;
    status: string;
    viewed: number;
    rsvp: number;
    joined: number;
  }>;
  shares: Array<{ channel: string; count: number }>;
  notifications: {
    delivered: number;
    read: number;
    clicked: number;
    by_kind: Array<{
      kind: string;
      delivered: number;
      read: number;
      clicked: number;
    }>;
  };
  progression: {
    titles_awarded: number;
    titles_read: number;
    level_ups: number;
    stage_ups: number;
    celebrations_acknowledged: number;
  };
  features: {
    leaderboard_views: number;
    whats_new_views: number;
    whats_new_viewers: number;
    retired_card_views: number;
  };
}

type Insert<T> = Partial<T> & Record<string, unknown>;
type Update<T> = Partial<T> & Record<string, unknown>;
type Table<T> = {
  Row: T & Record<string, unknown>;
  Insert: Insert<T>;
  Update: Update<T>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile>;
      community_settings: Table<CommunitySettings>;
      seasons: Table<Season>;
      event_series: Table<EventSeries>;
      events: Table<EventRow>;
      titles: Table<Title>;
      event_participants: Table<EventParticipant>;
      profile_titles: Table<ProfileTitle>;
      progression_celebrations: Table<ProgressionCelebration>;
      notifications: Table<AppNotification>;
      characters: Table<Character>;
      point_awards: Table<PointAward>;
      level_thresholds: Table<LevelThreshold>;
      stage_thresholds: Table<StageThreshold>;
      audit_logs: Table<AuditLog>;
      app_feedback: Table<AppFeedback>;
      analytics_events: Table<AnalyticsEventRow>;
    };
    Views: { [_ in never]: never };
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
      undo_event_join: {
        Args: { p_event_id: string; p_profile_id: string };
        Returns: UndoJoinResult;
      };
      close_season: { Args: { p_season_id: string }; Returns: CloseSeasonResult };
      set_adventure_mode: { Args: { p_enabled: boolean }; Returns: boolean };
      character_attended_events: {
        Args: { p_character_id: string; p_season_id: string };
        Returns: number;
      };
      create_event_title: {
        Args: {
          p_event_id: string;
          p_name: string;
          p_bonus_points: number;
          p_stat_code: StatCode;
        };
        Returns: Title;
      };
      join_event: { Args: { p_event_id: string }; Returns: JoinEventResult };
      public_event_preview: {
        Args: { p_event_id: string };
        Returns: PublicEventPreview | null;
      };
      assign_event_title: {
        Args: { p_event_id: string; p_profile_id: string; p_title_id: string };
        Returns: EventTitleAssignment;
      };
      acknowledge_profile_titles: {
        Args: { p_profile_title_ids: string[] };
        Returns: number;
      };
      acknowledge_progression_celebrations: {
        Args: { p_ids: string[] };
        Returns: number;
      };
      sync_notifications: {
        Args: { p_release_version?: string | null };
        Returns: number;
      };
      acknowledge_release_notification: {
        Args: { p_release_version: string };
        Returns: number;
      };
      notifications_feed: {
        Args: {
          p_limit?: number;
          p_offset?: number;
          p_unread_only?: boolean;
        };
        Returns: NotificationFeedRow[];
      };
      mark_notifications_read: {
        Args: { p_ids: string[] };
        Returns: number;
      };
      mark_all_notifications_read: {
        Args: Record<string, never>;
        Returns: number;
      };
      character_progression: {
        Args: { p_character_id: string };
        Returns: CharacterProgression;
      };
      submit_app_feedback: {
        Args: {
          p_message: string;
          p_page_path?: string | null;
          p_contact_email?: string | null;
          p_image_paths?: string[];
        };
        Returns: AppFeedback;
      };
      admin_app_feedback: {
        Args: { p_view?: FeedbackView; p_limit?: number; p_offset?: number };
        Returns: AdminAppFeedbackRow[];
      };
      admin_resolve_feedback: {
        Args: { p_feedback_id: string; p_note?: string | null };
        Returns: AppFeedback;
      };
      admin_reopen_feedback: {
        Args: { p_feedback_id: string };
        Returns: AppFeedback;
      };
      admin_update_member_profile: {
        Args: { p_profile_id: string; p_display_name: string };
        Returns: Profile;
      };
      admin_finalize_member_email: {
        Args: {
          p_profile_id: string;
          p_actor_id: string;
          p_old_email: string | null;
          p_new_email: string;
        };
        Returns: Profile;
      };
      admin_user_directory: {
        Args: {
          p_search?: string | null;
          p_role?: AppRole | null;
          p_identity?: string;
          p_sort?: string;
          p_limit?: number;
          p_offset?: number;
        };
        Returns: AdminUserDirectoryRow[];
      };
      admin_user_detail: {
        Args: { p_profile_id: string };
        Returns: AdminUserDetail | null;
      };
      create_event_series: {
        Args: {
          p_season_id: string;
          p_primary_stat: StatCode | null;
          p_secondary_stat: StatCode | null;
          p_title: string;
          p_description: string | null;
          p_location: string | null;
          p_time_zone: string;
          p_rrule: string;
          p_duration_minutes: number;
          p_occurrence_starts: string[];
        };
        Returns: EventSeries;
      };
      revise_event_series: {
        Args: {
          p_series_id: string;
          p_mode: "following" | "all";
          p_cutoff: string;
          p_primary_stat: StatCode | null;
          p_secondary_stat: StatCode | null;
          p_title: string;
          p_description: string | null;
          p_location: string | null;
          p_time_zone: string;
          p_rrule: string;
          p_duration_minutes: number;
          p_occurrence_starts: string[];
        };
        Returns: EventSeries;
      };
      delete_event_occurrences: {
        Args: { p_event_id: string; p_scope: "this" | "following" | "all" };
        Returns: number;
      };
      delete_event_permanently: {
        Args: { p_event_id: string };
        Returns: AdminDeleteEventResult;
      };
      track_event: {
        Args: {
          p_event_name: string;
          p_session_id?: string | null;
          p_event_id?: string | null;
          p_season_id?: string | null;
          p_app_version?: string | null;
          p_properties?: Json;
        };
        Returns: number;
      };
      admin_pilot_insights: {
        Args: { p_season_id?: string | null };
        Returns: PilotInsights;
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
      notification_kind: NotificationKind;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
