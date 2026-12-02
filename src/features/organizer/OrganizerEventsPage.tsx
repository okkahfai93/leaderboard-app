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
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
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

export function OrganizerEventsPage() {
  const adventure = useAdventureMode();
  const { data: currentSeason, isLoading: seasonLoading } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.find((item) => item.status === "active") ?? null;
  const { data: events, error, isLoading, mutate } = useEvents(season?.id);
  const { data: types } = useEventTypes();
  const initialWindow = useMemo(defaultWindow, []);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<EventRow | null>(null);

  if (seasonLoading) return <FullPageSpinner label="Loading events" />;

  if (!season) {
    return (
      <EmptyState
        title="No active season"
        description="Create or restore the pilot season before publishing events."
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
        description={
          adventure
            ? "2–3 events are enough for the pilot. Choose the event type that best describes the stat profile, then record attendance after the event."
            : "2–3 events are enough for the pilot. Choose the event type that best describes the activity, then record attendance after the event."
        }
        actions={
          <Button variant="gold" onClick={() => setCreateOpen(true)} disabled={season.status !== "active"}>
            <CalendarPlus className="h-4 w-4" /> New event
          </Button>
        }
      />

      {error && <ErrorState message={error.message} onRetry={() => void mutate()} />}
      {isLoading && !events && <FullPageSpinner label="Loading events" />}

      {events && events.length === 0 && (
        <EmptyState
          title="No events yet"
          description="Add the opening social and one or two more events to give the season shape."
          action={
            <Button variant="gold" onClick={() => setCreateOpen(true)}>
              <CalendarPlus className="h-4 w-4" /> Create the first event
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
                    <Badge variant="outline">{event.event_type.name}</Badge>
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
                      <StatChip stat={event.event_type.primary_stat} showName />
                      {event.event_type.secondary_stat && (
                        <StatChip stat={event.event_type.secondary_stat} showName />
                      )}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/organizer/attendance/${event.id}`}>
                      <Users className="h-3.5 w-3.5" /> Attendance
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create an event</DialogTitle>
            <DialogDescription>
              {adventure
                ? "The event type sets the stat profile. The base award is always 10 points."
                : "The event type describes the activity. The base award is always 10 points."}
            </DialogDescription>
          </DialogHeader>
          <EventForm
            seasonId={season.id}
            types={types ?? []}
            initial={{
              title: "",
              description: "",
              location: "",
              eventTypeId: types?.[0]?.id ?? "",
              start: initialWindow.start,
              end: initialWindow.end,
            }}
            submitLabel="Create event"
            onSubmit={async (values) => {
              await createEvent({
                seasonId: season.id,
                eventTypeId: values.eventTypeId,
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
              {adventure
                ? "Changing the type changes future attendance awards. Existing awards keep the profile they were recorded with until corrected."
                : "Changing the type changes future attendance awards. Existing awards keep their recorded values until corrected."}
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <EventForm
              seasonId={season.id}
              types={types ?? []}
              initial={{
                title: editing.title,
                description: editing.description ?? "",
                location: editing.location ?? "",
                eventTypeId: editing.event_type_id,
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
                  eventTypeId: values.eventTypeId,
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
  seasonId: string;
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
    if (!values.eventTypeId) return setError("Choose an event type.");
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
            <SelectValue placeholder="Choose a type" />
          </SelectTrigger>
          <SelectContent>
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
