import type {
  AttendanceStatus,
  Character,
  EventParticipant,
  EventRow,
  EventSeries,
  PointAward,
  PilotInsights,
  Profile,
  ProfileTitle,
  RsvpStatus,
  Season,
  StatCode,
  Title,
  TitleKind,
} from "@/types/db";

export interface LeaderboardEntry {
  character: Character;
  profile: Profile;
  rank: number;
  titles: Title[];
}

export interface EventWithRelations extends EventRow {
  participation: EventParticipant | null;
  series: EventSeries | null;
  series_group: EventSeries | null;
}

export interface EventOccurrence {
  event: EventRow;
  participation: EventParticipant | null;
}

export interface AttendeeRow {
  participant: EventParticipant;
  profile: Profile;
  character: Character | null;
}

export interface PendingTitleCelebration {
  profile_title_id: string;
  title_id: string;
  title_code: string;
  title_name: string;
  title_kind: TitleKind;
  bonus_points: number;
  event_id: string | null;
  event_title: string | null;
  awarded_at: string;
}

export interface EventDetail {
  event: EventRow;
  series: EventSeries | null;
  series_group: EventSeries | null;
  participation: EventParticipant | null;
  attendance_award: {
    points: number;
    revoked_at: string | null;
    revoked_reason: string | null;
  } | null;
  occurrences: EventOccurrence[];
  attendees: AttendeeRow[];
  titles: Title[];
  can_manage: boolean;
}

export interface ProfileTitlesBySeason {
  titles: Array<Title & { awarded_at: string; event_id: string | null }>;
}

export interface CharacterBundle {
  profile: Profile;
  character: Character | null;
  season: Season;
  titles: Array<Title & { awarded_at: string }>;
  thresholds: Array<{ level: number; min_points: number }>;
  attendedEvents: number;
}

export interface SeasonWithSettings {
  season: Season;
  settings: {
    name: string;
    slug: string;
    adventure_mode_default: boolean;
  };
}

export interface EventAwardRow {
  award: PointAward;
  profile: Profile | null;
  title: Title | null;
}

export interface PlayerHistory {
  awards: Array<{
    id: string;
    created_at: string;
    points: number;
    source: "attendance" | "title" | "auto";
    title_name: string | null;
    event_title: string | null;
    revoked_at: string | null;
  }>;
}

export type { AttendanceStatus, PilotInsights, ProfileTitle, RsvpStatus, StatCode };
