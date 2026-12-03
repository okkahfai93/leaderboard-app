import { useState } from "react";
import { Link, useParams } from "react-router-dom";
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
import { EventShare } from "@/features/events/EventShare";
import { EventStatusPill } from "@/features/events/EventCard";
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
import { describeRecurrence } from "@/lib/recurrence";
import { GENERAL_STAT_PROFILE, STAT_KEYS, computeStatDelta } from "@/lib/scoring";
import { useAdventureMode } from "@/lib/useAdventureMode";
import { celebrateAchievement } from "@/stores/achievementCelebration";
import type { RsvpStatus } from "@/types/db";

export function EventDetailPage() {
  const { id } = useParams();
  const { profile, isOrganizer } = useAuth();
  const adventure = useAdventureMode();
  const { data, error, isLoading, mutate: refresh } = useEventDetail(id, isOrganizer);
  const { data: seasons } = useSeasons();
  const [busy, setBusy] = useState<RsvpStatus | "join" | null>(null);

  async function updateRsvp(status: RsvpStatus) {
    if (!data) return;
    setBusy(status);
    try {
      await rsvpEvent(data.event.id, status);
      toast.success(status === "going" ? "RSVP saved: going" : "RSVP saved: can't go");
      await Promise.all([refresh(), mutate(swrKeys.events(data.event.season_id))]);
    } catch (cause) {
      toast.error("Could not save RSVP", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  async function join() {
    if (!data) return;
    setBusy("join");
    try {
      const result = await joinEvent(data.event.id);
      if (result.revoked) {
        toast.error("An organizer removed your points for this event");
      } else if (result.already_joined) {
        toast.info("You already joined this event");
      } else {
        celebrateAchievement({
          eventTitle: data.event.title,
          points: result.points,
          levelUp: result.level_up,
          level: result.character.level,
        });
      }
      await Promise.all([
        refresh(),
        mutate(swrKeys.events(data.event.season_id)),
        invalidateAll(),
      ]);
    } catch (cause) {
      toast.error("Could not join the event", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  if (isLoading) return <FullPageSpinner label="Loading event" />;
  if (error) return <ErrorState message={error.message} onRetry={() => void refresh()} />;
  if (!data) return <EmptyState title="Event not found" description="This event may have been removed." />;

  const { event, event_type: type, series, participation, attendees, titles, attendance_award } = data;
  const joined = participation?.attendance_status === "attended" && !attendance_award?.revoked_at;
  const revoked = Boolean(attendance_award?.revoked_at);
  const closed = event.status === "completed";
  const eventSeason = seasons?.find((season) => season.id === event.season_id) ?? null;
  const seasonClosed = Boolean(eventSeason && eventSeason.status !== "active");
  const canJoin = !joined && !revoked && !closed && !seasonClosed;

  const statProfile = type
    ? { primary: type.primary_stat, secondary: type.secondary_stat, secondary_share: type.secondary_share }
    : GENERAL_STAT_PROFILE;
  const statPreview = computeStatDelta(10, statProfile);
  const rsvp = participation?.rsvp_status;
  const goingCount = attendees.filter((row) => row.participant.rsvp_status === "going").length;
  const joinedCount = attendees.filter((row) => row.participant.attendance_status === "attended").length;
  const recurrence = series ? describeRecurrence(series.rrule) : null;
  const showRecurrence = Boolean(recurrence) && recurrence !== "Does not repeat";

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link to="/events">
          <ArrowLeft className="h-4 w-4" /> All events
        </Link>
      </Button>

      <PageHeader
        eyebrow={
          adventure
            ? type
              ? `${type.name} · ${type.primary_stat.toUpperCase()}${type.secondary_stat ? ` / ${type.secondary_stat.toUpperCase()}` : ""}`
              : "General · all-round stats"
            : (type?.name ?? "General")
        }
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
            {isOrganizer && (
              <Button asChild variant="gold">
                <Link to={`/organizer/participants/${event.id}`}>
                  <Users className="h-4 w-4" /> Participants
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
                <Badge variant="outline">{type?.name ?? "General"}</Badge>
                {showRecurrence && recurrence && (
                  <Badge variant="muted" className="gap-1">
                    <Repeat className="h-3 w-3" /> {recurrence}
                  </Badge>
                )}
                {closed && <Badge variant="muted">Completed</Badge>}
                {joined ? (
                  <Badge variant="success">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> Joined · +10 points
                  </Badge>
                ) : revoked ? (
                  <Badge variant="destructive">Points removed</Badge>
                ) : rsvp === "going" ? (
                  <Badge variant="muted">Going · not joined</Badge>
                ) : rsvp === "not_going" ? (
                  <Badge variant="muted">
                    <X className="mr-1 h-3 w-3" /> Can't go
                  </Badge>
                ) : (
                  <Badge variant="muted">Not joined</Badge>
                )}
              </div>

              {event.description && <p className="text-sm leading-relaxed text-muted-foreground">{event.description}</p>}

              <Separator />

              {canJoin && (
                <Button variant="gold" size="lg" className="w-full" disabled={busy !== null} onClick={() => void join()}>
                  {busy === "join" ? <Spinner /> : <Plus className="h-4 w-4" />}
                  Join event · +10 points
                </Button>
              )}

              {joined && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2.5 text-sm text-emerald-100">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <p>
                    {adventure
                      ? "You joined this event. Base points and stats are recorded; organizer titles appear on your character."
                      : "You joined this event. 10 points are recorded on your profile and the leaderboard."}
                  </p>
                </div>
              )}

              {revoked && (
                <div className="flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/[0.06] px-3 py-2.5 text-sm text-red-100">
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                  <p>
                    An organizer removed your points for this event.
                    {attendance_award?.revoked_reason ? ` Reason: ${attendance_award.revoked_reason}` : ""}
                  </p>
                </div>
              )}

              {adventure && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="eyebrow">Stat growth preview</p>
                    <span className="text-xs text-muted-foreground">10 base points · 25% conversion</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(type ? [type.primary_stat, type.secondary_stat].filter(Boolean) as string[] : STAT_KEYS).map(
                      (stat) => (
                        <div key={stat} className="surface-muted flex items-center justify-between p-3">
                          <StatChip stat={stat as (typeof STAT_KEYS)[number]} showName />
                          <span className="font-mono text-sm text-amber-200">
                            +{(statPreview[stat as (typeof STAT_KEYS)[number]] ?? 0).toFixed(2)}
                          </span>
                        </div>
                      ),
                    )}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {type
                      ? type.secondary_stat
                        ? `Primary ${100 - type.secondary_share}% · secondary ${type.secondary_share}%.`
                        : "Primary 100%."
                      : "General events split growth evenly across all four stats."}
                  </p>
                </div>
              )}

              {!joined && !revoked && (
                <>
                  <Separator />
                  <div>
                    <p className="eyebrow mb-2">RSVP · headcount only</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Button
                        variant={rsvp === "going" ? "secondary" : "outline"}
                        disabled={busy !== null || closed || seasonClosed}
                        onClick={() => void updateRsvp("going")}
                      >
                        {busy === "going" ? <Spinner /> : <Check className="h-4 w-4" />}
                        Going
                      </Button>
                      <Button
                        variant={rsvp === "not_going" ? "secondary" : "outline"}
                        disabled={busy !== null || closed || seasonClosed}
                        onClick={() => void updateRsvp("not_going")}
                      >
                        {busy === "not_going" ? <Spinner /> : <X className="h-4 w-4" />}
                        Can't go
                      </Button>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      RSVPs never change points. Only joining the event awards the base 10 points.
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {isOrganizer && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Participants</CardTitle>
                  <div className="flex gap-1.5">
                    <Badge variant="muted">{goingCount} going</Badge>
                    <Badge variant="success">{joinedCount} joined</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {attendees.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No one has joined or RSVPed yet.</p>
                ) : (
                  attendees.map((row) => (
                    <div key={row.participant.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-2.5">
                      <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/10">
                        {adventure ? (
                          <Avatar
                            seed={row.character?.avatar_seed}
                            stage={row.character?.stage}
                            stats={row.character?.stat_totals}
                          />
                        ) : (
                          <div className="grid h-full w-full place-items-center bg-white/[0.03] text-xs font-semibold text-muted-foreground">
                            {(row.profile.display_name || "?").slice(0, 1).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{row.profile.display_name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {row.participant.attendance_status === "attended"
                            ? "Joined"
                            : row.participant.rsvp_status === "going"
                              ? "Going · not joined"
                              : row.participant.rsvp_status === "not_going"
                                ? "Can't go"
                                : "No RSVP"}
                        </p>
                      </div>
                      <EventStatusPill status={row.participant.attendance_status} />
                    </div>
                  ))
                )}
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link to={`/organizer/participants/${event.id}`}>Open participants</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {adventure && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Title options</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Base participation is +10. Organizers may add up to two titles worth 1–3 points each,
                  for at most +6.
                </p>
                <div className="space-y-1.5">
                  {titles.map((title) => (
                    <div key={title.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-2 text-xs">
                      <span className="truncate">{title.name}</span>
                      <span className="font-mono text-muted-foreground">
                        +{title.bonus_points} {title.stat_mode === "all" ? "ALL" : title.stat_code?.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
                <TitleLegend />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="space-y-2 p-4 text-xs text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <Clock3 className="h-3.5 w-3.5 text-amber-300" /> How scoring works
              </p>
              <p>Joining awards the base 10 points once. RSVP alone never changes the leaderboard.</p>
              <p>Organizers can revoke points for a correction; only they can restore them.</p>
            </CardContent>
          </Card>

          {adventure && profile?.adventure_mode && (
            <Card className="border-amber-300/20 bg-amber-400/[0.04]">
              <CardContent className="space-y-2 p-4 text-xs text-amber-100/90">
                <p className="flex items-center gap-1.5 font-semibold text-amber-200">
                  <Sparkles className="h-3.5 w-3.5" /> Adventure Mode
                </p>
                <p>Joining grows the stats shown above. Titles add a small single-stat bonus.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
