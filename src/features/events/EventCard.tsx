import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, Clock3, MapPin, Plus, Repeat, Users } from "lucide-react";
import type { EventWithRelations } from "@/types/domain";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatChip } from "@/components/StatChip";
import { formatRange } from "@/lib/format";
import { describeRecurrence } from "@/lib/recurrence";
import { cn } from "@/lib/utils";
import { useAdventureMode } from "@/lib/useAdventureMode";

export function EventCard({ event }: { event: EventWithRelations }) {
  const adventure = useAdventureMode();
  const participation = event.participation;
  const joined = participation?.attendance_status === "attended";
  const recurrence = event.series ? describeRecurrence(event.series.rrule) : "Recurring";
  const showRecurrence = Boolean(event.series_id) && recurrence !== "Does not repeat";

  return (
    <Link to={`/events/${event.id}`} className="block">
      <Card className="group h-full p-4 transition-colors hover:border-amber-300/25 hover:bg-white/[0.045] sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {!event.primary_stat && <Badge variant="outline">General</Badge>}
              {showRecurrence && (
                <Badge variant="muted" className="gap-1">
                  <Repeat className="h-3 w-3" />
                  {recurrence}
                </Badge>
              )}
              {event.status === "completed" && <Badge variant="muted">Completed</Badge>}
              {joined && (
                <Badge variant="success">
                  <CheckCircle2 className="mr-1 h-3 w-3" /> Joined
                </Badge>
              )}
              {!joined && participation?.rsvp_status === "going" && (
                <Badge variant="muted">Going · not joined</Badge>
              )}
            </div>
            <h3 className="font-display text-lg font-semibold leading-tight">{event.title}</h3>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" /> {formatRange(event.starts_at, event.ends_at)}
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
                <span className="text-[11px] text-muted-foreground">All-round stats</span>
              )}
            </div>
          )}
        </div>
        {event.description && (
          <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{event.description}</p>
        )}
        <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            {joined ? (
              <>
                <Users className="h-3.5 w-3.5" /> Participation recorded
              </>
            ) : event.status === "completed" ? (
              <>
                <Clock3 className="h-3.5 w-3.5" /> Event closed
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" /> Join event · +10 points
              </>
            )}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock3 className="h-3.5 w-3.5" />
            {joined ? "Joined" : participation?.rsvp_status === "going" ? "RSVP saved" : "RSVP open"}
          </span>
        </div>
      </Card>
    </Link>
  );
}

export function EventStatusPill({ status }: { status: string }) {
  const label = status === "attended" ? "joined" : status === "registered" ? "not joined" : status;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        status === "attended" && "bg-emerald-400/15 text-emerald-300",
        status === "no_show" && "bg-red-400/15 text-red-300",
        status === "registered" && "bg-white/5 text-muted-foreground",
      )}
    >
      {label.replace("_", " ")}
    </span>
  );
}
