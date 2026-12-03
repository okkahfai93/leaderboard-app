import { Link } from "react-router-dom";
import { CalendarDays, Plus } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { EventCard } from "@/features/events/EventCard";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/States";
import { Button } from "@/components/ui/button";
import { useCurrentSeason, useEvents, useSeasons, useSettings } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useAdventureMode } from "@/lib/useAdventureMode";

export function EventsPage() {
  const { isOrganizer } = useAuth();
  const adventure = useAdventureMode();
  const { data: settings } = useSettings();
  const { data: currentSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;
  const { data: events, error, isLoading, mutate } = useEvents(season?.id);

  const upcoming = (events ?? []).filter((event) => new Date(event.ends_at).getTime() >= Date.now());
  const past = (events ?? []).filter((event) => new Date(event.ends_at).getTime() < Date.now());

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          adventure
            ? season
              ? `${season.label} · ${season.status === "completed" ? "Retired" : "Active"}`
              : "Schedule"
            : "Community schedule"
        }
        title={adventure ? "Season events" : "Events"}
        description={
          adventure
            ? season
              ? `${season.name} · ${formatDate(season.starts_at)} – ${formatDate(season.ends_at)}. Joining an event awards 10 points immediately; RSVP is only a headcount.`
              : "The first season starts automatically within five minutes."
            : "Browse upcoming events, RSVP for a headcount, and join when an event starts."
        }
        actions={
          isOrganizer ? (
            <Button asChild variant="outline">
              <Link to="/organizer/events">
                <Plus className="h-4 w-4" /> Manage events
              </Link>
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link to="/leaderboard">Leaderboard</Link>
            </Button>
          )
        }
      />

      {settings?.name && (
        <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-xs text-muted-foreground">
          <CalendarDays className="h-3.5 w-3.5 text-amber-300" />
          Registration is open through the public RSVP link for {settings.name}; join links unlock
          when each event starts.
        </div>
      )}

      {error && <ErrorState message={error.message} onRetry={() => void mutate()} />}
      {isLoading && !events && <LoadingBlock rows={3} />}

      {!isLoading && (!season || (events ?? []).length === 0) && (
        <EmptyState
          title={adventure ? (season ? "No events published" : "Season starting") : "No events published"}
          description={
            adventure
              ? season
                ? "The organizer can add the season's weekly events from the organizer dashboard."
                : "The first season starts automatically. Events appear as soon as organizers publish them."
              : "The organizer can add events from the organizer dashboard."
          }
          action={
            isOrganizer ? (
              <Button asChild variant="gold">
                <Link to="/organizer/events">Create an event</Link>
              </Button>
            ) : undefined
          }
        />
      )}

      {upcoming.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Upcoming</h2>
            <span className="text-xs text-muted-foreground">{upcoming.length} events</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {upcoming.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Past</h2>
            <span className="text-xs text-muted-foreground">{past.length} events</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {past.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
