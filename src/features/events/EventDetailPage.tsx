import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  MapPin,
  Plus,
  Repeat,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { mutate } from "swr";
import { useAuth } from "@/features/auth/AuthProvider";
import { useOneSignal } from "@/features/notifications/OneSignalProvider";
import { EventShare } from "@/features/events/EventShare";
import { EventStatusPill } from "@/features/events/EventCard";
import { SeriesOccurrenceList } from "@/features/events/SeriesOccurrenceList";
import { splitAttendees } from "@/features/events/splitAttendees";
import { Avatar } from "@/features/profile/Avatar";
import { PageHeader } from "@/components/PageHeader";
import { StatChip } from "@/components/StatChip";
import { TitleLegend } from "@/components/TitleChip";
import { EmptyState, ErrorState, FullPageSpinner, Spinner } from "@/components/States";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  invalidateAll,
  joinEvent,
  rsvpEvent,
  swrKeys,
  useEventDetail,
  useSeasons,
} from "@/lib/api";
import { formatRange } from "@/lib/format";
import { describeRecurrence, hasRepeatPattern } from "@/lib/recurrence";
import { localizedTitleName, statShort } from "@/i18n/catalog";
import { STAT_KEYS, computeStatDelta, eventStatProfile } from "@/lib/scoring";
import { useAdventureMode } from "@/lib/useAdventureMode";
import { celebrateProgression } from "@/lib/progressionCelebration";
import { celebrateAchievement } from "@/stores/achievementCelebration";
import { usePageView } from "@/lib/analytics";
import type { RsvpStatus } from "@/types/db";

export function EventDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { profile, isOrganizer, isAdmin } = useAuth();
  const { supported, optedIn, permission, enablePush } = useOneSignal();
  const adventure = useAdventureMode();
  const access = isAdmin ? "admin" : isOrganizer ? "organizer" : "member";
  const { data, error, isLoading, mutate: refresh } = useEventDetail(id, access);
  const { data: seasons } = useSeasons();
  const [busy, setBusy] = useState<RsvpStatus | "join" | null>(null);

  usePageView(
    "event_viewed",
    {
      surface: "member_event",
      status: data?.event.status === "completed" ? "completed" : "published",
    },
    {
      key: data?.event.id ?? id ?? "event",
      eventId: data?.event.id ?? id ?? null,
      seasonId: data?.event.season_id ?? null,
      enabled: Boolean(data?.event.id),
    },
  );

  async function updateRsvp(status: RsvpStatus) {
    if (!data) return;
    setBusy(status);
    try {
      await rsvpEvent(data.event.id, status);
      toast.success(status === "going" ? t("events.rsvpSavedGoing") : t("events.rsvpSavedCantGo"));
      if (status === "going" && supported && !optedIn && permission !== "denied") {
        toast(t("push.rsvpPrompt"), {
          action: {
            label: t("push.rsvpAction"),
            onClick: () => {
              void enablePush().then((enabled) => {
                if (enabled) toast.success(t("push.enabledToast"));
                else toast.error(t("push.error"));
              });
            },
          },
        });
      }
      await Promise.all([refresh(), mutate(swrKeys.events(data.event.season_id))]);
    } catch (cause) {
      toast.error(t("events.rsvpSaveFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  async function join() {
    if (!data) return;
    if (new Date(data.event.starts_at).getTime() > Date.now()) {
      toast.error(t("events.notStartedYet"));
      return;
    }
    setBusy("join");
    try {
      const result = await joinEvent(data.event.id);
      if (result.revoked) {
        toast.error(t("events.pointsRemovedByOrganizer"));
      } else if (result.already_joined) {
        toast.info(t("events.alreadyJoined"));
      } else {
        celebrateAchievement({
          kind: "join",
          eventTitle: data.event.title,
          points: result.points,
          levelUp: result.level_up,
          level: result.character.level,
        });
        celebrateProgression(result.progression_celebration);
      }
      await Promise.all([refresh(), mutate(swrKeys.events(data.event.season_id)), invalidateAll()]);
    } catch (cause) {
      toast.error(t("events.joinFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  if (isLoading) return <FullPageSpinner label={t("events.loadingEvent")} />;
  if (error) return <ErrorState message={error.message} onRetry={() => void refresh()} />;
  if (!data) {
    return <EmptyState title={t("events.notFound")} description={t("events.removed")} />;
  }

  const {
    event,
    series,
    series_group,
    participation,
    attendees,
    titles,
    attendance_award,
    occurrences,
  } = data;
  const { participants, rsvps } = splitAttendees(attendees);
  const seriesInfo = series_group ?? series;
  const joined = participation?.attendance_status === "attended" && !attendance_award?.revoked_at;
  const revoked = Boolean(attendance_award?.revoked_at);
  const closed = event.status === "completed";
  const started = new Date(event.starts_at).getTime() <= Date.now();
  const eventSeason = seasons?.find((season) => season.id === event.season_id) ?? null;
  const seasonClosed = Boolean(eventSeason && eventSeason.status !== "active");
  const canJoin = !joined && !revoked && !closed && !seasonClosed && started;
  const notStarted = !started && !closed && !seasonClosed && !joined && !revoked;

  const statProfile = eventStatProfile(event);
  const statPreview = computeStatDelta(10, statProfile);
  const rsvp = participation?.rsvp_status;
  const goingCount = attendees.filter((row) => row.participant.rsvp_status === "going").length;
  const joinedCount = attendees.filter(
    (row) => row.participant.attendance_status === "attended",
  ).length;
  const recurrence = seriesInfo ? describeRecurrence(seriesInfo.rrule) : null;
  const showRecurrence = Boolean(seriesInfo) && hasRepeatPattern(seriesInfo!.rrule);
  const statEyebrow = event.primary_stat
    ? `${statShort(event.primary_stat)}${event.secondary_stat ? ` / ${statShort(event.secondary_stat)}` : ""}`
    : t("events.generalAllRound");

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link to="/events">
          <ArrowLeft className="h-4 w-4" /> {t("events.allEvents")}
        </Link>
      </Button>

      <PageHeader
        eyebrow={adventure ? statEyebrow : event.primary_stat ? undefined : t("events.general")}
        title={event.title}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4" /> {formatRange(event.starts_at, event.ends_at)}
            </span>
            {event.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> {event.location}
              </span>
            )}
          </span>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <EventShare eventId={event.id} title={event.title} startsAt={event.starts_at} />
            {data.can_manage && (
              <Button asChild variant="gold">
                <Link to={`/organizer/participants/${event.id}`}>
                  <Users className="h-4 w-4" /> {t("events.participants")}
                </Link>
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                {!event.primary_stat && <Badge variant="outline">{t("events.general")}</Badge>}
                {showRecurrence && recurrence && (
                  <Badge variant="muted" className="gap-1">
                    <Repeat className="h-3 w-3" /> {recurrence}
                  </Badge>
                )}
                {closed && <Badge variant="muted">{t("events.completed")}</Badge>}
                {joined ? (
                  <Badge variant="success">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> {t("events.joinedPoints")}
                  </Badge>
                ) : revoked ? (
                  <Badge variant="destructive">{t("events.pointsRemoved")}</Badge>
                ) : rsvp === "going" ? (
                  <Badge variant="muted">{t("events.goingNotJoined")}</Badge>
                ) : rsvp === "not_going" ? (
                  <Badge variant="muted">
                    <X className="mr-1 h-3 w-3" /> {t("events.cantGo")}
                  </Badge>
                ) : (
                  <Badge variant="muted">{t("events.notJoined")}</Badge>
                )}
              </div>

              {event.description && (
                <p className="text-sm leading-relaxed text-muted-foreground">{event.description}</p>
              )}

              <Separator />

              {canJoin && (
                <Button
                  variant="gold"
                  size="lg"
                  className="w-full"
                  disabled={busy !== null}
                  onClick={() => void join()}
                >
                  {busy === "join" ? <Spinner /> : <Plus className="h-4 w-4" />}
                  {t("events.joinEventPoints")}
                </Button>
              )}

              {notStarted && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/[0.06] px-3 py-2.5 text-sm text-amber-800 dark:border-amber-300/20 dark:text-amber-100">
                  <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                  <p>{t("events.joinOpensAtStart")}</p>
                </div>
              )}

              {joined && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/[0.06] px-3 py-2.5 text-sm text-emerald-800 dark:border-emerald-400/20 dark:text-emerald-100">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
                  <p>
                    {adventure ? t("events.joinedAdventureBody") : t("events.joinedStandardBody")}
                  </p>
                </div>
              )}

              {revoked && (
                <div className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-400/[0.06] px-3 py-2.5 text-sm text-red-800 dark:border-red-400/20 dark:text-red-100">
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-300" />
                  <p>
                    {t("events.revokedBody")}
                    {attendance_award?.revoked_reason
                      ? ` ${t("events.reason", { reason: attendance_award.revoked_reason })}`
                      : ""}
                  </p>
                </div>
              )}

              {adventure && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="eyebrow">{t("events.statGrowthPreview")}</p>
                    <span className="text-xs text-muted-foreground">
                      {t("events.baseConversion")}
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(event.primary_stat
                      ? ([event.primary_stat, event.secondary_stat].filter(Boolean) as string[])
                      : STAT_KEYS
                    ).map((stat) => (
                      <div
                        key={stat}
                        className="surface-muted flex items-center justify-between p-3"
                      >
                        <StatChip stat={stat as (typeof STAT_KEYS)[number]} showName />
                        <span className="font-mono text-sm text-amber-700 dark:text-amber-200">
                          +{(statPreview[stat as (typeof STAT_KEYS)[number]] ?? 0).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {event.primary_stat
                      ? event.secondary_stat
                        ? t("events.primarySecondary")
                        : t("events.primaryOnly")
                      : t("events.generalSplit")}
                  </p>
                </div>
              )}

              {!joined && !revoked && (
                <>
                  <Separator />
                  <div>
                    <p className="eyebrow mb-2">{t("events.rsvpHeadcount")}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Button
                        variant={rsvp === "going" ? "secondary" : "outline"}
                        disabled={busy !== null || closed || seasonClosed}
                        onClick={() => void updateRsvp("going")}
                      >
                        {busy === "going" ? <Spinner /> : <Check className="h-4 w-4" />}
                        {t("events.going")}
                      </Button>
                      <Button
                        variant={rsvp === "not_going" ? "secondary" : "outline"}
                        disabled={busy !== null || closed || seasonClosed}
                        onClick={() => void updateRsvp("not_going")}
                      >
                        {busy === "not_going" ? <Spinner /> : <X className="h-4 w-4" />}
                        {t("events.cantGo")}
                      </Button>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{t("events.rsvpNoPoints")}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <SeriesOccurrenceList
            occurrences={occurrences}
            currentEventId={event.id}
            series={seriesInfo}
          />

          {data.can_manage && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{t("events.participants")}</CardTitle>
                  <div className="flex gap-1.5">
                    <Badge variant="muted">{t("events.goingCount", { count: goingCount })}</Badge>
                    <Badge variant="success">
                      {t("events.joinedCount", { count: joinedCount })}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="eyebrow">{t("events.participants")}</p>
                    <Badge variant="muted">{participants.length}</Badge>
                  </div>
                  {participants.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t("events.noAttendees")}</p>
                  ) : (
                    participants.map((row) => (
                      <div
                        key={row.participant.id}
                        className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/40 p-2.5"
                      >
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-border">
                          {adventure ? (
                            <Avatar
                              seed={row.character?.avatar_seed}
                              stage={row.character?.stage}
                              stats={row.character?.stat_totals}
                            />
                          ) : (
                            <div className="grid h-full w-full place-items-center bg-muted/60 text-xs font-semibold text-muted-foreground">
                              {(row.profile.display_name || "?").slice(0, 1).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{row.profile.display_name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {row.participant.attendance_status === "attended"
                              ? t("events.joined")
                              : row.participant.rsvp_status === "going"
                                ? t("events.goingNotJoined")
                                : row.participant.rsvp_status === "not_going"
                                  ? t("events.cantGo")
                                  : t("events.noRsvp")}
                          </p>
                        </div>
                        <EventStatusPill status={row.participant.attendance_status} />
                      </div>
                    ))
                  )}
                </section>

                {rsvps.length > 0 && (
                  <section className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="eyebrow">{t("events.rsvps")}</p>
                      <Badge variant="muted">{rsvps.length}</Badge>
                    </div>
                    {rsvps.map((row) => (
                      <div
                        key={row.participant.id}
                        className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/40 p-2.5"
                      >
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-border">
                          {adventure ? (
                            <Avatar
                              seed={row.character?.avatar_seed}
                              stage={row.character?.stage}
                              stats={row.character?.stat_totals}
                            />
                          ) : (
                            <div className="grid h-full w-full place-items-center bg-muted/60 text-xs font-semibold text-muted-foreground">
                              {(row.profile.display_name || "?").slice(0, 1).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{row.profile.display_name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {row.participant.rsvp_status === "going"
                              ? t("events.goingNotJoined")
                              : row.participant.rsvp_status === "not_going"
                                ? t("events.cantGo")
                                : t("events.noRsvp")}
                          </p>
                        </div>
                        <EventStatusPill status={row.participant.attendance_status} />
                      </div>
                    ))}
                  </section>
                )}

                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link to={`/organizer/participants/${event.id}`}>
                    {t("events.openParticipants")}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {adventure && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t("events.titleOptions")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{t("events.titleOptionsBody")}</p>
                <div className="space-y-1.5">
                  {titles.map((title) => (
                    <div
                      key={title.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/40 px-2.5 py-2 text-xs"
                    >
                      <span className="truncate">{localizedTitleName(title)}</span>
                      <span className="font-mono text-muted-foreground">
                        +{title.bonus_points}{" "}
                        {title.stat_mode === "all"
                          ? t("catalog.allStats")
                          : title.stat_code
                            ? statShort(title.stat_code)
                            : ""}
                      </span>
                    </div>
                  ))}
                </div>
                <TitleLegend />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="space-y-2 p-4 sm:p-4 text-xs text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <Clock3 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />{" "}
                {t("events.howScoringWorks")}
              </p>
              <p>{t("events.scoringBase")}</p>
              <p>{t("events.scoringRevoke")}</p>
            </CardContent>
          </Card>

          {adventure && profile?.adventure_mode && (
            <Card className="border-amber-400/40 bg-amber-400/[0.04] dark:border-amber-300/20">
              <CardContent className="space-y-2 p-4 sm:p-4 text-xs text-amber-800/90 dark:text-amber-100/90">
                <p className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-200">
                  <Sparkles className="h-3.5 w-3.5" /> {t("events.adventureMode")}
                </p>
                <p>{t("events.adventureBody")}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
