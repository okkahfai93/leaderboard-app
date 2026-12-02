import { Link } from "react-router-dom";
import { CalendarDays, Crown, Medal, Sparkles, Trophy, Users } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { JoinQrButton } from "@/features/join/JoinQr";
import { Avatar } from "@/features/profile/Avatar";
import { StatSummary } from "@/components/StatChip";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/States";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCurrentSeason, useLeaderboard, useSeasons, useSettings } from "@/lib/api";
import { formatDate, formatOrdinal } from "@/lib/format";
import { stageLabel } from "@/lib/scoring";
import { useAdventureMode } from "@/lib/useAdventureMode";
import type { LeaderboardEntry } from "@/types/domain";
import { cn } from "@/lib/utils";

function PodiumCard({ entry, place }: { entry: LeaderboardEntry; place: number }) {
  const medals = [Crown, Trophy, Medal];
  const Icon = medals[place - 1] ?? Trophy;
  const order = place === 1 ? "sm:order-2 sm:-translate-y-3" : place === 2 ? "sm:order-1" : "sm:order-3";

  return (
    <Link
      to={`/profile/${entry.profile.id}`}
      className={cn(
        "surface group relative flex flex-col items-center overflow-hidden p-4 text-center transition-transform hover:-translate-y-1",
        place === 1 && "border-amber-300/25 bg-amber-400/[0.05]",
        order,
      )}
    >
      <div className="absolute right-3 top-3 text-xs font-semibold text-muted-foreground">#{place}</div>
      <div className={cn("relative h-24 w-20", place === 1 && "h-28 w-24")}>
        {entry.profile.adventure_mode ? (
          <Avatar
            seed={entry.character.avatar_seed}
            stage={entry.character.stage}
            stats={entry.character.stat_totals}
          />
        ) : (
          <div className="grid h-full w-full place-items-center">
            <Icon className={cn("h-10 w-10", place === 1 ? "text-amber-300" : "text-muted-foreground")} />
          </div>
        )}
      </div>
      <p className="mt-1 w-full truncate font-display text-sm font-semibold">{entry.profile.display_name}</p>
      <p className="text-[11px] text-muted-foreground">
        {entry.profile.adventure_mode ? `Lv ${entry.character.level} · ${stageLabel(entry.character.stage)}` : "Standard Mode"}
      </p>
      <p className="mt-2 font-mono text-lg font-semibold text-amber-200">{entry.character.positive_points}</p>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">points</p>
    </Link>
  );
}

export function LeaderboardPage() {
  const { session, profile } = useAuth();
  const adventure = useAdventureMode();
  const { data: settings } = useSettings();
  const { data: currentSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;
  const { data: entries, error, isLoading, mutate } = useLeaderboard(season?.id);

  const docs = isLeaderboardEmpty(entries);
  const completed = season?.status === "completed";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          adventure
            ? season
              ? `${season.label} · ${completed ? "Season retired" : "Active season"}`
              : "Season"
            : undefined
        }
        title={adventure ? "Season leaderboard" : "Leaderboard"}
        description={
          adventure
            ? season
              ? `${season.name} · ${formatDate(season.starts_at)} – ${formatDate(season.ends_at)}`
              : "Standings appear once the organizer publishes a season."
            : "Members ranked by points."
        }
        actions={
          <>
            {settings && <JoinQrButton slug={settings.slug} name={settings.name} />}
            <Button asChild variant="outline">
              <Link to="/events">
                <CalendarDays className="h-4 w-4" /> Events
              </Link>
            </Button>
          </>
        }
      />

      {adventure && completed && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-4 py-3 text-sm text-amber-100">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            This season is retired. Standings are frozen and each member has a season card. A new
            season starts a fresh Level 1 character.
          </p>
        </div>
      )}

      {error && <ErrorState message={error.message} onRetry={() => void mutate()} />}

      {isLoading && !entries && <LoadingBlock rows={5} />}

      {!isLoading && season && !docs && entries && entries.length > 0 && adventure && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
            {entries.slice(0, 3).map((entry) => (
              <PodiumCard key={entry.character.id} entry={entry} place={entry.rank} />
            ))}
          </div>

          <Card>
            <div className="flex items-center justify-between border-b border-white/5 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm font-semibold">All adventurers</p>
              </div>
              <Badge variant="muted">{entries.length} ranked</Badge>
            </div>
            <CardContent className="p-0">
              <ol className="divide-y divide-white/5">
                {entries.map((entry) => {
                  const isMe = entry.profile.id === session?.user.id;
                  return (
                    <li key={entry.character.id}>
                      <Link
                        to={`/profile/${entry.profile.id}`}
                        className={cn(
                          "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03] sm:px-5",
                          isMe && "bg-amber-400/[0.045]",
                        )}
                      >
                        <span
                          className={cn(
                            "w-8 shrink-0 text-center font-mono text-sm font-semibold",
                            entry.rank === 1 ? "text-amber-300" : "text-muted-foreground",
                          )}
                        >
                          {formatOrdinal(entry.rank)}
                        </span>
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-white/10 bg-white/[0.03]">
                          {entry.profile.adventure_mode ? (
                            <Avatar
                              seed={entry.character.avatar_seed}
                              stage={entry.character.stage}
                              stats={entry.character.stat_totals}
                            />
                          ) : (
                            <div className="grid h-full w-full place-items-center text-xs text-muted-foreground">S</div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-semibold">{entry.profile.display_name}</p>
                            {isMe && <Badge variant="default" className="px-1.5 py-0 text-[10px]">You</Badge>}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                            {entry.profile.adventure_mode ? (
                              <>
                                <span>Lv {entry.character.level}</span>
                                <span>·</span>
                                <span>{stageLabel(entry.character.stage)}</span>
                                <span className="hidden sm:inline">
                                  <StatSummary stats={entry.character.stat_totals} />
                                </span>
                              </>
                            ) : (
                              <span>Standard Mode</span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-lg font-semibold text-amber-200">
                            {entry.character.positive_points}
                          </p>
                          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">pts</p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </CardContent>
          </Card>
        </>
      )}

      {!isLoading && !adventure && entries && entries.length > 0 && (
        <Card>
          <div className="flex items-center justify-between border-b border-white/5 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-semibold">Members</p>
            </div>
            <Badge variant="muted">{entries.length} ranked</Badge>
          </div>
          <CardContent className="p-0">
            <ol className="divide-y divide-white/5">
              {entries.map((entry) => (
                <li key={entry.character.id}>
                  <Link
                    to={`/profile/${entry.profile.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03] sm:px-5"
                  >
                    <span className="w-8 shrink-0 text-center font-mono text-sm font-semibold text-muted-foreground">
                      {formatOrdinal(entry.rank)}
                    </span>
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold">
                      {entry.profile.display_name}
                    </p>
                    <p className="font-mono text-sm font-semibold text-amber-200">
                      {entry.character.positive_points}
                    </p>
                  </Link>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {!isLoading && (!season || (entries && entries.length === 0)) && (
        <EmptyState
          title={adventure ? (season ? "No characters yet" : "No season yet") : "No members ranked yet"}
          description={
            adventure
              ? season
                ? "The first RSVP or award will create a Level 1 character. Share the join QR to bring people in."
                : "The organizer needs to publish a season before standings can appear."
              : "Attendance awards appear here once the organizer records them."
          }
          action={
            profile?.role === "organizer" && !season ? (
              <Button asChild variant="gold">
                <Link to="/organizer/season">Set up the season</Link>
              </Button>
            ) : (
              <Button asChild variant="gold">
                <Link to="/events">See events</Link>
              </Button>
            )
          }
        />
      )}
    </div>
  );
}

function isLeaderboardEmpty(entries: LeaderboardEntry[] | undefined): boolean {
  return entries !== undefined && entries.length === 0;
}
