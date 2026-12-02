import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, Clock3, MapPin, Users, XCircle } from "lucide-react";
import type { EventWithType } from "@/types/domain";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatChip } from "@/components/StatChip";
import { formatRange } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAdventureMode } from "@/lib/useAdventureMode";

export function EventCard({ event }: { event: EventWithType }) {
  const adventure = useAdventureMode();
  const participation = event.participation;
  const attended = participation?.attendance_status === "attended";
  const rsvp = participation?.rsvp_status;

  return (
    <Link to={`/events/${event.id}`} className="block">
      <Card className="group h-full p-4 transition-colors hover:border-amber-300/25 hover:bg-white/[0.045] sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{event.event_type.name}</Badge>
              {event.status === "completed" && <Badge variant="muted">Completed</Badge>}
              {attended && (
                <Badge variant="success">
                  <CheckCircle2 className="mr-1 h-3 w-3" /> Attended
                </Badge>
              )}
              {!attended && rsvp === "going" && (
                <Badge variant="success">
                  <CheckCircle2 className="mr-1 h-3 w-3" /> Going
                </Badge>
              )}
              {!attended && rsvp === "not_going" && (
                <Badge variant="muted">
                  <XCircle className="mr-1 h-3 w-3" /> Can't go
                </Badge>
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
              <StatChip stat={event.event_type.primary_stat} showName />
              {event.event_type.secondary_stat && <StatChip stat={event.event_type.secondary_stat} showName />}
            </div>
          )}
        </div>
        {event.description && (
          <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{event.description}</p>
        )}
        <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" /> Attendance +10 points
          </span>
          <span className="flex items-center gap-1.5">
            <Clock3 className="h-3.5 w-3.5" />
            {attended ? "Points recorded" : rsvp ? "RSVP saved" : "RSVP open"}
          </span>
        </div>
      </Card>
    </Link>
  );
}

export function EventStatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        status === "attended" && "bg-emerald-400/15 text-emerald-300",
        status === "no_show" && "bg-red-400/15 text-red-300",
        status === "registered" && "bg-white/5 text-muted-foreground",
      )}
    >
      {status.replace("_", " ")}
    </span>
  );
}
