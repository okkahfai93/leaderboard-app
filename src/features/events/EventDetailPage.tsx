import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  MapPin,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { mutate } from "swr";
import { useAuth } from "@/features/auth/AuthProvider";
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
import { rsvpEvent, swrKeys, useEventDetail } from "@/lib/api";
import { formatRange } from "@/lib/format";
import { computeStatDelta } from "@/lib/scoring";
import { useAdventureMode } from "@/lib/useAdventureMode";
import type { RsvpStatus } from "@/types/db";

export function EventDetailPage() {
  const { id } = useParams();
  const { profile, isOrganizer } = useAuth();
  const adventure = useAdventureMode();
  const { data, error, isLoading, mutate: refresh } = useEventDetail(id, isOrganizer);
  const [busy, setBusy] = useState<RsvpStatus | null>(null);

  async function updateRsvp(status: RsvpStatus) {
    if (!data) return;
    setBusy(status);
    try {
      await rsvpEvent(data.event.id, status);
      toast.success(status === "going" ? "RSVP saved: going" : "RSVP saved: can't go");
      await Promise.all([
        refresh(),
        mutate(swrKeys.events(data.event.season_id)),
      ]);
    } catch (cause) {
      toast.error("Could not save RSVP", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  if (isLoading) return <FullPageSpinner label="Loading event" />;
  if (error) return <ErrorState message={error.message} onRetry={() => void refresh()} />;
  if (!data) return <EmptyState title="Event not found" description="This event may have been removed." />;

  const { event, event_type: type, participation, attendees, titles } = data;
  const attended = participation?.attendance_status === "attended";
  const closed = event.status === "completed";
  const statPreview = computeStatDelta(10, {
    primary: type.primary_stat,
    secondary: type.secondary_stat,
    secondary_share: type.secondary_share,
  });
  const rsvp = participation?.rsvp_status;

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
            ? `${type.name} · ${type.primary_stat.toUpperCase()}${type.secondary_stat ? ` / ${type.secondary_stat.toUpperCase()}` : ""}`
            : type.name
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
          isOrganizer ? (
            <Button asChild variant="gold">
              <Link to={`/organizer/attendance/${event.id}`}>
                <Users className="h-4 w-4" /> Attendance roster
              </Link>
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{type.name}</Badge>
                {closed && <Badge variant="muted">Completed</Badge>}
                {attended ? (
                  <Badge variant="success">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> Attended · points recorded
                  </Badge>
                ) : rsvp === "going" ? (
                  <Badge variant="success">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> You are going
                  </Badge>
                ) : rsvp === "not_going" ? (
                  <Badge variant="muted">
                    <X className="mr-1 h-3 w-3" /> You can't go
                  </Badge>
                ) : (
                  <Badge variant="muted">No RSVP yet</Badge>
                )}
              </div>

              {event.description && <p className="text-sm leading-relaxed text-muted-foreground">{event.description}</p>}

              <Separator />

              {adventure && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="eyebrow">Stat growth preview</p>
                    <span className="text-xs text-muted-foreground">10 base points · 25% conversion</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="surface-muted flex items-center justify-between p-3">
                      <StatChip stat={type.primary_stat} showName />
                      <span className="font-mono text-sm text-amber-200">
                        +{(statPreview[type.primary_stat] ?? 0).toFixed(2)}
                      </span>
                    </div>
                    {type.secondary_stat && (
                      <div className="surface-muted flex items-center justify-between p-3">
                        <StatChip stat={type.secondary_stat} showName />
                        <span className="font-mono text-sm text-cyan-200">
                          +{(statPreview[type.secondary_stat] ?? 0).toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Primary {100 - type.secondary_share}% · secondary {type.secondary_share}%. Role
                    titles use their own role profile.
                  </p>
                </div>
              )}

              {!attended && (
                <>
                  <Separator />
                  <div>
                    <p className="eyebrow mb-2">Your RSVP</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Button
                        variant={rsvp === "going" ? "gold" : "outline"}
                        disabled={busy !== null || closed}
                        onClick={() => void updateRsvp("going")}
                      >
                        {busy === "going" ? <Spinner /> : <Check className="h-4 w-4" />}
                        Going
                      </Button>
                      <Button
                        variant={rsvp === "not_going" ? "secondary" : "outline"}
                        disabled={busy !== null || closed}
                        onClick={() => void updateRsvp("not_going")}
                      >
                        {busy === "not_going" ? <Spinner /> : <X className="h-4 w-4" />}
                        Can't go
                      </Button>
                    </div>
                    {closed ? (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Attendance is closed for this event. RSVPs are kept in the history.
                      </p>
                    ) : (
                      <p className="mt-2 text-xs text-muted-foreground">
                        RSVPs are free and do not award points. Only the organizer's attendance
                        record does.
                      </p>
                    )}
                  </div>
                </>
              )}

              {attended && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2.5 text-sm text-emerald-100">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <p>
                    {adventure
                      ? "Attendance is recorded. Points, stats, and any title appear on your character."
                      : "Attendance is recorded. Points appear on your profile and the leaderboard."}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {isOrganizer && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Roster</CardTitle>
                  <Badge variant="muted">{attendees.length} RSVPs</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {attendees.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No RSVPs yet.</p>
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
                          {row.participant.attendance_status === "registered"
                            ? row.participant.rsvp_status === "going"
                              ? "Going · not yet awarded"
                              : row.participant.rsvp_status === "not_going"
                                ? "Can't go"
                                : "No RSVP"
                            : row.participant.attendance_status}
                        </p>
                      </div>
                      <EventStatusPill status={row.participant.attendance_status} />
                    </div>
                  ))
                )}
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link to={`/organizer/attendance/${event.id}`}>Open attendance roster</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {adventure && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Award options</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Base attendance is +10. One optional title can be added, never more than 40 points
                  total.
                </p>
                <div className="space-y-1.5">
                  {titles.map((title) => (
                    <div key={title.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-2 text-xs">
                      <span className="truncate">{title.name}</span>
                      <span className="font-mono text-muted-foreground">
                        {title.bonus_points > 0 ? `+${title.bonus_points}` : "cosmetic"}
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
                <Clock3 className="h-3.5 w-3.5 text-amber-300" /> Reminder
              </p>
              <p>RSVP alone never changes the leaderboard. The organizer awards attendance after the event.</p>
              <p>Duplicate attendance submissions are idempotent and cannot double-award.</p>
            </CardContent>
          </Card>

          {adventure && profile?.adventure_mode && (
            <Card className="border-amber-300/20 bg-amber-400/[0.04]">
              <CardContent className="space-y-2 p-4 text-xs text-amber-100/90">
                <p className="flex items-center gap-1.5 font-semibold text-amber-200">
                  <Sparkles className="h-3.5 w-3.5" /> Adventure Mode
                </p>
                <p>Your attendance grows the stats shown above. Role titles grow their own profile.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
