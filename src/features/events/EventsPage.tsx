import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
              ? `${season.label} · ${season.status === "completed" ? t("events.retired") : t("events.active")}`
              : t("events.schedule")
            : t("events.communitySchedule")
        }
        title={adventure ? t("events.seasonEvents") : t("events.title")}
        description={
          adventure
            ? season
              ? t("events.seasonDescription", {
                  name: season.name,
                  start: formatDate(season.starts_at),
                  end: formatDate(season.ends_at),
                })
              : t("events.firstSeasonSoon")
            : t("events.browseDescription")
        }
        actions={
          isOrganizer ? (
            <Button asChild variant="outline">
              <Link to="/organizer/events">
                <Plus className="h-4 w-4" /> {t("events.manageEvents")}
              </Link>
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link to="/leaderboard">{t("nav.leaderboard")}</Link>
            </Button>
          )
        }
      />

      {settings?.name && (
        <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-xs text-muted-foreground">
          <CalendarDays className="h-3.5 w-3.5 text-amber-300" />
          {t("events.registrationOpen", { name: settings.name })}
        </div>
      )}

      {error && <ErrorState message={error.message} onRetry={() => void mutate()} />}
      {isLoading && !events && <LoadingBlock rows={3} />}

      {!isLoading && (!season || (events ?? []).length === 0) && (
        <EmptyState
          title={
            adventure
              ? season
                ? t("events.noEventsPublished")
                : t("events.seasonStarting")
              : t("events.noEventsPublished")
          }
          description={
            adventure
              ? season
                ? t("events.noEventsSeasonBody")
                : t("events.noEventsStartingBody")
              : t("events.noEventsBody")
          }
          action={
            isOrganizer ? (
              <Button asChild variant="gold">
                <Link to="/organizer/events">{t("events.createEvent")}</Link>
              </Button>
            ) : undefined
          }
        />
      )}

      {upcoming.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">{t("events.upcoming")}</h2>
            <span className="text-xs text-muted-foreground">
              {t("events.eventCount", { count: upcoming.length })}
            </span>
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
            <h2 className="font-display text-lg font-semibold">{t("events.past")}</h2>
            <span className="text-xs text-muted-foreground">
              {t("events.eventCount", { count: past.length })}
            </span>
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
