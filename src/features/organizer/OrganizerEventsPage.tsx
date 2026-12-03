import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  CalendarPlus,
  CalendarRange,
  CheckCircle2,
  Clock3,
  MapPin,
  Pencil,
  Repeat,
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { DateTimePicker } from "@/components/DateTimePicker";
import { EventShare } from "@/features/events/EventShare";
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
  reviseEventSeries,
  updateEvent,
  useCurrentSeason,
  useEvents,
  useSeasons,
  useSettings,
} from "@/lib/api";
import { formatDateTime, formatRange } from "@/lib/format";
import { STAT_KEYS, STAT_META, computeStatDelta, eventStatProfile } from "@/lib/scoring";
import {
  COMMUNITY_TIME_ZONE_FALLBACK,
  WEEKDAY_LABELS,
  WEEKDAY_LONG_LABELS,
  buildRRule,
  defaultRecurrence,
  describeRecurrence,
  expandRecurrence,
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

function defaultWindow(): { start: string; end: string } {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(18, 0, 0, 0);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  return { start: toLocalInput(start), end: toLocalInput(end) };
}

function defaultQuickDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function quickWindow(dateValue: string): { start: string; end: string } {
  const start = new Date(`${dateValue}T18:00:00`);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

function recurrenceLabel(series: EventSeries | null | undefined): string {
  if (!series) return "Recurring";
  return describeRecurrence(series.rrule);
}

export function OrganizerEventsPage() {
  const adventure = useAdventureMode();
  const { data: currentSeason, isLoading: seasonLoading, mutate: refreshSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const { data: settings } = useSettings();
  const season = currentSeason ?? seasons?.find((item) => item.status === "active") ?? null;
  const { data: events, error, isLoading, mutate } = useEvents(season?.id);
  const initialWindow = useMemo(defaultWindow, []);
  const timeZone = settings?.time_zone ?? COMMUNITY_TIME_ZONE_FALLBACK;
  const [createOpen, setCreateOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [editing, setEditing] = useState<EventWithRelations | null>(null);
  const [deleting, setDeleting] = useState<EventWithRelations | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const editingTimeZone = editing?.series?.time_zone ?? timeZone;

  if (seasonLoading) return <FullPageSpinner label="Loading events" />;

  if (!season) {
    return (
      <ErrorState
        title="Season is not ready"
        message="No active season is available yet. Seasons start automatically within five minutes; retry shortly."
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
      toast.success(count === 1 ? "Event deleted" : `${count} events deleted`, {
        description: "Past events and their points are kept.",
      });
      setDeleting(null);
    } catch (cause) {
      toast.error("Could not delete the event", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setDeleteSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${season.label} · ${season.name}`}
        title="Events"
        description="A 12-week season works best with roughly one event per week. Set primary and secondary stats for a focused profile, or leave both unset for General all-round stats."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setQuickOpen(true)} disabled={season.status !== "active"}>
              <Zap className="h-4 w-4" /> Quick event
            </Button>
            <Button variant="gold" onClick={() => setCreateOpen(true)} disabled={season.status !== "active"}>
              <CalendarPlus className="h-4 w-4" /> New event
            </Button>
          </div>
        }
      />

      {error && <ErrorState message={error.message} onRetry={() => void mutate()} />}
      {isLoading && !events && <FullPageSpinner label="Loading events" />}

      {events && events.length === 0 && (
        <EmptyState
          title="No events yet"
          description="Quickly add a title and date, then fill in details later. Aim for one event per week across the 12-week season."
          action={
            <Button variant="gold" onClick={() => setQuickOpen(true)}>
              <Zap className="h-4 w-4" /> Create a quick event
            </Button>
          }
          icon={<CalendarRange className="h-6 w-6" />}
        />
      )}

      {events && events.length > 0 && (
        <div className="space-y-3">
          {events.map((event) => (
            <Card key={event.id}>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {!event.primary_stat && <Badge variant="outline">General</Badge>}
                    <Badge variant={event.status === "completed" ? "muted" : "success"}>
                      {event.status === "completed" ? "Completed" : "Published"}
                    </Badge>
                    {event.series_id && recurrenceLabel(event.series) !== "Does not repeat" && (
                      <Badge variant="muted" className="gap-1">
                        <Repeat className="h-3 w-3" /> {recurrenceLabel(event.series)}
                      </Badge>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-semibold">{event.title}</h3>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Clock3 className="h-3.5 w-3.5" /> {formatRange(event.starts_at, event.ends_at)}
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
                        <span className="text-[11px] text-muted-foreground">General · all-round stats</span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <EventShare eventId={event.id} title={event.title} startsAt={event.starts_at} />
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/organizer/participants/${event.id}`}>
                      <Users className="h-3.5 w-3.5" /> Participants
                    </Link>
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(event)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  {new Date(event.starts_at).getTime() > Date.now() && (
                    <Button size="sm" variant="ghost" onClick={() => setDeleting(event)}>
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create an event</DialogTitle>
            <DialogDescription>
              Set a primary stat for focused growth, optionally add a secondary for a 60/40 split, or
              leave both unset for General all-round stats. The base award is always 10 points.
            </DialogDescription>
          </DialogHeader>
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
              start: initialWindow.start,
              end: initialWindow.end,
              recurrence: defaultRecurrence(initialWindow.start, timeZone),
            }}
            submitLabel="Create event"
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
                toast.success("Event created");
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
                toast.success("Recurring events created", {
                  description: `${occurrenceStarts.length} occurrence${occurrenceStarts.length === 1 ? "" : "s"} in ${timeZone}.`,
                });
              }
              await mutate();
              setCreateOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit event</DialogTitle>
            <DialogDescription>
              {editing?.series_id
                ? "Choose whether to change this occurrence, this and following, or all future occurrences. Past events are never changed."
                : "Changing the stat profile changes future joins. Existing awards keep the profile they were recorded with until corrected."}
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <EventForm
              key={editing.id}
              mode="edit"
              season={season}
              timeZone={editingTimeZone}
              series={editing.series}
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
              submitLabel="Save event"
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
                  toast.success(editing.series_id ? "Occurrence updated" : "Event updated");
                } else {
                  if (scope !== "following" && scope !== "all") {
                    throw new Error("Choose how far this recurring edit should apply.");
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
                    throw new Error("This change has no future occurrences inside the season.");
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
                      ? "This and following events updated"
                      : "Future recurring events updated",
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
              {deleting?.series_id ? "Delete recurring events" : "Delete event"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.series_id
                ? "Choose which future occurrences to remove. Past events and their points are kept."
                : "This removes the event. Past events cannot be deleted."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-wrap">
            <AlertDialogCancel disabled={deleteSaving}>Cancel</AlertDialogCancel>
            {deleting?.series_id ? (
              <>
                <AlertDialogAction
                  disabled={deleteSaving}
                  onClick={(event) => {
                    event.preventDefault();
                    void saveDelete("this");
                  }}
                >
                  This event
                </AlertDialogAction>
                <AlertDialogAction
                  disabled={deleteSaving}
                  onClick={(event) => {
                    event.preventDefault();
                    void saveDelete("following");
                  }}
                >
                  This and following
                </AlertDialogAction>
                <AlertDialogAction
                  disabled={deleteSaving}
                  onClick={(event) => {
                    event.preventDefault();
                    void saveDelete("all");
                  }}
                >
                  All future events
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
                Delete event
              </AlertDialogAction>
            )}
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
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultQuickDate);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (!title.trim()) return setError("Give the event a title.");
    if (!date) return setError("Choose a date.");
    setSaving(true);
    try {
      const window = quickWindow(date);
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
      toast.success("Quick event created", {
        description: "Starts at 6:00 PM for 3 hours. Add stats or edit details later.",
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the event.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-300" /> Quick event
          </DialogTitle>
          <DialogDescription>
            Title and date are all you need. Starts at 6:00 PM for 3 hours; add stats or edit
            details later.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="quick-title">Title</Label>
            <Input
              id="quick-title"
              value={title}
              maxLength={100}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Weeknight meetup"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quick-date">Date</Label>
            <DateTimePicker
              id="quick-date"
              mode="date"
              value={date}
              onChange={setDate}
            />
          </div>
          {error && <p className="text-sm text-red-300">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="gold" onClick={() => void submit()} disabled={saving}>
            <CheckCircle2 className="h-4 w-4" /> {saving ? "Creating" : "Create quick event"}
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
      ? "Choose a primary stat before setting a secondary."
      : null;
  const previewProfile = eventStatProfile({
    primary_stat: values.primaryStat === "none" ? null : values.primaryStat,
    secondary_stat: values.secondaryStat === "none" ? null : values.secondaryStat,
  });
  const preview = computeStatDelta(10, previewProfile);

  function validateBasics() {
    if (!values.title.trim()) throw new Error("Give the event a title.");
    if (statError) throw new Error(statError);
    const start = new Date(values.start);
    const end = new Date(values.end);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new Error("Choose a valid start and end time.");
    }
    if (end <= start) {
      throw new Error("The end time must be after the start.");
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
      setError(cause instanceof Error ? cause.message : "Could not save the event.");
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
      setError(cause instanceof Error ? cause.message : "Could not save the event.");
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
      setError(cause instanceof Error ? cause.message : "Could not save the event.");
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
      setError(cause instanceof Error ? cause.message : "Could not save the event.");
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
        <Label htmlFor="event-title">Title</Label>
        <Input
          id="event-title"
          value={values.title}
          maxLength={100}
          onChange={(event) => setValues({ ...values, title: event.target.value })}
          placeholder="Opening social"
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Primary stat</Label>
          <Select value={values.primaryStat} onValueChange={(value) => setPrimary(value as StatCode | "none")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None · General all-round</SelectItem>
              {STAT_KEYS.map((stat) => (
                <SelectItem key={stat} value={stat}>
                  {STAT_META[stat].name} ({STAT_META[stat].short})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Secondary stat</Label>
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
              <SelectItem value="none">None</SelectItem>
              {STAT_KEYS.filter((stat) => stat !== values.primaryStat).map((stat) => (
                <SelectItem key={stat} value={stat}>
                  {STAT_META[stat].name} ({STAT_META[stat].short})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {statError && <p className="text-sm text-red-300">{statError}</p>}
      <p className="text-xs text-muted-foreground">
        Preview at 10 points:{" "}
        {Object.entries(preview).length === 0 ? (
          <span>no stat growth</span>
        ) : (
          Object.entries(preview).map(([stat, value]) => (
            <span key={stat} className="mr-2 font-mono text-foreground">
              {stat.toUpperCase()} +{Number(value).toFixed(2)}
            </span>
          ))
        )}
        {values.primaryStat === "none" && <span className="ml-2">General events split evenly.</span>}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="event-start">Starts</Label>
          <DateTimePicker
            id="event-start"
            value={values.start}
            onChange={(start) => setValues({ ...values, start })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="event-end">Ends</Label>
          <DateTimePicker
            id="event-end"
            value={values.end}
            onChange={(end) => setValues({ ...values, end })}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="event-location">Location</Label>
        <Input
          id="event-location"
          value={values.location}
          onChange={(event) => setValues({ ...values, location: event.target.value })}
          placeholder="Community hall"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="event-description">Description</Label>
        <Textarea
          id="event-description"
          value={values.description}
          onChange={(event) => setValues({ ...values, description: event.target.value })}
          placeholder="What should a newcomer expect?"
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
          <Label>Status</Label>
          <Select
            value={values.status}
            onValueChange={(value) => setValues({ ...values, status: value as "published" | "completed" })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
      {error && <p className="text-sm text-red-300">{error}</p>}
      <DialogFooter>
        <Button type="submit" variant="gold" disabled={saving}>
          <CheckCircle2 className="h-4 w-4" /> {saving ? "Saving" : submitLabel}
        </Button>
      </DialogFooter>

      <AlertDialog open={scopeOpen} onOpenChange={setScopeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apply changes to recurring events</AlertDialogTitle>
            <AlertDialogDescription>
              Past events are never changed. Choose how far this edit should apply. If the new
              schedule has fewer future occurrences, the removed occurrences and their RSVPs are
              deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-wrap">
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                void chooseScope("this");
              }}
            >
              This event
            </AlertDialogAction>
            <AlertDialogAction
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                void chooseScope("following");
              }}
            >
              This and following
            </AlertDialogAction>
            <AlertDialogAction
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                void chooseScope("all");
              }}
            >
              All future events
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
    previewError = cause instanceof Error ? cause.message : "Could not preview occurrences.";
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
    <div className="space-y-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
      <div className="flex items-center gap-2">
        <Repeat className="h-4 w-4 text-amber-300" />
        <p className="text-sm font-medium">Repeat</p>
      </div>
      <div className="space-y-1.5">
        <Label>Frequency</Label>
        <Select value={settings.frequency} onValueChange={(value) => setFrequency(value as RecurrenceSettings["frequency"])}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Does not repeat</SelectItem>
            <SelectItem value="daily">Daily</SelectItem>
            <SelectItem value="weekly">Weekly</SelectItem>
            <SelectItem value="monthly">Monthly</SelectItem>
            <SelectItem value="yearly">Yearly</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.frequency !== "none" && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="repeat-interval">
              Every {settings.interval || 1}{" "}
              {settings.frequency === "daily"
                ? "day(s)"
                : settings.frequency === "weekly"
                  ? "week(s)"
                  : settings.frequency === "monthly"
                    ? "month(s)"
                    : "year(s)"}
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
              <Label>Days</Label>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_LABELS.map((label, index) => {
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
                          ? "border-amber-300/40 bg-amber-300/15 text-amber-100"
                          : "border-white/10 bg-white/[0.02] text-muted-foreground hover:bg-white/[0.05]",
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
              <Label>Monthly pattern</Label>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    checked={settings.monthlyMode === "day"}
                    onChange={() => onChange({ ...settings, monthlyMode: "day" })}
                  />
                  On day
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    checked={settings.monthlyMode === "weekday"}
                    onChange={() => onChange({ ...settings, monthlyMode: "weekday" })}
                  />
                  On the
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
                      <SelectItem value="1">First</SelectItem>
                      <SelectItem value="2">Second</SelectItem>
                      <SelectItem value="3">Third</SelectItem>
                      <SelectItem value="4">Fourth</SelectItem>
                      <SelectItem value="-1">Last</SelectItem>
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
                      {WEEKDAY_LONG_LABELS.map((label, index) => (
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
            <Label>Ends</Label>
            <Select
              value={settings.ends}
              onValueChange={(value) => onChange({ ...settings, ends: value as RecurrenceSettings["ends"] })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="never">At the end of the season</SelectItem>
                <SelectItem value="until">On a date</SelectItem>
                <SelectItem value="count">After a number of times</SelectItem>
              </SelectContent>
            </Select>
            {settings.ends === "until" && (
              <DateTimePicker
                mode="date"
                ariaLabel="Repeat end date"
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

          <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">{describeRecurrence(settings)}</p>
            {previewError ? (
              <p className="mt-1 text-red-300">{previewError}</p>
            ) : preview ? (
              <>
                <p className="mt-1">
                  {preview.total} occurrence{preview.total === 1 ? "" : "s"} · {timeZone}
                </p>
                {preview.starts.length > 0 && (
                  <p className="mt-1 line-clamp-2">
                    {preview.starts.slice(0, 3).map((value) => formatDateTime(value)).join(" · ")}
                    {preview.starts.length > 3 ? " …" : ""}
                  </p>
                )}
                {preview.truncated && (
                  <p className="mt-1 text-amber-300">
                    Stops at the season end or the 200-occurrence limit.
                  </p>
                )}
              </>
            ) : null}
          </div>
        </>
      )}

      {settings.frequency === "none" && series && (
        <p className="text-xs text-muted-foreground">
          Saving with a series scope will keep only the first future occurrence.
        </p>
      )}
      {series && settings.frequency !== "none" && (
        <p className="text-xs text-muted-foreground">
          Repeat-pattern changes apply only when you choose This and following or All future
          events.
        </p>
      )}
      {settings.frequency === "none" && !series && (
        <p className="text-xs text-muted-foreground">
          This event will be created once. Choose a frequency to create a series.
        </p>
      )}
    </div>
  );
}
