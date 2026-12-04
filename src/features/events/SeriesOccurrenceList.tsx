import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { EventSeries } from "@/types/db";
import type { EventOccurrence } from "@/types/domain";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRange } from "@/lib/format";
import { describeRecurrence, hasRepeatPattern } from "@/lib/recurrence";
import { cn } from "@/lib/utils";

function occurrenceLabel(
  occurrence: EventOccurrence,
  t: TFunction,
): string {
  if (occurrence.participation?.attendance_status === "attended") {
    return t("events.joined");
  }
  if (occurrence.participation?.rsvp_status === "going") {
    return t("events.goingNotJoined");
  }
  if (occurrence.participation?.rsvp_status === "not_going") {
    return t("events.cantGo");
  }
  if (occurrence.event.status === "completed") {
    return t("events.completed");
  }
  return t("events.notJoined");
}

function OccurrenceRow({
  occurrence,
  current,
  currentTitle,
}: {
  occurrence: EventOccurrence;
  current: boolean;
  currentTitle: string;
}) {
  const { t } = useTranslation();
  const content = (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5 transition-colors",
        current && "border-amber-400/40 bg-amber-400/[0.08] dark:border-amber-300/30",
        !current && "hover:border-amber-400/40 hover:bg-muted/60 dark:hover:border-amber-300/20",
      )}
    >
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-medium">{formatRange(occurrence.event.starts_at, occurrence.event.ends_at)}</p>
        {occurrence.event.title !== currentTitle && (
          <p className="truncate text-[11px] text-muted-foreground">{occurrence.event.title}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {current && <Badge variant="outline">{t("events.thisOccurrence")}</Badge>}
        <Badge
          variant={
            occurrence.participation?.attendance_status === "attended"
              ? "success"
              : occurrence.participation?.rsvp_status === "not_going"
                ? "destructive"
                : "muted"
          }
        >
          {occurrenceLabel(occurrence, t)}
        </Badge>
      </div>
    </div>
  );

  if (current) return content;

  return (
    <Link to={`/events/${occurrence.event.id}`} className="block">
      {content}
    </Link>
  );
}

export function SeriesOccurrenceList({
  occurrences,
  currentEventId,
  series,
}: {
  occurrences: EventOccurrence[];
  currentEventId: string;
  series: EventSeries | null;
}) {
  const { t } = useTranslation();
  const [showPast, setShowPast] = useState(false);
  const current = occurrences.find((occurrence) => occurrence.event.id === currentEventId);
  if (occurrences.length < 2 && !series) return null;

  const now = Date.now();
  const sorted = [...occurrences].sort(
    (a, b) => new Date(a.event.starts_at).getTime() - new Date(b.event.starts_at).getTime(),
  );
  const currentIsPast = Boolean(
    current && new Date(current.event.ends_at).getTime() < now,
  );
  const pinnedCurrent = currentIsPast ? current : undefined;
  const upcoming = sorted.filter(
    (occurrence) => new Date(occurrence.event.ends_at).getTime() >= now,
  );
  const past = sorted.filter(
    (occurrence) =>
      occurrence.event.id !== currentEventId &&
      new Date(occurrence.event.ends_at).getTime() < now,
  );
  const recurrence =
    series && hasRepeatPattern(series.rrule)
      ? describeRecurrence(series.rrule)
      : t("events.seriesOccurrencesBody");

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">{t("events.seriesOccurrences")}</CardTitle>
          <Badge variant="muted">{t("events.occurrenceCount", { count: occurrences.length })}</Badge>
        </div>
        <CardDescription>{recurrence}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {pinnedCurrent && (
          <OccurrenceRow
            occurrence={pinnedCurrent}
            current
            currentTitle={pinnedCurrent.event.title}
          />
        )}
        {upcoming.length > 0 && (
          <div className="space-y-2">
            <p className="eyebrow pt-1">{t("events.upcomingOccurrences")}</p>
            {upcoming.map((occurrence) => (
              <OccurrenceRow
                key={occurrence.event.id}
                occurrence={occurrence}
                current={occurrence.event.id === currentEventId}
                currentTitle={current?.event.title ?? ""}
              />
            ))}
          </div>
        )}
        {past.length > 0 && (
          <div className="space-y-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-start text-muted-foreground"
              onClick={() => setShowPast((value) => !value)}
            >
              {showPast ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              {showPast
                ? t("events.hidePastOccurrences")
                : t("events.showPastOccurrences", { count: past.length })}
            </Button>
            {showPast &&
              past.map((occurrence) => (
                <OccurrenceRow
                  key={occurrence.event.id}
                  occurrence={occurrence}
                  current={false}
                  currentTitle={current?.event.title ?? ""}
                />
              ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
