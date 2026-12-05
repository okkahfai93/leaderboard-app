import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarDays, CheckCircle2, Clock3, MapPin, Plus, Repeat, Users } from "lucide-react";
import type { EventWithRelations } from "@/types/domain";
import type { EventGroup } from "@/features/events/groupEvents";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatChip } from "@/components/StatChip";
import { formatRange } from "@/lib/format";
import { describeRecurrence, hasRepeatPattern } from "@/lib/recurrence";
import { cn } from "@/lib/utils";
import { useAdventureMode } from "@/lib/useAdventureMode";

export function EventCard({
  event,
  group,
}: {
  event: EventWithRelations;
  group?: EventGroup;
}) {
  const { t } = useTranslation();
  const adventure = useAdventureMode();
  const participation = event.participation;
  const joined = participation?.attendance_status === "attended";
  const series = event.series_group ?? event.series;
  const recurrence = series ? describeRecurrence(series.rrule) : t("events.recurring");
  const showRecurrence = Boolean(series) && hasRepeatPattern(series!.rrule);
  const started = new Date(event.starts_at).getTime() <= Date.now();
  const occurrenceLabel =
    group?.isSeries && group.upcomingCount > 0
      ? t("events.nextOccurrence")
      : group?.isSeries
        ? t("events.lastOccurrence")
        : null;

  return (
    <Link to={`/events/${event.id}`} className="block">
      <Card className="group h-full p-4 transition-colors hover:border-amber-400/50 hover:bg-muted/40 dark:hover:border-amber-300/25 dark:hover:bg-white/[0.045] sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {!event.primary_stat && <Badge variant="outline">{t("events.general")}</Badge>}
              {showRecurrence && (
                <Badge variant="muted" className="gap-1">
                  <Repeat className="h-3 w-3" />
                  {recurrence}
                </Badge>
              )}
              {group?.isSeries && (
                <Badge variant="outline">
                  {t("events.occurrenceCount", { count: group.totalCount })}
                </Badge>
              )}
              {event.status === "completed" && <Badge variant="muted">{t("events.completed")}</Badge>}
              {joined && (
                <Badge variant="success">
                  <CheckCircle2 className="mr-1 h-3 w-3" /> {t("events.joined")}
                </Badge>
              )}
              {!joined && participation?.rsvp_status === "going" && (
                <Badge variant="muted">{t("events.goingNotJoined")}</Badge>
              )}
            </div>
            <h3 className="font-display text-lg font-semibold leading-tight">{event.title}</h3>
            <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" />
              {occurrenceLabel && (
                <span className="font-medium text-foreground/80">{occurrenceLabel}</span>
              )}
              {formatRange(event.starts_at, event.ends_at)}
            </p>
            {event.location && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" /> {event.location}
              </p>
            )}
          </div>
          {adventure && (
            <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
              {event.primary_stat ? (
                <>
                  <StatChip stat={event.primary_stat} showName />
                  {event.secondary_stat && <StatChip stat={event.secondary_stat} showName />}
                </>
              ) : (
                <span className="text-[11px] text-muted-foreground">{t("events.allRoundStats")}</span>
              )}
            </div>
          )}
        </div>
        {event.description && (
          <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{event.description}</p>
        )}
        <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            {joined ? (
              <>
                <Users className="h-3.5 w-3.5" /> {t("events.participationRecorded")}
              </>
            ) : event.status === "completed" ? (
              <>
                <Clock3 className="h-3.5 w-3.5" /> {t("events.eventClosed")}
              </>
            ) : !started ? (
              <>
                <Clock3 className="h-3.5 w-3.5" /> {t("events.joinOpensAtStart")}
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" /> {t("events.joinEventPoints")}
              </>
            )}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock3 className="h-3.5 w-3.5" />
            {joined
              ? t("events.joined")
              : participation?.rsvp_status === "going"
                ? t("events.rsvpSaved")
                : t("events.rsvpOpen")}
          </span>
        </div>
      </Card>
    </Link>
  );
}

export function EventStatusPill({ status }: { status: string }) {
  const { t } = useTranslation();
  const label =
    status === "attended"
      ? t("events.statusJoined")
      : status === "registered"
        ? t("events.statusNotJoined")
        : status === "no_show"
          ? t("events.statusNoShow")
          : status.replace("_", " ");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        status === "attended" && "bg-emerald-400/15 text-emerald-700 dark:text-emerald-300",
        status === "no_show" && "bg-red-400/15 text-red-700 dark:text-red-300",
        status === "registered" && "bg-muted text-muted-foreground",
      )}
    >
      {label.replace("_", " ")}
    </span>
  );
}
