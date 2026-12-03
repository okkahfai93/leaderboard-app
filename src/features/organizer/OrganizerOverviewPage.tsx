import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CalendarRange,
  ListChecks,
  Settings2,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { JoinQrCard } from "@/features/join/JoinQr";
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
  { to: "/organizer/season", label: "Season", icon: Settings2, body: "The auto-running season window. Admins can adjust the current dates." },
  { to: "/organizer/events", label: "Events", icon: CalendarRange, body: "Publish roughly one event per week for the 12-week season." },
  { to: "/organizer/mappings", label: "Stat mappings", icon: ListChecks, body: "Primary, optional secondary, and 40% default share." },
];

export function OrganizerOverviewPage() {
  const adventure = useAdventureMode();
  const showCommunityIdentity = config.showCommunityIdentity;
  const { data: settings } = useSettings();
  const { data: currentSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;
  const { data: leaderboard, error, isLoading, mutate } = useLeaderboard(season?.id);
  const { data: events } = useEvents(season?.id);

  const participants = leaderboard?.length ?? 0;
  const totalPoints = leaderboard?.reduce((sum, entry) => sum + entry.character.positive_points, 0) ?? 0;
  const completedEvents = (events ?? []).filter((event) => event.status === "completed").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organizer dashboard"
        title={settings?.name ?? "Community Quest"}
        description={
          season
            ? `${season.label} · ${season.name} · ${formatDate(season.starts_at)} – ${formatDate(season.ends_at)}`
            : "The first season starts automatically within five minutes."
        }
        actions={
          season && (
            <Button asChild variant="gold">
              <Link to="/organizer/events">
                <CalendarDays className="h-4 w-4" /> Manage events
              </Link>
            </Button>
          )
        }
      />

      {error && <ErrorState message={error.message} onRetry={() => void mutate()} />}
      {isLoading && !leaderboard && <LoadingBlock rows={3} />}

      {!season ? (
        <Card>
          <CardContent className="p-5 text-sm text-muted-foreground">
            No active season yet. Seasons create and roll over automatically; retry in a few minutes.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={<Users className="h-4 w-4" />} label="Members" value={participants} />
            <StatCard icon={<CalendarRange className="h-4 w-4" />} label="Events" value={events?.length ?? 0} />
            <StatCard icon={<Trophy className="h-4 w-4" />} label="Points awarded" value={totalPoints} />
            <StatCard icon={<ShieldCheck className="h-4 w-4" />} label="Events completed" value={completedEvents} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Season checklist</CardTitle>
                    <Badge variant={season.status === "active" ? "success" : "muted"}>
                      {season.status === "active" ? "Active" : "Completed"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <ChecklistItem done={(events?.length ?? 0) >= 6} label="Events published across the 12-week season" to="/organizer/events" />
                  <ChecklistItem done={events?.every((event) => event.status === "completed") ?? false} label="All events completed" to="/organizer/events" />
                  <ChecklistItem done={participants > 0} label={adventure ? "Members have characters" : "Members have joined"} to={homePath(adventure)} last />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Event operations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {(events ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No events yet.</p>
                  ) : (
                    events?.map((event) => (
                      <div key={event.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{event.title}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {event.event_type?.name ?? "General"} · {formatDate(event.starts_at)} · {event.status}
                          </p>
                        </div>
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/organizer/participants/${event.id}`}>Participants</Link>
                        </Button>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              {showCommunityIdentity && settings && <JoinQrCard slug={settings.slug} name={settings.name} />}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Next rollover</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-sm">
                  <p className="font-medium">{formatDate(season.ends_at)}</p>
                  <p className="text-xs text-muted-foreground">
                    The next 12-week season starts automatically when this one ends. Admins can extend
                    the end date from Season.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Quick access</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {(adventure ? quickLinks : quickLinks.filter((link) => link.to !== "/organizer/mappings")).map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="group flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition-colors hover:bg-white/[0.05]"
                    >
                      <link.icon className="h-4 w-4 shrink-0 text-amber-300" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{link.label}</span>
                        <span className="block text-[11px] text-muted-foreground">{link.body}</span>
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
                <CardTitle className="text-base">Current standings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {leaderboard?.slice(0, 5).map((entry) => (
                  <div key={entry.character.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="w-7 font-mono text-xs text-muted-foreground">{formatOrdinal(entry.rank)}</span>
                      <span className="truncate text-sm">{entry.profile.display_name}</span>
                    </div>
                    <span className="font-mono text-sm text-amber-200">{entry.character.positive_points} pts</span>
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
      className={`flex items-center gap-3 rounded-xl border border-white/5 px-3 py-2.5 text-sm transition-colors hover:bg-white/[0.04] ${last ? "" : ""}`}
    >
      <span
        className={`grid h-5 w-5 place-items-center rounded-full border text-[10px] ${
          done ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300" : "border-white/15 text-muted-foreground"
        }`}
      >
        {done ? "✓" : ""}
      </span>
      <span className={done ? "text-muted-foreground" : ""}>{label}</span>
      <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
    </Link>
  );
}
