import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  CalendarDays,
  CalendarRange,
  Settings2,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { JoinQrCard } from "@/features/join/JoinQr";
import { useAuth } from "@/features/auth/AuthProvider";
import { groupEvents } from "@/features/events/groupEvents";
import { ErrorState, LoadingBlock } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useCurrentSeason,
  useLeaderboard,
  useSeasons,
  useSettings,
  useEvents,
} from "@/lib/api";
import { config } from "@/lib/config";
import { formatDate, formatOrdinal } from "@/lib/format";
import { useAdventureMode } from "@/lib/useAdventureMode";
import { homePath } from "@/lib/modeHome";

const quickLinks = [
  {
    to: "/organizer/season",
    labelKey: "organizer.season",
    icon: Settings2,
    bodyKey: "organizer.seasonQuickBody",
  },
  {
    to: "/organizer/events",
    labelKey: "organizer.events",
    icon: CalendarRange,
    bodyKey: "organizer.eventsQuickBody",
  },
] as const;

export function OrganizerOverviewPage() {
  const { t } = useTranslation();
  const adventure = useAdventureMode();
  const { profile, isAdmin } = useAuth();
  const showCommunityIdentity = config.showCommunityIdentity;
  const { data: settings } = useSettings();
  const { data: currentSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;
  const { data: leaderboard, error, isLoading, mutate } = useLeaderboard(season?.id);
  const { data: rawEvents } = useEvents(season?.id);

  const events = isAdmin
    ? rawEvents
    : (rawEvents ?? []).filter((event) => event.created_by === profile?.id);

  const participants = leaderboard?.length ?? 0;
  const totalPoints = leaderboard?.reduce((sum, entry) => sum + entry.character.positive_points, 0) ?? 0;
  const completedEvents = (events ?? []).filter((event) => event.status === "completed").length;
  const groupedEvents = groupEvents(events ?? []);
  const eventGroups = [...groupedEvents.upcoming, ...groupedEvents.past];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("organizer.dashboardEyebrow")}
        title={settings?.name ?? "Community Quest"}
        description={
          season
            ? `${season.label} · ${season.name} · ${formatDate(season.starts_at)} – ${formatDate(season.ends_at)}`
            : t("organizer.firstSeasonSoon")
        }
        actions={
          season && (
            <Button asChild variant="gold">
              <Link to="/organizer/events">
                <CalendarDays className="h-4 w-4" /> {t("organizer.manageEvents")}
              </Link>
            </Button>
          )
        }
      />

      {error && <ErrorState message={error.message} onRetry={() => void mutate()} />}
      {isLoading && !leaderboard && <LoadingBlock rows={3} />}

      {!season ? (
        <Card>
          <CardContent className="p-5 sm:p-5 text-sm text-muted-foreground">
            {t("organizer.noActiveSeason")}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={<Users className="h-4 w-4" />} label={t("organizer.members")} value={participants} />
            <StatCard icon={<CalendarRange className="h-4 w-4" />} label={t("organizer.events")} value={events?.length ?? 0} />
            <StatCard icon={<Trophy className="h-4 w-4" />} label={t("organizer.pointsAwarded")} value={totalPoints} />
            <StatCard icon={<ShieldCheck className="h-4 w-4" />} label={t("organizer.eventsCompleted")} value={completedEvents} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{t("organizer.seasonChecklist")}</CardTitle>
                    <Badge variant={season.status === "active" ? "success" : "muted"}>
                      {season.status === "active" ? t("organizer.active") : t("organizer.completed")}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <ChecklistItem done={(events?.length ?? 0) >= 6} label={t("organizer.eventsPublished")} to="/organizer/events" />
                  <ChecklistItem done={events?.every((event) => event.status === "completed") ?? false} label={t("organizer.allEventsCompleted")} to="/organizer/events" />
                  <ChecklistItem done={participants > 0} label={adventure ? t("organizer.membersHaveCharacters") : t("organizer.membersHaveJoined")} to={homePath(adventure)} last />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{t("organizer.eventOperations")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {(events ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t("organizer.noEventsYet")}</p>
                  ) : (
                    eventGroups.map((group) => {
                      const event = group.focusEvent;
                      return (
                        <div key={group.key} className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 p-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{event.title}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {event.primary_stat ? t("organizer.customStats") : t("organizer.general")} · {formatDate(event.starts_at)} ·{" "}
                              {event.status === "completed" ? t("events.completed") : t("organizer.published")}
                              {group.isSeries
                                ? ` · ${t("events.occurrenceCount", { count: group.totalCount })}`
                                : ""}
                            </p>
                          </div>
                          <Button asChild size="sm" variant="outline">
                            <Link to={`/organizer/participants/${event.id}`}>{t("organizer.participants")}</Link>
                          </Button>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              {showCommunityIdentity && settings && <JoinQrCard slug={settings.slug} name={settings.name} />}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{t("organizer.nextRollover")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-sm">
                  <p className="font-medium">{formatDate(season.ends_at)}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("organizer.nextRolloverBody")}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{t("organizer.quickAccess")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {quickLinks.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="group flex items-center gap-3 rounded-xl border border-border/70 bg-muted/40 p-3 transition-colors hover:bg-muted/60"
                    >
                      <link.icon className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{t(link.labelKey)}</span>
                        <span className="block text-[11px] text-muted-foreground">{t(link.bodyKey)}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>

          {(leaderboard?.length ?? 0) > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t("organizer.currentStandings")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {leaderboard?.slice(0, 5).map((entry) => (
                  <div key={entry.character.id} className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/40 px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="w-7 font-mono text-xs text-muted-foreground">{formatOrdinal(entry.rank)}</span>
                      <span className="truncate text-sm">{entry.profile.display_name}</span>
                    </div>
                    <span className="font-mono text-sm text-amber-700 dark:text-amber-200">{entry.character.positive_points} {t("common.pts")}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="surface p-4">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-1 font-display text-2xl font-semibold">{value}</p>
    </div>
  );
}

function ChecklistItem({
  done,
  label,
  to,
  last,
}: {
  done: boolean;
  label: string;
  to: string;
  last?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 rounded-xl border border-border/70 px-3 py-2.5 text-sm transition-colors hover:bg-muted/40 ${last ? "" : ""}`}
    >
      <span
        className={`grid h-5 w-5 place-items-center rounded-full border text-[10px] ${
          done ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-700 dark:text-emerald-300" : "border-border text-muted-foreground"
        }`}
      >
        {done ? "✓" : ""}
      </span>
      <span className={done ? "text-muted-foreground" : ""}>{label}</span>
      <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
    </Link>
  );
}
