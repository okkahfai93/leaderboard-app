import useSWR, { mutate } from "swr";
import i18n from "@/i18n";
import { localizedTitleName } from "@/i18n/catalog";
import { supabase } from "@/lib/supabase";
import { config, isSupabaseConfigured } from "@/lib/config";
import type {
  AdminAppFeedbackParams,
  AdminAppFeedbackResult,
  AdminAppFeedbackRow,
  AdminDeleteEventResult,
  AdminUserDetail,
  AdminUserDirectoryParams,
  AdminUserDirectoryResult,
  AdminUserDirectoryRow,
  AppFeedback,
  AwardAttendanceResult,
  Character,
  CharacterProgression,
  CommunitySettings,
  EventParticipant,
  EventRow,
  EventSeries,
  EventTitleAssignment,
  FeedbackView,
  JoinEventResult,
  LevelThreshold,
  NotificationFeedRow,
  Profile,
  ProfileTitle,
  ProgressionCelebration,
  PublicEventPreview,
  RsvpStatus,
  Season,
  StatCode,
  Title,
  UndoJoinResult,
} from "@/types/db";
import type {
  AttendeeRow,
  EventAwardRow,
  EventDetail,
  EventOccurrence,
  EventWithRelations,
  LeaderboardEntry,
  PendingTitleCelebration,
  PilotInsights,
} from "@/types/domain";

export type EventAccess = "member" | "organizer" | "admin";

function unwrap<T>(data: T | null, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  if (data === null || data === undefined) throw new Error(i18n.t("common.noData"));
  return data;
}

export const swrKeys = {
  settings: "community-settings",
  currentSeason: "current-season",
  seasons: "seasons",
  leaderboard: (seasonId: string) => `leaderboard:${seasonId}`,
  events: (seasonId: string) => `events:${seasonId}`,
  event: (eventId: string, access: EventAccess = "member") => `event:${eventId}:${access}`,
  publicEvent: (eventId: string) => `public-event:${eventId}`,
  progression: (characterId: string) => `progression:${characterId}`,
  character: (profileId: string, seasonId: string) => `character:${profileId}:${seasonId}`,
  history: (characterId: string) => `history:${characterId}`,
  eventAwards: (eventId: string) => `event-awards:${eventId}`,
  adminFeedback: (view: FeedbackView, limit = 25, offset = 0) =>
    `admin-app-feedback:${view}:${limit}:${offset}`,
  adminUsers: (params: AdminUserDirectoryParams) => `admin-users:${JSON.stringify(params)}`,
  adminUser: (profileId: string) => `admin-user:${profileId}`,
  pilotInsights: (seasonId: string) => `pilot-insights:${seasonId}`,
  notifications: (unreadOnly = false, limit = 50, offset = 0) =>
    `notifications:${unreadOnly ? "unread" : "all"}:${limit}:${offset}`,
};

export async function fetchSettings(): Promise<CommunitySettings> {
  const { data, error } = await supabase
    .from("community_settings")
    .select("id,name,slug,adventure_mode_default,current_season_id,time_zone")
    .limit(1)
    .maybeSingle();
  return unwrap(data as CommunitySettings | null, error);
}

export async function fetchSeasons(): Promise<Season[]> {
  const { data, error } = await supabase
    .from("seasons")
    .select("*")
    .order("starts_at", { ascending: false });
  return unwrap(data, error);
}

export async function fetchCurrentSeason(): Promise<Season | null> {
  const settings = await fetchSettings().catch(() => null);
  if (settings?.current_season_id) {
    const { data, error } = await supabase
      .from("seasons")
      .select("*")
      .eq("id", settings.current_season_id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return data;
  }
  const { data, error } = await supabase
    .from("seasons")
    .select("*")
    .eq("status", "active")
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchPilotInsights(seasonId: string): Promise<PilotInsights> {
  const { data, error } = await supabase.rpc("admin_pilot_insights", {
    p_season_id: seasonId,
  });
  return unwrap(data, error);
}

export async function fetchLeaderboard(seasonId: string): Promise<LeaderboardEntry[]> {
  const { data: characters, error } = await supabase
    .from("characters")
    .select("*")
    .eq("season_id", seasonId)
    .order("positive_points", { ascending: false })
    .order("created_at", { ascending: true });

  const rows = unwrap(characters, error);
  if (rows.length === 0) return [];

  const profileIds = rows.map((row) => row.profile_id);
  const [{ data: profiles, error: profileError }, { data: assignments, error: titleError }] =
    await Promise.all([
      supabase.from("profiles").select("*").in("id", profileIds),
      supabase
        .from("profile_titles")
        .select("*")
        .eq("season_id", seasonId)
        .in("profile_id", profileIds),
    ]);

  if (profileError) throw new Error(profileError.message);
  if (titleError) throw new Error(titleError.message);

  const titleIds = [...new Set((assignments ?? []).map((row) => row.title_id))];
  const { data: titles, error: catalogError } =
    titleIds.length > 0
      ? await supabase.from("titles").select("*").in("id", titleIds)
      : { data: [] as Title[], error: null };
  if (catalogError) throw new Error(catalogError.message);

  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const titleMap = new Map((titles ?? []).map((title) => [title.id, title]));
  const titlesByProfile = new Map<string, Title[]>();
  for (const assignment of assignments ?? []) {
    const title = titleMap.get(assignment.title_id);
    if (!title) continue;
    const list = titlesByProfile.get(assignment.profile_id) ?? [];
    list.push(title);
    titlesByProfile.set(assignment.profile_id, list);
  }

  const sorted = rows
    .filter((row) => profileMap.has(row.profile_id))
    .sort((a, b) => {
      if (b.positive_points !== a.positive_points) return b.positive_points - a.positive_points;
      const created = a.created_at.localeCompare(b.created_at);
      if (created !== 0) return created;
      return a.id.localeCompare(b.id);
    });

  return sorted.map((character, index) => ({
    character,
    profile: profileMap.get(character.profile_id)!,
    rank: index + 1,
    titles: titlesByProfile.get(character.profile_id) ?? [],
  }));
}

export async function fetchEvents(seasonId: string): Promise<EventWithRelations[]> {
  const { data: events, error } = await supabase
    .from("events")
    .select("*")
    .eq("season_id", seasonId)
    .order("starts_at", { ascending: true });
  const eventRows = unwrap(events, error);
  if (eventRows.length === 0) return [];

  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  let participations: EventParticipant[] = [];
  if (userId) {
    const { data, error: participationError } = await supabase
      .from("event_participants")
      .select("*")
      .eq("profile_id", userId)
      .in(
        "event_id",
        eventRows.map((event) => event.id),
      );
    if (participationError) throw new Error(participationError.message);
    participations = data ?? [];
  }

  const participationMap = new Map(participations.map((row) => [row.event_id, row]));

  const { data: seriesRows, error: seriesError } = await supabase
    .from("event_series")
    .select("*")
    .eq("season_id", seasonId);
  if (seriesError) throw new Error(seriesError.message);

  const seriesById = new Map((seriesRows ?? []).map((series) => [series.id, series]));
  const seriesByGroup = new Map<string, EventSeries>();
  for (const series of seriesRows ?? []) {
    const current = seriesByGroup.get(series.series_group_id);
    if (
      !current ||
      new Date(series.first_starts_at).getTime() > new Date(current.first_starts_at).getTime() ||
      (series.first_starts_at === current.first_starts_at &&
        new Date(series.created_at).getTime() > new Date(current.created_at).getTime())
    ) {
      seriesByGroup.set(series.series_group_id, series);
    }
  }

  return eventRows.map((event) => ({
    ...event,
    participation: participationMap.get(event.id) ?? null,
    series: event.series_id ? (seriesById.get(event.series_id) ?? null) : null,
    series_group: event.series_group_id
      ? (seriesByGroup.get(event.series_group_id) ?? null)
      : null,
  }));
}

export async function fetchEventDetail(
  eventId: string,
  access: EventAccess,
): Promise<EventDetail | null> {
  const { data: event, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", eventId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!event) return null;
  const eventRow = event;

  const [{ data: auth }, { data: series }, { data: seriesGroup }] = await Promise.all([
    supabase.auth.getUser(),
    eventRow.series_id
      ? supabase.from("event_series").select("*").eq("id", eventRow.series_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    eventRow.series_group_id
      ? supabase
          .from("event_series")
          .select("*")
          .eq("series_group_id", eventRow.series_group_id)
          .order("first_starts_at", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  const userId = auth.user?.id;

  const canManage =
    access === "admin" || (access === "organizer" && Boolean(userId) && eventRow.created_by === userId);

  let occurrenceRows: EventRow[] = [eventRow];
  if (eventRow.series_group_id) {
    const { data: rows, error: occurrenceError } = await supabase
      .from("events")
      .select("*")
      .eq("series_group_id", eventRow.series_group_id)
      .order("starts_at");
    if (occurrenceError) throw new Error(occurrenceError.message);
    occurrenceRows = rows?.length ? rows : [eventRow];
    if (!occurrenceRows.some((row) => row.id === eventRow.id)) {
      occurrenceRows = [...occurrenceRows, eventRow].sort(
        (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
      );
    }
  }

  let participations: EventParticipant[] = [];
  if (userId) {
    const { data } = await supabase
      .from("event_participants")
      .select("*")
      .eq("profile_id", userId)
      .in(
        "event_id",
        occurrenceRows.map((row) => row.id),
      );
    participations = data ?? [];
  }
  const participationMap = new Map(participations.map((row) => [row.event_id, row]));
  const participation = participationMap.get(eventId) ?? null;
  const occurrences: EventOccurrence[] = occurrenceRows.map((row) => ({
    event: row,
    participation: participationMap.get(row.id) ?? null,
  }));

  let attendanceAward: EventDetail["attendance_award"] = null;
  if (userId) {
    const { data: character } = await supabase
      .from("characters")
      .select("id")
      .eq("profile_id", userId)
      .eq("season_id", eventRow.season_id)
      .maybeSingle();
    if (character) {
      const { data: award } = await supabase
        .from("point_awards")
        .select("points,revoked_at,revoked_reason")
        .eq("event_id", eventId)
        .eq("character_id", character.id)
        .eq("source", "attendance")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      attendanceAward = award ?? null;
    }
  }

  const { data: titles, error: titleError } = await supabase
    .from("titles")
    .select("*")
    .or(`kind.eq.common,event_id.eq.${eventId}`)
    .neq("kind", "auto")
    .is("archived_at", null)
    .order("kind")
    .order("bonus_points", { ascending: false });
  if (titleError) throw new Error(titleError.message);

  let attendees: AttendeeRow[] = [];
  if (canManage) {
    const { data: participants, error: participantError } = await supabase
      .from("event_participants")
      .select("*")
      .eq("event_id", eventId)
      .order("created_at");
    if (participantError) throw new Error(participantError.message);

    const profileIds = [...new Set((participants ?? []).map((row) => row.profile_id))];
    const [{ data: profiles, error: profileError }, { data: characters, error: charError }] =
      await Promise.all([
        profileIds.length
          ? supabase.from("profiles").select("*").in("id", profileIds)
          : Promise.resolve({ data: [] as Profile[], error: null }),
        profileIds.length
          ? supabase.from("characters").select("*").eq("season_id", eventRow.season_id).in("profile_id", profileIds)
          : Promise.resolve({ data: [] as Character[], error: null }),
      ]);
    if (profileError) throw new Error(profileError.message);
    if (charError) throw new Error(charError.message);

    const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    const characterMap = new Map((characters ?? []).map((character) => [character.profile_id, character]));
    attendees = (participants ?? [])
      .filter((participant) => profileMap.has(participant.profile_id))
      .map((participant) => ({
        participant,
        profile: profileMap.get(participant.profile_id)!,
        character: characterMap.get(participant.profile_id) ?? null,
      }));
  }

  return {
    event: eventRow,
    series: series ?? null,
    series_group: seriesGroup ?? null,
    participation: participation ?? null,
    attendance_award: attendanceAward,
    occurrences,
    attendees,
    titles: titles ?? [],
    can_manage: canManage,
  };
}

export async function fetchCharacterBundle(
  profileId: string,
  seasonId: string,
): Promise<{
  profile: Profile;
  character: Character | null;
  season: Season;
  titles: Array<Title & { awarded_at: string }>;
  thresholds: LevelThreshold[];
  attendedEvents: number;
} | null> {
  const [{ data: profile, error: profileError }, { data: season, error: seasonError }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", profileId).maybeSingle(),
      supabase.from("seasons").select("*").eq("id", seasonId).maybeSingle(),
    ]);
  if (profileError) throw new Error(profileError.message);
  if (seasonError) throw new Error(seasonError.message);
  if (!profile || !season) return null;

  const [{ data: character }, { data: assignments, error: titleError }, { data: thresholds }] =
    await Promise.all([
      supabase
        .from("characters")
        .select("*")
        .eq("profile_id", profileId)
        .eq("season_id", seasonId)
        .maybeSingle(),
      supabase
        .from("profile_titles")
        .select("*")
        .eq("profile_id", profileId)
        .eq("season_id", seasonId)
        .order("awarded_at"),
      supabase.from("level_thresholds").select("*").order("level"),
    ]);
  if (titleError) throw new Error(titleError.message);

  const titleIds = [...new Set((assignments ?? []).map((row: ProfileTitle) => row.title_id))];
  const { data: titles } =
    titleIds.length > 0
      ? await supabase.from("titles").select("*").in("id", titleIds)
      : { data: [] as Title[] };
  const titleMap = new Map((titles ?? []).map((title) => [title.id, title]));

  let attendedEvents = 0;
  if (character) {
    const { data: attendedCount, error: attendanceError } = await supabase.rpc(
      "character_attended_events",
      {
        p_character_id: character.id,
        p_season_id: seasonId,
      },
    );
    if (attendanceError) throw new Error(attendanceError.message);
    attendedEvents = attendedCount ?? 0;
  }

  return {
    profile,
    character,
    season,
    titles: (assignments ?? [])
      .map((assignment: ProfileTitle) => {
        const title = titleMap.get(assignment.title_id);
        return title ? { ...title, awarded_at: assignment.awarded_at } : null;
      })
      .filter((title): title is Title & { awarded_at: string } => title !== null),
    thresholds: thresholds ?? [],
    attendedEvents,
  };
}

export async function fetchHistory(characterId: string) {
  const { data: awards, error } = await supabase
    .from("point_awards")
    .select("*")
    .eq("character_id", characterId)
    .order("created_at", { ascending: false });
  const rows = unwrap(awards, error);
  const eventIds = [...new Set(rows.map((row) => row.event_id).filter(Boolean) as string[])];
  const titleIds = [...new Set(rows.map((row) => row.title_id).filter(Boolean) as string[])];

  const [{ data: events }, { data: titles }] = await Promise.all([
    eventIds.length ? supabase.from("events").select("id,title").in("id", eventIds) : Promise.resolve({ data: [] }),
    titleIds.length ? supabase.from("titles").select("id,name").in("id", titleIds) : Promise.resolve({ data: [] }),
  ]);

  const eventMap = new Map((events ?? []).map((event) => [event.id, event.title]));
  const titleMap = new Map((titles ?? []).map((title: { id: string; name: string }) => [title.id, title.name]));

  return rows.map((award) => ({
    id: award.id,
    created_at: award.created_at,
    points: award.points,
    source: award.source,
    title_name: award.title_id ? (titleMap.get(award.title_id) ?? null) : null,
    event_title: award.event_id ? (eventMap.get(award.event_id) ?? null) : null,
    revoked_at: award.revoked_at,
  }));
}

export async function fetchEventAwards(eventId: string): Promise<EventAwardRow[]> {
  const { data: awards, error } = await supabase
    .from("point_awards")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });
  const rows = unwrap(awards, error);
  if (rows.length === 0) return [];

  const characterIds = [...new Set(rows.map((row) => row.character_id))];
  const titleIds = [...new Set(rows.map((row) => row.title_id).filter(Boolean) as string[])];
  const [{ data: characters }, { data: titles }] = await Promise.all([
    supabase.from("characters").select("id,profile_id").in("id", characterIds),
    titleIds.length
      ? supabase.from("titles").select("*").in("id", titleIds)
      : Promise.resolve({ data: [] as Title[] }),
  ]);
  const profileIds = [...new Set((characters ?? []).map((character) => character.profile_id))];
  const { data: profiles } = profileIds.length
    ? await supabase.from("profiles").select("*").in("id", profileIds)
    : { data: [] as Profile[] };

  const characterMap = new Map((characters ?? []).map((character) => [character.id, character]));
  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const titleMap = new Map((titles ?? []).map((title) => [title.id, title]));

  return rows.map((award) => {
    const character = characterMap.get(award.character_id);
    return {
      award,
      profile: character ? (profileMap.get(character.profile_id) ?? null) : null,
      title: award.title_id ? (titleMap.get(award.title_id) ?? null) : null,
    };
  });
}

export async function markAttendance(
  eventId: string,
  profileId: string,
  status: "registered" | "no_show",
) {
  const { data, error } = await supabase.rpc("mark_attendance", {
    p_event_id: eventId,
    p_profile_id: profileId,
    p_status: status,
  });
  return unwrap(data, error);
}

export async function fetchPendingTitleCelebrations(
  profileId: string,
): Promise<PendingTitleCelebration[]> {
  const { data: assignments, error } = await supabase
    .from("profile_titles")
    .select("id, title_id, event_id, awarded_at")
    .eq("profile_id", profileId)
    .is("celebrated_at", null)
    .order("awarded_at", { ascending: true });
  if (error) throw new Error(error.message);
  if (!assignments?.length) return [];

  const titleIds = [...new Set(assignments.map((row) => row.title_id))];
  const eventIds = [
    ...new Set(assignments.map((row) => row.event_id).filter((id): id is string => Boolean(id))),
  ];

  const [{ data: titles, error: titleError }, { data: events, error: eventError }] =
    await Promise.all([
      supabase.from("titles").select("id, code, name, kind, bonus_points").in("id", titleIds),
      eventIds.length
        ? supabase.from("events").select("id, title").in("id", eventIds)
        : Promise.resolve({ data: [] as Array<{ id: string; title: string }>, error: null }),
    ]);
  if (titleError) throw new Error(titleError.message);
  if (eventError) throw new Error(eventError.message);

  const titleMap = new Map((titles ?? []).map((title) => [title.id, title]));
  const eventMap = new Map((events ?? []).map((event) => [event.id, event.title]));

  return assignments
    .map((row) => {
      const title = titleMap.get(row.title_id);
      if (!title) return null;
      return {
        profile_title_id: row.id,
        title_id: title.id,
        title_code: title.code,
        title_name: localizedTitleName(title),
        title_kind: title.kind,
        bonus_points: title.bonus_points,
        event_id: row.event_id,
        event_title: row.event_id ? (eventMap.get(row.event_id) ?? null) : null,
        awarded_at: row.awarded_at,
      };
    })
    .filter((item): item is PendingTitleCelebration => item !== null);
}

export async function acknowledgeProfileTitles(profileTitleIds: string[]): Promise<number> {
  if (profileTitleIds.length === 0) return 0;
  const { data, error } = await supabase.rpc("acknowledge_profile_titles", {
    p_profile_title_ids: profileTitleIds,
  });
  if (error) throw new Error(error.message);
  return data ?? 0;
}

export async function fetchPendingProgressionCelebrations(
  profileId: string,
): Promise<ProgressionCelebration[]> {
  const { data, error } = await supabase
    .from("progression_celebrations")
    .select("*")
    .eq("profile_id", profileId)
    .is("celebrated_at", null)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function acknowledgeProgressionCelebrations(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const { data, error } = await supabase.rpc("acknowledge_progression_celebrations", {
    p_ids: ids,
  });
  if (error) throw new Error(error.message);
  return data ?? 0;
}

export interface NotificationFeedResult {
  rows: NotificationFeedRow[];
  unreadCount: number;
  total: number;
}

export async function fetchNotifications(params: {
  unreadOnly?: boolean;
  limit?: number;
  offset?: number;
} = {}): Promise<NotificationFeedResult> {
  if (!isSupabaseConfigured) return { rows: [], unreadCount: 0, total: 0 };
  const { data, error } = await supabase.rpc("notifications_feed", {
    p_limit: params.limit ?? 50,
    p_offset: params.offset ?? 0,
    p_unread_only: params.unreadOnly ?? false,
  });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as NotificationFeedRow[];
  return {
    rows,
    unreadCount: rows[0]?.unread_count ?? 0,
    total: rows[0]?.total_count ?? 0,
  };
}

export async function syncNotifications(releaseVersion: string | null): Promise<number> {
  if (!isSupabaseConfigured) return 0;
  const { data, error } = await supabase.rpc("sync_notifications", {
    p_release_version: releaseVersion,
  });
  if (error) throw new Error(error.message);
  return data ?? 0;
}

export async function acknowledgeReleaseNotification(version: string): Promise<number> {
  if (!isSupabaseConfigured) return 0;
  const { data: auth } = await supabase.auth.getSession();
  if (!auth.session) return 0;
  const { data, error } = await supabase.rpc("acknowledge_release_notification", {
    p_release_version: version,
  });
  if (error) throw new Error(error.message);
  return data ?? 0;
}

export async function markNotificationsRead(ids: string[]): Promise<number> {
  if (!isSupabaseConfigured || ids.length === 0) return 0;
  const { data, error } = await supabase.rpc("mark_notifications_read", {
    p_ids: ids,
  });
  if (error) throw new Error(error.message);
  return data ?? 0;
}

export async function markAllNotificationsRead(): Promise<number> {
  if (!isSupabaseConfigured) return 0;
  const { data, error } = await supabase.rpc("mark_all_notifications_read");
  if (error) throw new Error(error.message);
  return data ?? 0;
}

// Mutations -----------------------------------------------------------------

export async function ensureProfile(): Promise<Profile> {
  const { data, error } = await supabase.rpc("ensure_profile");
  return unwrap(data, error);
}

export async function ensureCharacter(seasonId?: string | null): Promise<Character> {
  const { data, error } = await supabase.rpc("ensure_character", {
    p_season_id: seasonId ?? null,
  });
  return unwrap(data, error);
}

export async function rsvpEvent(eventId: string, status: RsvpStatus) {
  const { data, error } = await supabase.rpc("rsvp_event", {
    p_event_id: eventId,
    p_rsvp: status,
  });
  return unwrap(data, error);
}

export async function awardAttendance(input: {
  eventId: string;
  profileId: string;
  titleId: string | null;
  idempotencyKey?: string;
}): Promise<AwardAttendanceResult> {
  const { data, error } = await supabase.rpc("award_attendance", {
    p_event_id: input.eventId,
    p_profile_id: input.profileId,
    p_title_id: input.titleId,
    p_idempotency_key: input.idempotencyKey ?? null,
  });
  return unwrap(data, error);
}

export async function revokeAward(awardId: string, reason: string): Promise<Character> {
  const { data, error } = await supabase.rpc("revoke_award", {
    p_award_id: awardId,
    p_reason: reason,
  });
  return unwrap(data, error);
}

export async function undoEventJoin(input: {
  eventId: string;
  profileId: string;
}): Promise<UndoJoinResult> {
  const { data, error } = await supabase.rpc("undo_event_join", {
    p_event_id: input.eventId,
    p_profile_id: input.profileId,
  });
  return unwrap(data, error);
}

export async function setAdventureMode(enabled: boolean): Promise<boolean> {
  const { data, error } = await supabase.rpc("set_adventure_mode", { p_enabled: enabled });
  return unwrap(data, error);
}

export async function createEventTitle(
  eventId: string,
  name: string,
  bonusPoints: number,
  statCode: StatCode,
): Promise<Title> {
  const { data, error } = await supabase.rpc("create_event_title", {
    p_event_id: eventId,
    p_name: name,
    p_bonus_points: bonusPoints,
    p_stat_code: statCode,
  });
  return unwrap(data, error);
}

export async function joinEvent(eventId: string): Promise<JoinEventResult> {
  const { data, error } = await supabase.rpc("join_event", { p_event_id: eventId });
  return unwrap(data, error);
}

export async function assignEventTitle(
  eventId: string,
  profileId: string,
  titleId: string,
): Promise<EventTitleAssignment> {
  const { data, error } = await supabase.rpc("assign_event_title", {
    p_event_id: eventId,
    p_profile_id: profileId,
    p_title_id: titleId,
  });
  return unwrap(data, error);
}

export async function fetchPublicEvent(eventId: string): Promise<PublicEventPreview | null> {
  const { data, error } = await supabase.rpc("public_event_preview", { p_event_id: eventId });
  if (error) throw new Error(error.message);
  return (data as PublicEventPreview | null) ?? null;
}

export async function fetchCharacterProgression(
  characterId: string,
): Promise<CharacterProgression> {
  const { data, error } = await supabase.rpc("character_progression", {
    p_character_id: characterId,
  });
  return unwrap(data, error);
}

export async function fetchAdminAppFeedback(
  view: FeedbackView = "open",
  params: AdminAppFeedbackParams = {},
): Promise<AdminAppFeedbackResult> {
  const { data, error } = await supabase.rpc("admin_app_feedback", {
    p_view: view,
    p_limit: params.limit ?? 25,
    p_offset: params.offset ?? 0,
  });
  const rows = unwrap(data, error) as AdminAppFeedbackRow[];
  return { rows, total: rows[0]?.total_count ?? 0 };
}

export async function resolveAppFeedback(
  feedbackId: string,
  note?: string | null,
): Promise<AppFeedback> {
  const { data, error } = await supabase.rpc("admin_resolve_feedback", {
    p_feedback_id: feedbackId,
    p_note: note?.trim() || null,
  });
  return unwrap(data, error);
}

export async function reopenAppFeedback(feedbackId: string): Promise<AppFeedback> {
  const { data, error } = await supabase.rpc("admin_reopen_feedback", {
    p_feedback_id: feedbackId,
  });
  return unwrap(data, error);
}

export async function updateMemberDisplayName(
  profileId: string,
  displayName: string,
): Promise<Profile> {
  const { data, error } = await supabase.rpc("admin_update_member_profile", {
    p_profile_id: profileId,
    p_display_name: displayName,
  });
  return unwrap(data, error);
}

export async function attachMemberEmail(profileId: string, email: string): Promise<Profile> {
  const { data, error } = await supabase.functions.invoke<{ profile?: Profile; error?: string }>(
    "admin-member-email",
    { body: { profileId, email: email.trim().toLowerCase() } },
  );

  if (error) {
    let message = error.message;
    const context = (error as { context?: Response }).context;
    if (context) {
      try {
        const payload = (await context.json()) as { error?: string };
        if (payload.error) message = payload.error;
      } catch {
        // Keep the SDK message when the function body is not JSON.
      }
    }
    throw new Error(message);
  }

  if (!data?.profile) {
    throw new Error(data?.error ?? i18n.t("common.noData"));
  }
  return data.profile;
}

export async function deleteMember(profileId: string): Promise<{ profileId: string }> {
  const { data, error } = await supabase.functions.invoke<{
    deleted?: boolean;
    profileId?: string;
    error?: string;
  }>("admin-delete-member", { body: { profileId } });

  if (error) {
    let message = error.message;
    const context = (error as { context?: Response }).context;
    if (context) {
      try {
        const payload = (await context.json()) as { error?: string };
        if (payload.error) message = payload.error;
      } catch {
        // Keep the SDK message when the function body is not JSON.
      }
    }
    throw new Error(message);
  }

  if (!data?.deleted) {
    throw new Error(data?.error ?? i18n.t("common.noData"));
  }
  return { profileId: data.profileId ?? profileId };
}

export async function fetchFeedbackImageUrls(
  paths: string[],
): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data, error } = await supabase.storage
    .from("feedback-images")
    .createSignedUrls(paths, 3600);
  if (error) throw new Error(error.message);

  return Object.fromEntries(
    (data ?? [])
      .filter((item) => item.signedUrl && !item.error)
      .map((item) => [item.path, item.signedUrl as string]),
  );
}

export async function fetchAdminUserDirectory(
  params: AdminUserDirectoryParams = {},
): Promise<AdminUserDirectoryResult> {
  const { data, error } = await supabase.rpc("admin_user_directory", {
    p_search: params.search?.trim() || null,
    p_role: params.role ?? null,
    p_identity: params.identity ?? "all",
    p_sort: params.sort ?? "name",
    p_limit: params.limit ?? 25,
    p_offset: params.offset ?? 0,
  });
  const rows = unwrap(data, error) as AdminUserDirectoryRow[];
  return { rows, total: rows[0]?.total_count ?? 0 };
}

export async function fetchAdminUserDetail(
  profileId: string,
): Promise<AdminUserDetail | null> {
  const { data, error } = await supabase.rpc("admin_user_detail", {
    p_profile_id: profileId,
  });
  if (error) throw new Error(error.message);
  return (data as AdminUserDetail | null) ?? null;
}

export async function submitAppFeedback(input: {
  message: string;
  pagePath?: string | null;
  contactEmail?: string | null;
  imagePaths?: string[];
}): Promise<AppFeedback> {
  const { data, error } = await supabase.rpc("submit_app_feedback", {
    p_message: input.message,
    p_page_path: input.pagePath ?? null,
    p_contact_email: input.contactEmail?.trim() || null,
    p_image_paths: input.imagePaths ?? [],
  });
  return unwrap(data, error);
}

export async function updateProfile(input: { displayName?: string }) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error(i18n.t("common.authenticationRequired"));
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: input.displayName?.slice(0, 60) })
    .eq("id", auth.user.id);
  if (error) throw new Error(error.message);
}

export async function updateSeason(
  seasonId: string,
  input: { name?: string; startsAt?: string; endsAt?: string },
) {
  const payload: Record<string, string> = {};
  if (input.name !== undefined) payload.name = input.name;
  if (input.startsAt !== undefined) payload.starts_at = input.startsAt;
  if (input.endsAt !== undefined) payload.ends_at = input.endsAt;
  const { data, error } = await supabase.from("seasons").update(payload).eq("id", seasonId).select().single();
  return unwrap(data, error);
}

export async function updateCommunitySettings(input: {
  name?: string;
  slug?: string;
  adventureModeDefault?: boolean;
  timeZone?: string;
}) {
  const payload: Record<string, string | boolean> = {};
  if (input.name !== undefined) payload.name = input.name;
  if (input.slug !== undefined) payload.slug = input.slug;
  if (input.adventureModeDefault !== undefined) payload.adventure_mode_default = input.adventureModeDefault;
  if (input.timeZone !== undefined) payload.time_zone = input.timeZone;
  const { error } = await supabase.from("community_settings").update(payload).eq("id", true);
  if (error) throw new Error(error.message);
}

export async function createEvent(input: {
  seasonId: string;
  primaryStat: StatCode | null;
  secondaryStat: StatCode | null;
  title: string;
  description?: string;
  location?: string;
  startsAt: string;
  endsAt: string;
}): Promise<EventRow> {
  const { data, error } = await supabase
    .from("events")
    .insert({
      season_id: input.seasonId,
      primary_stat: input.primaryStat,
      secondary_stat: input.secondaryStat,
      title: input.title,
      description: input.description?.trim() || null,
      location: input.location?.trim() || null,
      starts_at: input.startsAt,
      ends_at: input.endsAt,
      status: "published",
    })
    .select()
    .single();
  return unwrap(data, error);
}

export async function updateEvent(
  eventId: string,
  input: {
    title?: string;
    description?: string | null;
    location?: string | null;
    primaryStat?: StatCode | null;
    secondaryStat?: StatCode | null;
    startsAt?: string;
    endsAt?: string;
    status?: "published" | "completed";
    seriesId?: string | null;
    seriesStartsAt?: string | null;
  },
) {
  const payload: Record<string, string | null> = {};
  if (input.title !== undefined) payload.title = input.title;
  if (input.description !== undefined) payload.description = input.description;
  if (input.location !== undefined) payload.location = input.location;
  if (input.primaryStat !== undefined) payload.primary_stat = input.primaryStat;
  if (input.secondaryStat !== undefined) payload.secondary_stat = input.secondaryStat;
  if (input.startsAt !== undefined) payload.starts_at = input.startsAt;
  if (input.endsAt !== undefined) payload.ends_at = input.endsAt;
  if (input.status !== undefined) payload.status = input.status;
  if (input.seriesId !== undefined) payload.series_id = input.seriesId;
  if (input.seriesStartsAt !== undefined) payload.series_starts_at = input.seriesStartsAt;
  const { data, error } = await supabase.from("events").update(payload).eq("id", eventId).select().single();
  return unwrap(data, error);
}

export async function createEventSeries(input: {
  seasonId: string;
  primaryStat: StatCode | null;
  secondaryStat: StatCode | null;
  title: string;
  description?: string;
  location?: string;
  timeZone: string;
  rrule: string;
  durationMinutes: number;
  occurrenceStarts: string[];
}): Promise<EventSeries> {
  const { data, error } = await supabase.rpc("create_event_series", {
    p_season_id: input.seasonId,
    p_primary_stat: input.primaryStat,
    p_secondary_stat: input.secondaryStat,
    p_title: input.title,
    p_description: input.description?.trim() || null,
    p_location: input.location?.trim() || null,
    p_time_zone: input.timeZone,
    p_rrule: input.rrule,
    p_duration_minutes: input.durationMinutes,
    p_occurrence_starts: input.occurrenceStarts,
  });
  return unwrap(data, error);
}

export async function reviseEventSeries(
  seriesId: string,
  input: {
    mode: "following" | "all";
    cutoff: string;
    primaryStat: StatCode | null;
    secondaryStat: StatCode | null;
    title: string;
    description?: string;
    location?: string;
    timeZone: string;
    rrule: string;
    durationMinutes: number;
    occurrenceStarts: string[];
  },
): Promise<EventSeries> {
  const { data, error } = await supabase.rpc("revise_event_series", {
    p_series_id: seriesId,
    p_mode: input.mode,
    p_cutoff: input.cutoff,
    p_primary_stat: input.primaryStat,
    p_secondary_stat: input.secondaryStat,
    p_title: input.title,
    p_description: input.description?.trim() || null,
    p_location: input.location?.trim() || null,
    p_time_zone: input.timeZone,
    p_rrule: input.rrule,
    p_duration_minutes: input.durationMinutes,
    p_occurrence_starts: input.occurrenceStarts,
  });
  return unwrap(data, error);
}

export async function deleteEventOccurrences(
  eventId: string,
  scope: "this" | "following" | "all",
): Promise<number> {
  const { data, error } = await supabase.rpc("delete_event_occurrences", {
    p_event_id: eventId,
    p_scope: scope,
  });
  return unwrap(data, error);
}

export async function deleteEventPermanently(eventId: string): Promise<AdminDeleteEventResult> {
  const { data, error } = await supabase.rpc("delete_event_permanently", {
    p_event_id: eventId,
  });
  return unwrap(data, error);
}

export async function fetchOrganizerOverview(seasonId: string) {
  const [leaderboard, events] = await Promise.all([fetchLeaderboard(seasonId), fetchEvents(seasonId)]);
  return {
    leaderboard,
    events,
    totalMembers: leaderboard.length,
    totalPoints: leaderboard.reduce((sum, entry) => sum + entry.character.positive_points, 0),
  };
}

export function invalidateAll() {
  return mutate(() => true, undefined, { revalidate: true });
}

export function invalidateSeason(seasonId: string) {
  void mutate(swrKeys.leaderboard(seasonId));
  void mutate(swrKeys.events(seasonId));
}

export function invalidateAdminFeedback() {
  void mutate((key) => typeof key === "string" && key.startsWith("admin-app-feedback:"));
  void mutate((key) => typeof key === "string" && key.startsWith("admin-user:"));
}

export function invalidateAdminMember(profileId: string) {
  void mutate(swrKeys.adminUser(profileId));
  void mutate((key) => typeof key === "string" && key.startsWith("admin-users:"));
  void mutate((key) => typeof key === "string" && key.startsWith("admin-app-feedback:"));
}

export function invalidateNotifications() {
  void mutate((key) => typeof key === "string" && key.startsWith("notifications:"));
}

// SWR hooks -----------------------------------------------------------------

const staticSwrOptions = {
  keepPreviousData: true,
};

const liveSwrOptions = {
  refreshInterval: config.refreshIntervalMs,
  keepPreviousData: true,
};

const archiveSwrOptions = {
  keepPreviousData: true,
  revalidateOnFocus: false,
};

const detailSwrOptions = {
  refreshInterval: config.refreshIntervalMs,
  keepPreviousData: false,
};

const adminDetailSwrOptions = {
  keepPreviousData: false,
};

export function useSettings() {
  return useSWR(isSupabaseConfigured ? swrKeys.settings : null, fetchSettings, staticSwrOptions);
}

export function useCurrentSeason() {
  return useSWR(isSupabaseConfigured ? swrKeys.currentSeason : null, fetchCurrentSeason, staticSwrOptions);
}

export function useSeasons() {
  return useSWR(isSupabaseConfigured ? swrKeys.seasons : null, fetchSeasons, staticSwrOptions);
}

export function useLeaderboard(seasonId: string | null | undefined) {
  return useSWR(
    isSupabaseConfigured && seasonId ? swrKeys.leaderboard(seasonId) : null,
    () => fetchLeaderboard(seasonId!),
    liveSwrOptions,
  );
}

export function usePilotInsights(seasonId: string | null | undefined) {
  return useSWR(
    isSupabaseConfigured && seasonId ? swrKeys.pilotInsights(seasonId) : null,
    () => fetchPilotInsights(seasonId!),
    { keepPreviousData: true, refreshInterval: 60_000, revalidateOnFocus: true },
  );
}

export function useEvents(seasonId: string | null | undefined) {
  return useSWR(
    isSupabaseConfigured && seasonId ? swrKeys.events(seasonId) : null,
    () => fetchEvents(seasonId!),
    liveSwrOptions,
  );
}

export function useEventDetail(eventId: string | null | undefined, access: EventAccess) {
  return useSWR(
    isSupabaseConfigured && eventId ? swrKeys.event(eventId, access) : null,
    () => fetchEventDetail(eventId!, access),
    detailSwrOptions,
  );
}

export function usePublicEvent(eventId: string | null | undefined, enabled = true) {
  return useSWR(
    isSupabaseConfigured && eventId && enabled ? swrKeys.publicEvent(eventId) : null,
    () => fetchPublicEvent(eventId!),
    detailSwrOptions,
  );
}

export function useCharacterProgression(characterId: string | null | undefined) {
  return useSWR(
    isSupabaseConfigured && characterId ? swrKeys.progression(characterId) : null,
    () => fetchCharacterProgression(characterId!),
    detailSwrOptions,
  );
}

export function useCharacterBundle(profileId: string | null | undefined, seasonId: string | null | undefined) {
  return useSWR(
    isSupabaseConfigured && profileId && seasonId
      ? swrKeys.character(profileId, seasonId)
      : null,
    () => fetchCharacterBundle(profileId!, seasonId!),
    detailSwrOptions,
  );
}

export function useEventAwards(eventId: string | null | undefined) {
  return useSWR(
    isSupabaseConfigured && eventId ? swrKeys.eventAwards(eventId) : null,
    () => fetchEventAwards(eventId!),
    detailSwrOptions,
  );
}

export function useHistory(characterId: string | null | undefined) {
  return useSWR(
    isSupabaseConfigured && characterId ? swrKeys.history(characterId) : null,
    () => fetchHistory(characterId!),
    detailSwrOptions,
  );
}

export function useAdminAppFeedback(
  view: FeedbackView = "open",
  params: AdminAppFeedbackParams = {},
) {
  const limit = params.limit ?? 25;
  const offset = params.offset ?? 0;
  return useSWR(
    isSupabaseConfigured ? swrKeys.adminFeedback(view, limit, offset) : null,
    () => fetchAdminAppFeedback(view, { limit, offset }),
    view === "archive" ? archiveSwrOptions : liveSwrOptions,
  );
}

export function useFeedbackImageUrls(paths: string[]) {
  return useSWR(
    isSupabaseConfigured && paths.length > 0
      ? `feedback-images:${paths.join("|")}`
      : null,
    () => fetchFeedbackImageUrls(paths),
    { revalidateOnFocus: false, keepPreviousData: true, refreshInterval: 45 * 60 * 1000 },
  );
}

export function useAdminUserDirectory(params: AdminUserDirectoryParams) {
  return useSWR(
    isSupabaseConfigured ? swrKeys.adminUsers(params) : null,
    () => fetchAdminUserDirectory(params),
    staticSwrOptions,
  );
}

export function useAdminUserDetail(profileId: string | null | undefined) {
  return useSWR(
    isSupabaseConfigured && profileId ? swrKeys.adminUser(profileId) : null,
    () => fetchAdminUserDetail(profileId!),
    adminDetailSwrOptions,
  );
}

export function useNotifications(params: {
  unreadOnly?: boolean;
  limit?: number;
  offset?: number;
} = {}) {
  const unreadOnly = params.unreadOnly ?? false;
  const limit = params.limit ?? 50;
  const offset = params.offset ?? 0;
  return useSWR(
    isSupabaseConfigured ? swrKeys.notifications(unreadOnly, limit, offset) : null,
    () => fetchNotifications({ unreadOnly, limit, offset }),
    liveSwrOptions,
  );
}
