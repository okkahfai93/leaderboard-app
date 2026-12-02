import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  CalendarPlus,
  CalendarRange,
  CheckCircle2,
  Clock3,
  MapPin,
  Pencil,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { EventShare } from "@/features/events/EventShare";
import { EmptyState, ErrorState, FullPageSpinner } from "@/components/States";
import { StatChip } from "@/components/StatChip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  updateEvent,
  useCurrentSeason,
  useEventTypes,
  useEvents,
  useSeasons,
} from "@/lib/api";
import { formatRange } from "@/lib/format";
import { useAdventureMode } from "@/lib/useAdventureMode";
import type { EventRow } from "@/types/db";

const GENERAL_VALUE = "general";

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

export function OrganizerEventsPage() {
  const adventure = useAdventureMode();
  const { data: currentSeason, isLoading: seasonLoading } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.find((item) => item.status === "active") ?? null;
  const { data: events, error, isLoading, mutate } = useEvents(season?.id);
  const { data: types } = useEventTypes();
  const initialWindow = useMemo(defaultWindow, []);
  const [createOpen, setCreateOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [editing, setEditing] = useState<EventRow | null>(null);

  if (seasonLoading) return <FullPageSpinner label="Loading events" />;

  if (!season) {
    return (
      <EmptyState
        title="No active season"
        description="Create or restore the season before publishing events."
        action={
          <Button asChild variant="gold">
            <Link to="/organizer/season">Season setup</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${season.label} · ${season.name}`}
        title="Events"
        description="A 12-week season works best with roughly one event per week. Choose a type for a stat profile, or leave it General for all-round stats."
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
                    <Badge variant="outline">{event.event_type?.name ?? "General"}</Badge>
                    <Badge variant={event.status === "completed" ? "muted" : "success"}>
                      {event.status === "completed" ? "Completed" : "Published"}
                    </Badge>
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
                      {event.event_type ? (
                        <>
                          <StatChip stat={event.event_type.primary_stat} showName />
                          {event.event_type.secondary_stat && (
                            <StatChip stat={event.event_type.secondary_stat} showName />
                          )}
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
              A type sets the stat profile. Leave it General for all-round stats. The base award is
              always 10 points.
            </DialogDescription>
          </DialogHeader>
          <EventForm
            types={types ?? []}
            initial={{
              title: "",
              description: "",
              location: "",
              eventTypeId: GENERAL_VALUE,
              start: initialWindow.start,
              end: initialWindow.end,
            }}
            submitLabel="Create event"
            onSubmit={async (values) => {
              await createEvent({
                seasonId: season.id,
                eventTypeId: values.eventTypeId === GENERAL_VALUE ? null : values.eventTypeId,
                title: values.title,
                description: values.description,
                location: values.location,
                startsAt: new Date(values.start).toISOString(),
                endsAt: new Date(values.end).toISOString(),
              });
              await mutate();
              setCreateOpen(false);
              toast.success("Event created");
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit event</DialogTitle>
            <DialogDescription>
              Changing the type changes future joins. Existing awards keep the profile they were
              recorded with until corrected.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <EventForm
              types={types ?? []}
              initial={{
                title: editing.title,
                description: editing.description ?? "",
                location: editing.location ?? "",
                eventTypeId: editing.event_type_id ?? GENERAL_VALUE,
                start: toLocalInput(editing.starts_at),
                end: toLocalInput(editing.ends_at),
                status: editing.status,
              }}
              submitLabel="Save event"
              onSubmit={async (values) => {
                await updateEvent(editing.id, {
                  title: values.title,
                  description: values.description || null,
                  location: values.location || null,
                  eventTypeId: values.eventTypeId === GENERAL_VALUE ? null : values.eventTypeId,
                  startsAt: new Date(values.start).toISOString(),
                  endsAt: new Date(values.end).toISOString(),
                  status: values.status,
                });
                await mutate();
                setEditing(null);
                toast.success("Event updated");
              }}
            />
          )}
        </DialogContent>
      </Dialog>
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
        eventTypeId: null,
        title: title.trim(),
        startsAt: window.start,
        endsAt: window.end,
      });
      await onCreated();
      setTitle("");
      toast.success("Quick event created", {
        description: "Starts at 6:00 PM for 3 hours. Add a type or edit details later.",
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
            Title and date are all you need. Starts at 6:00 PM for 3 hours; add a type or edit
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
            <Input
              id="quick-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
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
  eventTypeId: string;
  start: string;
  end: string;
  status: "published" | "completed";
}

function EventForm({
  types,
  initial,
  submitLabel,
  onSubmit,
}: {
  seasonId?: string;
  types: Array<{ id: string; name: string; primary_stat: string; secondary_stat: string | null }>;
  initial: Omit<EventFormValues, "status"> & { status?: "published" | "completed" };
  submitLabel: string;
  onSubmit: (values: EventFormValues) => Promise<void>;
}) {
  const adventure = useAdventureMode();
  const [values, setValues] = useState<EventFormValues>({
    ...initial,
    status: initial.status ?? "published",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!values.title.trim()) return setError("Give the event a title.");
    if (new Date(values.end) <= new Date(values.start)) return setError("The end time must be after the start.");
    setSaving(true);
    try {
      await onSubmit(values);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the event.");
    } finally {
      setSaving(false);
    }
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
      <div className="space-y-1.5">
        <Label>Event type</Label>
        <Select value={values.eventTypeId} onValueChange={(value) => setValues({ ...values, eventTypeId: value })}>
          <SelectTrigger>
            <SelectValue placeholder="General · all-round stats" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={GENERAL_VALUE}>General · all-round stats</SelectItem>
            {types.map((type) => (
              <SelectItem key={type.id} value={type.id}>
                {adventure
                  ? `${type.name} · ${type.primary_stat.toUpperCase()}${type.secondary_stat ? ` / ${type.secondary_stat.toUpperCase()}` : ""}`
                  : type.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="event-start">Starts</Label>
          <Input
            id="event-start"
            type="datetime-local"
            value={values.start}
            onChange={(event) => setValues({ ...values, start: event.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="event-end">Ends</Label>
          <Input
            id="event-end"
            type="datetime-local"
            value={values.end}
            onChange={(event) => setValues({ ...values, end: event.target.value })}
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
    </form>
  );
}
