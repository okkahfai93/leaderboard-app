import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Award, Crown, Medal, Sparkles, Users } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { SeasonTabs } from "@/components/SeasonTabs";
import { JoinQrButton } from "@/features/join/JoinQr";
import { AvatarHoverPreview } from "@/features/profile/AvatarHoverPreview";
import { StatSummary } from "@/components/StatChip";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/States";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCurrentSeason, useLeaderboard, useSeasons, useSettings } from "@/lib/api";
import { config } from "@/lib/config";
import { formatDate, formatOrdinal } from "@/lib/format";
import { stageLabel } from "@/lib/scoring";
import { useAdventureMode } from "@/lib/useAdventureMode";
import { ANALYTICS_SESSION_KEY, analyticsMode, trackOnce } from "@/lib/analytics";
import type { LeaderboardEntry } from "@/types/domain";
import { cn } from "@/lib/utils";

function podiumOrder(place: number) {
  return place === 1 ? "sm:order-2" : place === 2 ? "sm:order-1" : "sm:order-3";
}

function podiumSteps(place: number) {
  return place === 1 ? [56, 72, 86, 100] : place === 2 ? [64, 80, 100] : [72, 100];
}

function PodiumCard({ entry, place }: { entry: LeaderboardEntry; place: number }) {
  const metalClass =
    place === 1
      ? "podium-stairs--gold"
      : place === 2
        ? "podium-stairs--silver"
        : "podium-stairs--bronze";
  const PodiumIcon = place === 1 ? Crown : place === 2 ? Medal : Award;
  const iconClass =
    place === 1
      ? "text-amber-500 dark:text-amber-300"
      : place === 2
        ? "text-slate-400 dark:text-slate-200"
        : "text-orange-600 dark:text-orange-300";

  return (
    <Link
      to={`/profile/${entry.profile.id}`}
      className={cn("group relative flex flex-col items-center text-center", podiumOrder(place))}
    >
      <span className="sr-only">{formatOrdinal(place)}</span>
      <div
        className={cn(
          "relative -mb-3 h-24 w-20 transition-transform group-hover:-translate-y-1 drop-shadow-[0_16px_18px_rgba(15,23,42,0.25)] dark:drop-shadow-[0_16px_18px_rgba(0,0,0,0.55)]",
          place === 1 && "h-28 w-24",
        )}
      >
        <AvatarHoverPreview
          seed={entry.character.avatar_seed}
          stage={entry.character.stage}
          stats={entry.character.stat_totals}
        />
      </div>
      <div
        aria-hidden
        className={cn("podium-stairs flex w-1/2 min-w-36 flex-col items-center", metalClass)}
      >
        {podiumSteps(place).map((width) => (
          <div key={width} className="podium-step" style={{ width: `${width}%` }} />
        ))}
        <span className="podium-rank-medallion">{place}</span>
      </div>
      <div className="mt-2 flex w-full items-center justify-center gap-1.5 px-1">
        <PodiumIcon className={cn("h-3.5 w-3.5 shrink-0", iconClass)} aria-hidden />
        <p className="min-w-0 truncate font-display text-sm font-semibold transition-colors group-hover:text-amber-700 dark:group-hover:text-amber-200">
          {entry.profile.display_name}
        </p>
      </div>
    </Link>
  );
}

export function LeaderboardPage() {
  const { t } = useTranslation();
  const { session, profile } = useAuth();
  const adventure = useAdventureMode();
  const showCommunityIdentity = config.showCommunityIdentity;
  const { data: settings } = useSettings();
  const { data: currentSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;
  const { data: entries, error, isLoading, mutate } = useLeaderboard(season?.id);
  const mode = analyticsMode(adventure);

  useEffect(() => {
    if (!profile) return;
    trackOnce(
      `leaderboard_viewed:${mode}`,
      "leaderboard_viewed",
      { mode },
      { sessionKey: `${ANALYTICS_SESSION_KEY}:leaderboard_viewed:${mode}` },
    );
  }, [profile, mode]);

  const docs = isLeaderboardEmpty(entries);
  const completed = season?.status === "completed";

  return (
    <div className="space-y-6">
      <SeasonTabs />
      <PageHeader
        eyebrow={
          adventure
            ? season
              ? `${season.label} · ${completed ? t("leaderboard.seasonRetired") : t("leaderboard.activeSeason")}`
              : t("leaderboard.season")
            : undefined
        }
        title={adventure ? t("leaderboard.seasonTitle") : t("leaderboard.title")}
        description={
          adventure
            ? season
              ? t("leaderboard.seasonDescription", {
                  name: season.name,
                  start: formatDate(season.starts_at),
                  end: formatDate(season.ends_at),
                })
              : t("leaderboard.firstSeasonSoon")
            : t("leaderboard.membersByPoints")
        }
        actions={
          showCommunityIdentity && settings ? (
            <JoinQrButton slug={settings.slug} name={settings.name} />
          ) : undefined
        }
      />

      {adventure && completed && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/[0.06] px-4 py-3 text-sm text-amber-800 dark:border-amber-300/20 dark:text-amber-100">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
          <p>{t("leaderboard.retiredNotice")}</p>
        </div>
      )}

      {error && <ErrorState message={error.message} onRetry={() => void mutate()} />}

      {isLoading && !entries && <LoadingBlock rows={5} />}

      {!isLoading && season && !docs && entries && entries.length > 0 && adventure && (
        <>
          <div className="podium-stage relative isolate rounded-2xl border px-3 pb-5 pt-7 sm:px-5 sm:pt-9">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
            >
              <div className="podium-stage-halo absolute inset-x-[8%] top-0 h-64" />
              <div className="podium-stage-floor-grid absolute inset-x-0 bottom-0 h-36" />
              <div className="podium-stage-vignette absolute inset-0" />
              <div className="podium-stage-rim absolute inset-x-6 bottom-3 h-px" />
            </div>
            <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
              {entries.slice(0, 3).map((entry) => (
                <PodiumCard key={entry.character.id} entry={entry} place={entry.rank} />
              ))}
            </div>
          </div>

          <Card>
            <div className="flex items-center justify-between border-b border-border/70 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm font-semibold">{t("leaderboard.allAdventurers")}</p>
              </div>
              <Badge variant="muted">{t("leaderboard.ranked", { count: entries.length })}</Badge>
            </div>
            <CardContent className="p-0">
              <ol className="divide-y divide-border/70">
                {entries.map((entry) => {
                  const isMe = entry.profile.id === session?.user.id;
                  return (
                    <li key={entry.character.id}>
                      <Link
                        to={`/profile/${entry.profile.id}`}
                        className={cn(
                          "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40 sm:px-5",
                          isMe && "bg-amber-400/[0.06] dark:bg-amber-400/[0.045]",
                        )}
                      >
                        <span
                          className={cn(
                            "w-8 shrink-0 text-center font-mono text-sm font-semibold",
                            entry.rank === 1 ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground",
                          )}
                        >
                          {formatOrdinal(entry.rank)}
                        </span>
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-border bg-muted/60">
                          <AvatarHoverPreview
                            seed={entry.character.avatar_seed}
                            stage={entry.character.stage}
                            stats={entry.character.stat_totals}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-semibold">{entry.profile.display_name}</p>
                            {isMe && <Badge variant="default" className="px-1.5 py-0 text-[10px]">{t("common.you")}</Badge>}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                            <span>{t("common.lv")} {entry.character.level}</span>
                            <span>·</span>
                            <span>{stageLabel(entry.character.stage)}</span>
                            <span className="hidden sm:inline">
                              <StatSummary stats={entry.character.stat_totals} />
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-lg font-semibold text-amber-700 dark:text-amber-200">
                            {entry.character.positive_points}
                          </p>
                          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t("common.pts")}</p>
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
          <div className="flex items-center justify-between border-b border-border/70 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-semibold">{t("leaderboard.members")}</p>
            </div>
            <Badge variant="muted">{t("leaderboard.ranked", { count: entries.length })}</Badge>
          </div>
          <CardContent className="p-0">
            <ol className="divide-y divide-border/70">
              {entries.map((entry) => (
                <li key={entry.character.id}>
                  <Link
                    to={`/profile/${entry.profile.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40 sm:px-5"
                  >
                    <span className="w-8 shrink-0 text-center font-mono text-sm font-semibold text-muted-foreground">
                      {formatOrdinal(entry.rank)}
                    </span>
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold">
                      {entry.profile.display_name}
                    </p>
                    <p className="font-mono text-sm font-semibold text-amber-700 dark:text-amber-200">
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
          title={
            adventure
              ? season
                ? t("leaderboard.noCharacters")
                : t("leaderboard.seasonStarting")
              : t("leaderboard.noMembersRanked")
          }
          description={
            adventure
              ? season
                ? t("leaderboard.noCharactersSeasonBody")
                : t("leaderboard.noCharactersStartingBody")
              : t("leaderboard.noMembersBody")
          }
          action={
            <Button asChild variant="gold">
              <Link to="/events">{t("leaderboard.seeEvents")}</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}

function isLeaderboardEmpty(entries: LeaderboardEntry[] | undefined): boolean {
  return entries !== undefined && entries.length === 0;
}
