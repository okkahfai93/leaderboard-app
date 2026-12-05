import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  CalendarPlus,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  MapPin,
  Pencil,
  Repeat,
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { DateTimePicker } from "@/components/DateTimePicker";
import { EventShare } from "@/features/events/EventShare";
import { groupEvents } from "@/features/events/groupEvents";
import { EmptyState, ErrorState, FullPageSpinner } from "@/components/States";
import { StatChip } from "@/components/StatChip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  createEvent,
  createEventSeries,
  deleteEventOccurrences,
  deleteEventPermanently,
  invalidateSeason,
  reviseEventSeries,
  updateEvent,
  useCurrentSeason,
  useEvents,
  useSeasons,
  useSettings,
} from "@/lib/api";
import { formatDateTime, formatRange } from "@/lib/format";
import {
  defaultEventWindow,
  defaultQuickDate,
  quickEventWindow,
  type EventWindow,
} from "@/lib/event-defaults";
import { statName, statShort } from "@/i18n/catalog";
import { STAT_KEYS, computeStatDelta, eventStatProfile } from "@/lib/scoring";
import {
  COMMUNITY_TIME_ZONE_FALLBACK,
  WEEKDAY_KEYS,
  WEEKDAY_LONG_KEYS,
  buildRRule,
  defaultRecurrence,
  describeRecurrence,
  expandRecurrence,
  hasRepeatPattern,
  parseRecurrence,
  type RecurrenceSettings,
} from "@/lib/recurrence";
import { cn } from "@/lib/utils";
import { useAdventureMode } from "@/lib/useAdventureMode";
import type { EventSeries, Season, StatCode } from "@/types/db";
import type { EventWithRelations } from "@/types/domain";

type RecurrenceScope = "this" | "following" | "all";

function toLocalInput(value: string | Date): string {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

export function OrganizerEventsPage() {
  const { t } = useTranslation();
  const adventure = useAdventureMode();
  const { profile, isAdmin } = useAuth();
  const { data: currentSeason, isLoading: seasonLoading, mutate: refreshSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const { data: settings } = useSettings();
  const season = currentSeason ?? seasons?.find((item) => item.status === "active") ?? null;
  const { data: events, error, isLoading, mutate } = useEvents(season?.id);
  const timeZone = settings?.time_zone ?? COMMUNITY_TIME_ZONE_FALLBACK;
  const [createOpen, setCreateOpen] = useState(false);
  const [createWindow, setCreateWindow] = useState<EventWindow | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [editing, setEditing] = useState<EventWithRelations | null>(null);
  const [deleting, setDeleting] = useState<EventWithRelations | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [purging, setPurging] = useState<EventWithRelations | null>(null);
  const [purgeSaving, setPurgeSaving] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());
  const visibleEvents = isAdmin
    ? (events ?? [])
    : (events ?? []).filter((event) => event.created_by === profile?.id);
  const grouping = groupEvents(visibleEvents);
  const groups = [...grouping.upcoming, ...grouping.past];
  const editingTimeZone = editing?.series?.time_zone ?? timeZone;

  function toggleGroup(key: string) {
    setExpandedGroups((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  if (seasonLoading) return <FullPageSpinner label={t("organizer.eventsLoading")} />;

  if (!season) {
    return (
      <ErrorState
        title={t("organizer.seasonNotReadyTitle")}
        message={t("organizer.seasonNotReadyBody")}
        onRetry={() => void refreshSeason()}
      />
    );
  }

  async function saveDelete(scope: RecurrenceScope) {
    if (!deleting) return;
    setDeleteSaving(true);
    try {
      const count = await deleteEventOccurrences(deleting.id, deleting.series_id ? scope : "this");
      await mutate();
      toast.success(count === 1 ? t("organizer.eventDeleted") : t("organizer.eventsDeleted", { count }), {
        description: t("organizer.deleteKeepsPast"),
      });
      setDeleting(null);
    } catch (cause) {
      toast.error(t("organizer.deleteFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setDeleteSaving(false);
    }
  }

  async function purgeEvent() {
    if (!purging || !season) return;
    setPurgeSaving(true);
    try {
      const result = await deleteEventPermanently(purging.id);
      await mutate();
      invalidateSeason(season.id);
      toast.success(t("organizer.deletePermanentlyDone"), {
        description: t("organizer.deletePermanentlyDoneBody", {
          events: result.deleted_events,
          participants: result.deleted_participants,
        }),
      });
      setPurging(null);
    } catch (cause) {
      toast.error(t("organizer.deletePermanentlyFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setPurgeSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${season.label} · ${season.name}`}
        title={t("organizer.eventsTitle")}
        description={t("organizer.eventsDescription")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setQuickOpen(true)} disabled={season.status !== "active"}>
              <Zap className="h-4 w-4" /> {t("organizer.quickEvent")}
            </Button>
            <Button
              variant="gold"
              onClick={() => {
                setCreateWindow(defaultEventWindow());
                setCreateOpen(true);
              }}
              disabled={season.status !== "active"}
            >
              <CalendarPlus className="h-4 w-4" /> {t("organizer.newEvent")}
            </Button>
          </div>
        }
      />

      {error && <ErrorState message={error.message} onRetry={() => void mutate()} />}
      {isLoading && !events && <FullPageSpinner label={t("organizer.eventsLoading")} />}

      {events && visibleEvents.length === 0 && (
        <EmptyState
          title={t("organizer.noEventsTitle")}
          description={isAdmin ? t("organizer.noEventsDescription") : t("organizer.noOwnedEventsDescription")}
          action={
            <Button variant="gold" onClick={() => setQuickOpen(true)}>
              <Zap className="h-4 w-4" /> {t("organizer.createQuickEvent")}
            </Button>
          }
          icon={<CalendarRange className="h-6 w-6" />}
        />
      )}

      {visibleEvents.length > 0 && (
        <div className="space-y-3">
          {groups.map((group) => {
            const event = group.focusEvent;
            const seriesInfo = group.seriesGroup ?? event.series;
            const expanded = expandedGroups.has(group.key);
            const dateLabel =
              group.isSeries && group.upcomingCount > 0
                ? t("events.nextOccurrence")
                : group.isSeries
                  ? t("events.lastOccurrence")
                  : null;

            return (
              <Card key={group.key}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {!event.primary_stat && <Badge variant="outline">{t("organizer.general")}</Badge>}
                      <Badge variant={event.status === "completed" ? "muted" : "success"}>
                        {event.status === "completed" ? t("events.completed") : t("organizer.published")}
                      </Badge>
                      {seriesInfo && hasRepeatPattern(seriesInfo.rrule) && (
                        <Badge variant="muted" className="gap-1">
                          <Repeat className="h-3 w-3" /> {describeRecurrence(seriesInfo.rrule)}
                        </Badge>
                      )}
                      {group.isSeries && (
                        <Badge variant="outline">
                          {t("events.occurrenceCount", { count: group.totalCount })}
                        </Badge>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-semibold">{event.title}</h3>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Clock3 className="h-3.5 w-3.5" />
                        {dateLabel && <span className="font-medium text-foreground/80">{dateLabel}</span>}
                        {formatRange(event.starts_at, event.ends_at)}
                      </span>
                      {event.location && (
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" /> {event.location}
                        </span>
                      )}
                    </p>
                    {adventure && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {event.primary_stat ? (
                          <>
                            <StatChip stat={event.primary_stat} showName />
                            {event.secondary_stat && <StatChip stat={event.secondary_stat} showName />}
                          </>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">{t("organizer.allRoundStats")}</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {group.isSeries && (
                      <Button size="sm" variant="ghost" onClick={() => toggleGroup(group.key)}>
                        {expanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        {expanded
                          ? t("organizer.hideOccurrences")
                          : t("organizer.showOccurrences", { count: group.totalCount })}
                      </Button>
                    )}
                    <EventShare eventId={event.id} title={event.title} startsAt={event.starts_at} />
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/organizer/participants/${event.id}`}>
                        <Users className="h-3.5 w-3.5" /> {t("organizer.participants")}
                      </Link>
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(event)}>
                      <Pencil className="h-3.5 w-3.5" /> {t("organizer.edit")}
                    </Button>
                    {new Date(event.starts_at).getTime() > Date.now() && (
                      <Button size="sm" variant="ghost" onClick={() => setDeleting(event)}>
                        <Trash2 className="h-3.5 w-3.5" /> {t("organizer.deleteEvent")}
                      </Button>
                    )}
                    {isAdmin && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-700 hover:bg-red-500/10 hover:text-red-800 dark:text-red-300 dark:hover:text-red-200"
                        onClick={() => setPurging(event)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> {t("organizer.deletePermanently")}
                      </Button>
                    )}
                  </div>
                </CardContent>
                {expanded && group.isSeries && (
                  <CardContent className="space-y-2 border-t border-border/70 p-4 pt-3 sm:p-5 sm:pt-3">
                    {group.events.map((occurrence) => (
                      <div
                        key={occurrence.id}
                        className="flex flex-col gap-2 rounded-xl border border-border/70 bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                            <span>{formatRange(occurrence.starts_at, occurrence.ends_at)}</span>
                            <Badge variant={occurrence.status === "completed" ? "muted" : "success"}>
                              {occurrence.status === "completed"
                                ? t("events.completed")
                                : t("organizer.published")}
                            </Badge>
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {occurrence.title}
                            {occurrence.location ? ` · ${occurrence.location}` : ""}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <EventShare
                            eventId={occurrence.id}
                            title={occurrence.title}
                            startsAt={occurrence.starts_at}
                          />
                          <Button asChild size="sm" variant="outline">
                            <Link to={`/organizer/participants/${occurrence.id}`}>
                              <Users className="h-3.5 w-3.5" /> {t("organizer.participants")}
                            </Link>
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditing(occurrence)}>
                            <Pencil className="h-3.5 w-3.5" /> {t("organizer.edit")}
                          </Button>
                          {new Date(occurrence.starts_at).getTime() > Date.now() && (
                            <Button size="sm" variant="ghost" onClick={() => setDeleting(occurrence)}>
                              <Trash2 className="h-3.5 w-3.5" /> {t("organizer.deleteEvent")}
                            </Button>
                          )}
                          {isAdmin && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-700 hover:bg-red-500/10 hover:text-red-800 dark:text-red-300 dark:hover:text-red-200"
                              onClick={() => setPurging(occurrence)}
                            >
                              <Trash2 className="h-3.5 w-3.5" /> {t("organizer.deletePermanently")}
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <QuickEventDialog
        open={quickOpen}
        onOpenChange={setQuickOpen}
        seasonId={season.id}
        onCreated={async () => {
          await mutate();
          setQuickOpen(false);
        }}
      />

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setCreateWindow(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("organizer.createEventTitle")}</DialogTitle>
            <DialogDescription>
              {t("organizer.createEventDescription")}
            </DialogDescription>
          </DialogHeader>
          {createWindow && (
            <EventForm
              mode="create"
              season={season}
              timeZone={timeZone}
              initial={{
                title: "",
                description: "",
                location: "",
                primaryStat: "none",
                secondaryStat: "none",
                start: createWindow.start,
                end: createWindow.end,
                recurrence: defaultRecurrence(createWindow.start, timeZone),
              }}
              submitLabel={t("organizer.createEvent")}
              onSubmit={async (submission) => {
                const { values, occurrenceStarts, rrule, durationMinutes } = submission;
                const primaryStat = values.primaryStat === "none" ? null : values.primaryStat;
                const secondaryStat = values.secondaryStat === "none" ? null : values.secondaryStat;
                if (values.recurrence.frequency === "none") {
                  await createEvent({
                    seasonId: season.id,
                    primaryStat,
                    secondaryStat,
                    title: values.title,
                    description: values.description,
                    location: values.location,
                    startsAt: new Date(values.start).toISOString(),
                    endsAt: new Date(values.end).toISOString(),
                  });
                  toast.success(t("organizer.eventCreated"));
                } else {
                  await createEventSeries({
                    seasonId: season.id,
                    primaryStat,
                    secondaryStat,
                    title: values.title,
                    description: values.description,
                    location: values.location,
                    timeZone,
                    rrule,
                    durationMinutes,
                    occurrenceStarts,
                  });
                  toast.success(t("organizer.recurringCreated"), {
                    description: t("organizer.recurringCreatedBody", {
                      count: occurrenceStarts.length,
                      timeZone,
                    }),
                  });
                }
                await mutate();
                setCreateOpen(false);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("organizer.editEventTitle")}</DialogTitle>
            <DialogDescription>
              {editing?.series_id
                ? t("organizer.editSeriesDescription")
                : t("organizer.editSingleDescription")}
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <EventForm
              key={editing.id}
              mode="edit"
              season={season}
              timeZone={editingTimeZone}
              series={editing.series_id ? editing.series : null}
              initial={{
                title: editing.title,
                description: editing.description ?? "",
                location: editing.location ?? "",
                primaryStat: editing.primary_stat ?? "none",
                secondaryStat: editing.secondary_stat ?? "none",
                start: toLocalInput(editing.starts_at),
                end: toLocalInput(editing.ends_at),
                status: editing.status,
                recurrence: editing.series
                  ? parseRecurrence(
                      editing.series.rrule,
                      editing.series_starts_at ?? editing.starts_at,
                      editingTimeZone,
                    )
                  : defaultRecurrence(editing.starts_at, editingTimeZone),
              }}
              submitLabel={t("organizer.saveEvent")}
              onSubmit={async (submission, scope) => {
                const { values, occurrenceStarts, rrule, durationMinutes } = submission;
                const primaryStat = values.primaryStat === "none" ? null : values.primaryStat;
                const secondaryStat = values.secondaryStat === "none" ? null : values.secondaryStat;
                const startsAt = new Date(values.start).toISOString();
                const endsAt = new Date(values.end).toISOString();

                if (!editing.series_id || scope === "this") {
                  await updateEvent(editing.id, {
                    title: values.title,
                    description: values.description || null,
                    location: values.location || null,
                    primaryStat,
                    secondaryStat,
                    startsAt,
                    endsAt,
                    status: values.status,
                    ...(editing.series_id ? { seriesId: null, seriesStartsAt: null } : {}),
                  });
                  toast.success(editing.series_id ? t("organizer.occurrenceUpdated") : t("organizer.eventUpdated"));
                } else {
                  if (scope !== "following" && scope !== "all") {
                    throw new Error(t("organizer.chooseScope"));
                  }
                  const originalStart = new Date(
                    editing.series_starts_at ?? editing.starts_at,
                  ).toISOString();
                  const cutoff =
                    scope === "following"
                      ? new Date(
                          Math.max(new Date(originalStart).getTime(), Date.now()),
                        ).toISOString()
                      : new Date().toISOString();
                  const futureStarts = occurrenceStarts.filter(
                    (start) => new Date(start).getTime() >= new Date(cutoff).getTime(),
                  );
                  if (futureStarts.length === 0) {
                    throw new Error(t("organizer.noFutureOccurrences"));
                  }
                  await reviseEventSeries(editing.series_id, {
                    mode: scope,
                    cutoff,
                    primaryStat,
                    secondaryStat,
                    title: values.title,
                    description: values.description,
                    location: values.location,
                    timeZone: editingTimeZone,
                    rrule,
                    durationMinutes,
                    occurrenceStarts: futureStarts,
                  });
                  toast.success(
                    scope === "following"
                      ? t("organizer.followingUpdated")
                      : t("organizer.futureUpdated"),
                  );
                }

                await mutate();
                setEditing(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleting?.series_id ? t("organizer.deleteRecurringTitle") : t("organizer.deleteEventTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.series_id
                ? t("organizer.deleteRecurringDescription")
                : t("organizer.deleteEventDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-wrap">
            <AlertDialogCancel disabled={deleteSaving}>{t("common.cancel")}</AlertDialogCancel>
            {deleting?.series_id ? (
              <>
                <AlertDialogAction
                  disabled={deleteSaving}
                  onClick={(event) => {
                    event.preventDefault();
                    void saveDelete("this");
                  }}
                >
                  {t("organizer.thisEvent")}
                </AlertDialogAction>
                <AlertDialogAction
                  disabled={deleteSaving}
                  onClick={(event) => {
                    event.preventDefault();
                    void saveDelete("following");
                  }}
                >
                  {t("organizer.thisAndFollowing")}
                </AlertDialogAction>
                <AlertDialogAction
                  disabled={deleteSaving}
                  onClick={(event) => {
                    event.preventDefault();
                    void saveDelete("all");
                  }}
                >
                  {t("organizer.allFutureEvents")}
                </AlertDialogAction>
              </>
            ) : (
              <AlertDialogAction
                disabled={deleteSaving}
                onClick={(event) => {
                  event.preventDefault();
                  void saveDelete("this");
                }}
              >
                {t("organizer.deleteEvent")}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={Boolean(purging)} onOpenChange={(open) => !open && setPurging(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {purging?.series_group_id
                ? t("organizer.deletePermanentlySeriesTitle")
                : t("organizer.deletePermanentlyTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {purging?.series_group_id
                ? t("organizer.deletePermanentlySeriesDescription")
                : t("organizer.deletePermanentlyDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={purgeSaving}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={purgeSaving}
              className="bg-red-500 text-white hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={(event) => {
                event.preventDefault();
                void purgeEvent();
              }}
            >
              {t("organizer.deletePermanentlyConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function QuickEventDialog({
  open,
  onOpenChange,
  seasonId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  seasonId: string;
  onCreated: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultQuickDate);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (!title.trim()) return setError(t("organizer.giveTitle"));
    if (!date) return setError(t("organizer.chooseDate"));
    setSaving(true);
    try {
      const window = quickEventWindow(date);
      await createEvent({
        seasonId,
        primaryStat: null,
        secondaryStat: null,
        title: title.trim(),
        startsAt: window.start,
        endsAt: window.end,
      });
      await onCreated();
      setTitle("");
      toast.success(t("organizer.quickCreated"), {
        description: t("organizer.quickCreatedBody"),
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("organizer.createFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-600 dark:text-amber-300" /> {t("organizer.quickEventTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("organizer.quickEventDescription")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="quick-title">{t("organizer.quickTitle")}</Label>
            <Input
              id="quick-title"
              value={title}
              maxLength={100}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("organizer.quickPlaceholder")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quick-date">{t("organizer.date")}</Label>
            <DateTimePicker
              id="quick-date"
              mode="date"
              value={date}
              onChange={setDate}
            />
          </div>
          {error && <p className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="gold" onClick={() => void submit()} disabled={saving}>
            <CheckCircle2 className="h-4 w-4" /> {saving ? t("organizer.creating") : t("organizer.createQuick")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface EventFormValues {
  title: string;
  description: string;
  location: string;
  primaryStat: StatCode | "none";
  secondaryStat: StatCode | "none";
  start: string;
  end: string;
  status: "published" | "completed";
  recurrence: RecurrenceSettings;
}

interface EventSubmission {
  values: EventFormValues;
  occurrenceStarts: string[];
  rrule: string;
  durationMinutes: number;
}

function EventForm({
  mode,
  season,
  timeZone,
  series,
  initial,
  submitLabel,
  onSubmit,
}: {
  mode: "create" | "edit";
  season: Season;
  timeZone: string;
  series?: EventSeries | null;
  initial: Omit<EventFormValues, "status" | "recurrence"> & {
    status?: "published" | "completed";
    recurrence?: RecurrenceSettings;
  };
  submitLabel: string;
  onSubmit: (submission: EventSubmission, scope?: RecurrenceScope) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState<EventFormValues>({
    ...initial,
    status: initial.status ?? "published",
    recurrence:
      initial.recurrence ?? defaultRecurrence(initial.start, timeZone),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<EventFormValues | null>(null);
  const recurrenceEnabled = mode === "create" || Boolean(series);
  const statError =
    values.secondaryStat !== "none" && values.primaryStat === "none"
      ? t("organizer.choosePrimaryFirst")
      : null;
  const previewProfile = eventStatProfile({
    primary_stat: values.primaryStat === "none" ? null : values.primaryStat,
    secondary_stat: values.secondaryStat === "none" ? null : values.secondaryStat,
  });
  const preview = computeStatDelta(10, previewProfile);

  function validateBasics() {
    if (!values.title.trim()) throw new Error(t("organizer.giveTitle"));
    if (statError) throw new Error(statError);
    const start = new Date(values.start);
    const end = new Date(values.end);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new Error(t("organizer.validTimes"));
    }
    if (end <= start) {
      throw new Error(t("organizer.endAfterStartTime"));
    }
  }

  function buildSubmission(requireRecurrence: boolean): EventSubmission {
    validateBasics();
    const startsAt = new Date(values.start).toISOString();
    const endsAt = new Date(values.end).toISOString();
    const durationMinutes = Math.max(
      1,
      Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60_000),
    );

    if (!requireRecurrence) {
      return { values, occurrenceStarts: [startsAt], rrule: "", durationMinutes };
    }

    const expanded = expandRecurrence({
      settings: values.recurrence,
      start: startsAt,
      end: endsAt,
      season,
      timeZone,
    });
    const rrule =
      values.recurrence.frequency === "none" && series
        ? buildRRule(
            { ...values.recurrence, frequency: "daily", ends: "count", count: 1 },
            startsAt,
            timeZone,
          )
        : expanded.rrule;
    return { values, occurrenceStarts: expanded.starts, rrule, durationMinutes };
  }

  async function save(submission: EventSubmission, scope?: RecurrenceScope) {
    setSaving(true);
    setError(null);
    try {
      await onSubmit(submission, scope);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("organizer.saveFailedEvent"));
    } finally {
      setSaving(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      validateBasics();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("organizer.saveFailedEvent"));
      return;
    }
    if (series) {
      setPendingValues(values);
      setScopeOpen(true);
      return;
    }
    let submission: EventSubmission;
    try {
      submission = buildSubmission(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("organizer.saveFailedEvent"));
      return;
    }
    await save(submission);
  }

  async function chooseScope(scope: RecurrenceScope) {
    setScopeOpen(false);
    if (!pendingValues) return;
    try {
      await save(buildSubmission(scope !== "this"), scope);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("organizer.saveFailedEvent"));
    } finally {
      setPendingValues(null);
    }
  }

  function setPrimary(value: StatCode | "none") {
    setValues((current) => ({
      ...current,
      primaryStat: value,
      secondaryStat:
        value !== "none" && current.secondaryStat === value ? "none" : current.secondaryStat,
    }));
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="event-title">{t("organizer.eventTitle")}</Label>
        <Input
          id="event-title"
          value={values.title}
          maxLength={100}
          onChange={(event) => setValues({ ...values, title: event.target.value })}
          placeholder={t("organizer.eventTitlePlaceholder")}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>{t("organizer.primaryStat")}</Label>
          <Select value={values.primaryStat} onValueChange={(value) => setPrimary(value as StatCode | "none")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("organizer.noneGeneral")}</SelectItem>
              {STAT_KEYS.map((stat) => (
                <SelectItem key={stat} value={stat}>
                  {statName(stat)} ({statShort(stat)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t("organizer.secondaryStat")}</Label>
          <Select
            value={values.secondaryStat}
            onValueChange={(value) =>
              setValues({ ...values, secondaryStat: value as StatCode | "none" })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("organizer.none")}</SelectItem>
              {STAT_KEYS.filter((stat) => stat !== values.primaryStat).map((stat) => (
                <SelectItem key={stat} value={stat}>
                  {statName(stat)} ({statShort(stat)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {statError && <p className="text-sm text-red-700 dark:text-red-300">{statError}</p>}
      <p className="text-xs text-muted-foreground">
        {t("organizer.previewAt10")}{" "}
        {Object.entries(preview).length === 0 ? (
          <span>{t("organizer.noStatGrowth")}</span>
        ) : (
          Object.entries(preview).map(([stat, value]) => (
            <span key={stat} className="mr-2 font-mono text-foreground">
              {statShort(stat as StatCode)} +{Number(value).toFixed(2)}
            </span>
          ))
        )}
        {values.primaryStat === "none" && <span className="ml-2">{t("organizer.generalSplit")}</span>}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="event-start">{t("organizer.eventStart")}</Label>
          <DateTimePicker
            id="event-start"
            value={values.start}
            onChange={(start) => setValues({ ...values, start })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="event-end">{t("organizer.eventEnd")}</Label>
          <DateTimePicker
            id="event-end"
            value={values.end}
            onChange={(end) => setValues({ ...values, end })}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="event-location">{t("organizer.location")}</Label>
        <Input
          id="event-location"
          value={values.location}
          onChange={(event) => setValues({ ...values, location: event.target.value })}
          placeholder={t("organizer.locationPlaceholder")}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="event-description">{t("organizer.description")}</Label>
        <Textarea
          id="event-description"
          value={values.description}
          onChange={(event) => setValues({ ...values, description: event.target.value })}
          placeholder={t("organizer.descriptionPlaceholder")}
        />
      </div>
      {recurrenceEnabled && (
        <RecurrenceFields
          settings={values.recurrence}
          onChange={(recurrence) => setValues({ ...values, recurrence })}
          start={values.start}
          end={values.end}
          season={season}
          timeZone={timeZone}
          series={series}
        />
      )}
      {initial.status !== undefined && (
        <div className="space-y-1.5">
          <Label>{t("organizer.status")}</Label>
          <Select
            value={values.status}
            onValueChange={(value) => setValues({ ...values, status: value as "published" | "completed" })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="published">{t("organizer.published")}</SelectItem>
              <SelectItem value="completed">{t("organizer.completed")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
      {error && <p className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <DialogFooter>
        <Button type="submit" variant="gold" disabled={saving}>
          <CheckCircle2 className="h-4 w-4" /> {saving ? t("organizer.saving") : submitLabel}
        </Button>
      </DialogFooter>

      <AlertDialog open={scopeOpen} onOpenChange={setScopeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("organizer.scopeDialogTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("organizer.scopeDialogDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-wrap">
            <AlertDialogCancel disabled={saving}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                void chooseScope("this");
              }}
            >
              {t("organizer.thisEvent")}
            </AlertDialogAction>
            <AlertDialogAction
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                void chooseScope("following");
              }}
            >
              {t("organizer.thisAndFollowing")}
            </AlertDialogAction>
            <AlertDialogAction
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                void chooseScope("all");
              }}
            >
              {t("organizer.allFutureEvents")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

function RecurrenceFields({
  settings,
  onChange,
  start,
  end,
  season,
  timeZone,
  series,
}: {
  settings: RecurrenceSettings;
  onChange: (settings: RecurrenceSettings) => void;
  start: string;
  end: string;
  season: Season;
  timeZone: string;
  series?: EventSeries | null;
}) {
  const { t } = useTranslation();
  const weekdayShortLabels = WEEKDAY_KEYS.map((key) =>
    t(`recurrence.weekdayShort.${key}` as never),
  );
  const weekdayLongLabels = WEEKDAY_LONG_KEYS.map((key) =>
    t(`recurrence.weekdayLong.${key}` as never),
  );
  let preview: ReturnType<typeof expandRecurrence> | null = null;
  let previewError: string | null = null;
  try {
    preview = expandRecurrence({
      settings,
      start: new Date(start).toISOString(),
      end: new Date(end).toISOString(),
      season,
      timeZone,
    });
  } catch (cause) {
    previewError = cause instanceof Error ? cause.message : t("organizer.previewFailed");
  }

  function setFrequency(frequency: RecurrenceSettings["frequency"]) {
    let base = settings;
    try {
      base = defaultRecurrence(new Date(start), timeZone);
    } catch {
      // Keep the current settings while the start date is incomplete.
    }
    onChange({
      ...settings,
      frequency,
      weekdays: settings.weekdays.length ? settings.weekdays : base.weekdays,
      monthlyDay: settings.monthlyDay || base.monthlyDay,
      monthlyWeekday: settings.monthlyWeekday,
      monthlyOrdinal: settings.monthlyOrdinal || base.monthlyOrdinal,
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-border/70 bg-muted/40 p-3">
      <div className="flex items-center gap-2">
        <Repeat className="h-4 w-4 text-amber-600 dark:text-amber-300" />
        <p className="text-sm font-medium">{t("organizer.repeat")}</p>
      </div>
      <div className="space-y-1.5">
        <Label>{t("organizer.frequency")}</Label>
        <Select value={settings.frequency} onValueChange={(value) => setFrequency(value as RecurrenceSettings["frequency"])}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">{t("organizer.doesNotRepeat")}</SelectItem>
            <SelectItem value="daily">{t("organizer.daily")}</SelectItem>
            <SelectItem value="weekly">{t("organizer.weekly")}</SelectItem>
            <SelectItem value="monthly">{t("organizer.monthly")}</SelectItem>
            <SelectItem value="yearly">{t("organizer.yearly")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.frequency !== "none" && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="repeat-interval">
              {settings.frequency === "daily"
                ? t("organizer.everyDays", { count: settings.interval || 1 })
                : settings.frequency === "weekly"
                  ? t("organizer.everyWeeks", { count: settings.interval || 1 })
                  : settings.frequency === "monthly"
                    ? t("organizer.everyMonths", { count: settings.interval || 1 })
                    : t("organizer.everyYears", { count: settings.interval || 1 })}
            </Label>
            <Input
              id="repeat-interval"
              type="number"
              min={1}
              max={99}
              value={settings.interval}
              onChange={(event) =>
                onChange({ ...settings, interval: Math.max(1, Number(event.target.value) || 1) })
              }
            />
          </div>

          {settings.frequency === "weekly" && (
            <div className="space-y-1.5">
              <Label>{t("organizer.days")}</Label>
              <div className="flex flex-wrap gap-1.5">
                {weekdayShortLabels.map((label, index) => {
                  const active = settings.weekdays.includes(index);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...settings,
                          weekdays: active
                            ? settings.weekdays.filter((day) => day !== index)
                            : [...settings.weekdays, index].sort((a, b) => a - b),
                        })
                      }
                      className={cn(
                        "rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                        active
                          ? "border-amber-400/40 bg-amber-400/15 text-amber-800 dark:border-amber-300/40 dark:bg-amber-300/15 dark:text-amber-100"
                          : "border-border bg-muted/40 text-muted-foreground hover:bg-muted/60",
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {settings.frequency === "monthly" && (
            <div className="space-y-2">
              <Label>{t("organizer.monthlyPattern")}</Label>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    checked={settings.monthlyMode === "day"}
                    onChange={() => onChange({ ...settings, monthlyMode: "day" })}
                  />
                  {t("organizer.onDay")}
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    checked={settings.monthlyMode === "weekday"}
                    onChange={() => onChange({ ...settings, monthlyMode: "weekday" })}
                  />
                  {t("organizer.onThe")}
                </label>
              </div>
              {settings.monthlyMode === "day" ? (
                <Input
                  type="number"
                  min={1}
                  max={31}
                  value={settings.monthlyDay}
                  onChange={(event) =>
                    onChange({
                      ...settings,
                      monthlyDay: Math.max(1, Math.min(31, Number(event.target.value) || 1)),
                    })
                  }
                />
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    value={String(settings.monthlyOrdinal)}
                    onValueChange={(value) =>
                      onChange({ ...settings, monthlyOrdinal: Number(value) })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">{t("organizer.first")}</SelectItem>
                      <SelectItem value="2">{t("organizer.second")}</SelectItem>
                      <SelectItem value="3">{t("organizer.third")}</SelectItem>
                      <SelectItem value="4">{t("organizer.fourth")}</SelectItem>
                      <SelectItem value="-1">{t("organizer.last")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={String(settings.monthlyWeekday)}
                    onValueChange={(value) =>
                      onChange({ ...settings, monthlyWeekday: Number(value) })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {weekdayLongLabels.map((label, index) => (
                        <SelectItem key={label} value={String(index)}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label>{t("organizer.ends")}</Label>
            <Select
              value={settings.ends}
              onValueChange={(value) => onChange({ ...settings, ends: value as RecurrenceSettings["ends"] })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="never">{t("organizer.endsAtSeason")}</SelectItem>
                <SelectItem value="until">{t("organizer.endsOnDate")}</SelectItem>
                <SelectItem value="count">{t("organizer.endsAfterCount")}</SelectItem>
              </SelectContent>
            </Select>
            {settings.ends === "until" && (
              <DateTimePicker
                mode="date"
                ariaLabel={t("organizer.repeatEndDate")}
                value={settings.until}
                onChange={(until) => onChange({ ...settings, until })}
              />
            )}
            {settings.ends === "count" && (
              <Input
                type="number"
                min={1}
                max={200}
                value={settings.count}
                onChange={(event) =>
                  onChange({ ...settings, count: Math.max(1, Number(event.target.value) || 1) })
                }
              />
            )}
          </div>

          <div className="rounded-lg border border-border/70 bg-muted/40 p-2 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">{describeRecurrence(settings)}</p>
            {previewError ? (
              <p className="mt-1 text-red-700 dark:text-red-300">{previewError}</p>
            ) : preview ? (
              <>
                <p className="mt-1">
                  {preview.total === 1
                    ? t("organizer.occurrence", { count: preview.total, timeZone })
                    : t("organizer.occurrences", { count: preview.total, timeZone })}
                </p>
                {preview.starts.length > 0 && (
                  <p className="mt-1 line-clamp-2">
                    {preview.starts.slice(0, 3).map((value) => formatDateTime(value)).join(" · ")}
                    {preview.starts.length > 3 ? " …" : ""}
                  </p>
                )}
                {preview.truncated && (
                  <p className="mt-1 text-amber-700 dark:text-amber-300">
                    {t("organizer.truncated")}
                  </p>
                )}
              </>
            ) : null}
          </div>
        </>
      )}

      {settings.frequency === "none" && series && (
        <p className="text-xs text-muted-foreground">
          {t("organizer.seriesKeepFirst")}
        </p>
      )}
      {series && settings.frequency !== "none" && (
        <p className="text-xs text-muted-foreground">
          {t("organizer.seriesPatternNote")}
        </p>
      )}
      {settings.frequency === "none" && !series && (
        <p className="text-xs text-muted-foreground">
          {t("organizer.singleNote")}
        </p>
      )}
    </div>
  );
}
