import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowUpRight,
  CalendarCheck2,
  Crown,
  Flame,
  LockKeyhole,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { Character, LevelThreshold, Profile, Season, Title } from "@/types/db";
import { Avatar } from "@/features/profile/Avatar";
import { AdventureToggle } from "@/features/profile/AdventureToggle";
import { StatChip, StatMeter } from "@/components/StatChip";
import { TitleChip } from "@/components/TitleChip";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { formatOrdinal } from "@/lib/format";
import { statShort } from "@/i18n/catalog";
import {
  DEFAULT_LEVEL_THRESHOLDS,
  STAT_KEYS,
  highestStat,
  levelProgress,
  stageLabel,
  statTotal,
} from "@/lib/scoring";
import { cn } from "@/lib/utils";
import { useAdventureMode } from "@/lib/useAdventureMode";

export interface CharacterSheetProps {
  profile: Profile;
  character: Character | null;
  season: Season;
  titles: Array<Title & { awarded_at: string }>;
  thresholds: LevelThreshold[];
  rank?: number | null;
  canToggle?: boolean;
  showHistoryLink?: boolean;
  attendedEvents?: number;
}

function NextStageHint({ stage }: { stage: string }) {
  const { t } = useTranslation();
  if (stage === "awakened") {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/[0.06] px-3 py-2.5 text-xs text-cyan-800 dark:border-cyan-300/20 dark:text-cyan-100/90">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-700 dark:text-cyan-300" />
        {t("profile.nextStageAwakened")}
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/[0.06] px-3 py-2.5 text-xs text-amber-800 dark:border-amber-300/20 dark:text-amber-100/90">
      <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" />
      {t("profile.nextStageLocked")}
    </div>
  );
}

function TitlesSection({ titles }: { titles: Array<Title & { awarded_at?: string }> }) {
  const { t } = useTranslation();
  if (titles.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
        {t("profile.titlesEmpty")}
      </div>
    );
  }

  const groups: Array<{ key: Title["kind"]; label: string; items: typeof titles }> = [
    { key: "common", label: t("common.titles"), items: titles.filter((title) => title.kind === "common") },
    { key: "event", label: t("profile.eventTitles"), items: titles.filter((title) => title.kind === "event") },
    { key: "auto", label: t("common.achievements"), items: titles.filter((title) => title.kind === "auto") },
  ];

  return (
    <div className="space-y-2.5">
      {groups
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <div key={group.key}>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {group.label}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {group.items.map((title) => (
                <TitleChip key={`${title.id}-${title.awarded_at ?? ""}`} title={title} />
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}

export function CharacterSheet({
  profile,
  character,
  season,
  titles,
  thresholds,
  rank,
  canToggle = false,
  showHistoryLink = false,
  attendedEvents = 0,
}: CharacterSheetProps) {
  const viewerAdventure = useAdventureMode();
  const { t } = useTranslation();

  if (character?.status === "retired") {
    return (
      <div className="space-y-4">
        {canToggle && <AdventureToggle className="sm:max-w-sm" compact />}
        {viewerAdventure && profile.adventure_mode ? (
          <CharacterCard profile={profile} character={character} season={season} />
        ) : (
          <SeasonCard profile={profile} character={character} attendedEvents={attendedEvents} />
        )}
      </div>
    );
  }

  if (!viewerAdventure || !profile.adventure_mode) {
    return (
      <StandardPanel
        profile={profile}
        character={character}
        rank={rank}
        canToggle={canToggle}
        attendedEvents={attendedEvents}
      />
    );
  }

  if (!character) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6 sm:p-6 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-amber-600 dark:text-amber-300" />
          <h3 className="font-display text-lg font-semibold">{t("profile.noCharacterSeason")}</h3>
          <p className="text-sm text-muted-foreground">
            {t("profile.noCharacterSeasonBody")}
          </p>
          <Button asChild variant="gold">
            <Link to="/events">{t("events.title")}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const stats = character.stat_totals;
  const progress = levelProgress(character.positive_points, thresholds.length ? thresholds : DEFAULT_LEVEL_THRESHOLDS);
  const maxStat = Math.max(...STAT_KEYS.map((stat) => statTotal(stats, stat)), 10);

  return (
    <Card className="overflow-hidden">
      <div className="grid gap-0 md:grid-cols-[240px_1fr]">
        <div className="relative grid place-items-center border-b border-border bg-gradient-to-b from-muted/70 to-transparent p-5 md:border-b-0 md:border-r">
          <div className="relative aspect-[4/5] w-full max-w-[190px]">
            <Avatar seed={character.avatar_seed} stage={character.stage} stats={stats} />
            <div className="absolute inset-x-0 bottom-0 flex justify-center">
              <Badge variant="default" className="border-amber-400/40 bg-amber-400/15 text-amber-800 dark:border-amber-300/30 dark:text-amber-200">
                <Flame className="mr-1 h-3 w-3" /> {t("profile.levelValue", { level: character.level })}
              </Badge>
            </div>
          </div>
          <div className="mt-3 w-full text-center">
            <h2 className="truncate font-display text-xl font-semibold">{profile.display_name || t("common.unnamedAdventurer")}</h2>
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {stageLabel(character.stage)} · {season.label}
            </p>
            <div className="mt-3 flex items-center justify-center gap-3 text-sm">
              <span className="flex items-center gap-1 font-mono text-amber-700 dark:text-amber-200">
                <Trophy className="h-3.5 w-3.5" /> {character.positive_points} {t("profile.pts")}
              </span>
              {typeof rank === "number" && (
                <span className="text-muted-foreground">{formatOrdinal(rank)}</span>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow">{t("profile.seasonCharacterEyebrow")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("profile.positivePointsAcross", {
                  points: character.positive_points,
                  season: season.name,
                })}
              </p>
            </div>
            {canToggle && <AdventureToggle className="w-full sm:w-64" compact />}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">
                {t("profile.levelValue", { level: progress.level })}
              </span>
              <span className="text-muted-foreground">
                {progress.nextMin === null
                  ? t("profile.topOfCurveShort")
                  : t("profile.pointsToLevel", {
                      count: progress.pointsNeeded,
                      level: progress.level + 1,
                    })}
              </span>
            </div>
            <Progress value={progress.percent} />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>{progress.currentMin} {t("profile.pts")}</span>
              <span>{progress.nextMin ?? progress.currentMin} {t("profile.pts")}</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {STAT_KEYS.map((stat) => (
              <StatMeter key={stat} stat={stat} value={statTotal(stats, stat)} max={maxStat} />
            ))}
          </div>

          <NextStageHint stage={character.stage} />

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="eyebrow">{t("common.titles")}</p>
              <span className="text-[11px] text-muted-foreground">
                {t("profile.earned", { count: titles.length })}
              </span>
            </div>
            <TitlesSection titles={titles} />
          </div>

          {showHistoryLink && (
            <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
              <Link to="/me">
                {t("profile.awardHistoryLink")} <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function StandardPanel({
  profile,
  character,
  rank,
  canToggle,
  attendedEvents,
}: {
  profile: Profile;
  character: Character | null;
  rank?: number | null;
  canToggle: boolean;
  attendedEvents: number;
}) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">{t("profile.profileEyebrow")}</p>
            <CardTitle className="mt-1 text-xl">{profile.display_name || t("common.member")}</CardTitle>
          </div>
          {canToggle && <AdventureToggle className="w-full sm:w-64" compact />}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3">
          <Metric label={t("profile.points")} value={character?.positive_points ?? 0} icon={<Trophy className="h-3.5 w-3.5" />} />
          <Metric label={t("profile.rank")} value={typeof rank === "number" ? formatOrdinal(rank) : "—"} />
          <Metric label={t("profile.eventsCount")} value={attendedEvents} icon={<CalendarCheck2 className="h-3.5 w-3.5" />} />
        </div>
      </CardContent>
    </Card>
  );
}

export function CharacterCard({
  profile,
  character,
  season,
}: {
  profile: Profile;
  character: Character;
  season: Season;
}) {
  const { t } = useTranslation();
  const snapshot = character.snapshot;
  const stats = snapshot?.stat_totals ?? character.stat_totals;
  const finalPoints = snapshot?.points_final ?? character.points_final ?? character.positive_points;
  const finalRank = snapshot?.rank_final ?? character.rank_final;
  const retiredTitle = snapshot?.retired_title ?? t("profile.adventurer", { label: season.label });
  const titles = snapshot?.titles ?? [];
  const focus = highestStat(stats);
  const displayName = snapshot?.display_name ?? profile.display_name;

  return (
    <Card className="overflow-hidden border-amber-400/40 dark:border-amber-300/20">
      <div className="grid gap-0 md:grid-cols-[240px_1fr]">
        <div className="relative grid place-items-center border-b border-border bg-gradient-to-b from-amber-400/[0.08] to-transparent p-5 md:border-b-0 md:border-r">
          <div className="relative aspect-[4/5] w-full max-w-[190px]">
            <Avatar
              seed={snapshot?.avatar_seed ?? character.avatar_seed}
              stage={snapshot?.stage ?? character.stage}
              stats={stats}
            />
            <div className="absolute inset-x-0 bottom-0 flex justify-center">
              <Badge variant="default" className="border-amber-400/40 bg-amber-400/15 text-amber-800 dark:border-amber-300/30 dark:text-amber-200">
                {t("profile.retiredLabel")} · {season.label}
              </Badge>
            </div>
          </div>
          <p className="mt-3 text-center font-display text-lg font-semibold">{retiredTitle}</p>
          <p className="text-xs text-muted-foreground">{displayName}</p>
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <p className="eyebrow">{t("profile.characterCard")}</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">
              {t("profile.characterCardHeading", {
                level: snapshot?.level ?? character.level,
                stage: stageLabel(snapshot?.stage ?? character.stage),
              })}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("profile.cardStats", {
                points: finalPoints,
                rank: finalRank ? formatOrdinal(finalRank) : t("profile.unranked"),
                events: snapshot?.attended_events ?? 0,
                season: season.name,
              })}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {STAT_KEYS.map((stat) => (
              <div key={stat} className="surface-muted flex items-center justify-between p-3">
                <StatChip stat={stat} value={statTotal(stats, stat)} showName />
              </div>
            ))}
          </div>
          <div>
            <p className="eyebrow mb-2">{t("profile.seasonRecognition")}</p>
            <div className="flex flex-wrap gap-1.5">
              {titles.length === 0 ? (
                <span className="text-xs text-muted-foreground">{t("profile.noTitlesOnCard")}</span>
              ) : (
                titles.map((title) => (
                  <span
                    key={title}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/[0.07] px-2.5 py-1 text-xs text-amber-800 dark:border-amber-300/20 dark:text-amber-100"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    {title}
                  </span>
                ))
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("profile.retiredFrozen")}
          </p>
        </div>
      </div>
      <div className="border-t border-border px-5 py-3 text-center text-xs text-muted-foreground sm:px-6">
        {t("profile.focus", {
          stat: statShort(focus),
          seed: character.avatar_seed?.slice(0, 8) ?? "—",
        })}
      </div>
    </Card>
  );
}

export function SeasonCard({
  profile,
  character,
  attendedEvents,
}: {
  profile: Profile;
  character: Character;
  attendedEvents: number;
}) {
  const { t } = useTranslation();
  const snapshot = character.snapshot;
  const finalPoints = snapshot?.points_final ?? character.points_final ?? character.positive_points;
  const finalRank = snapshot?.rank_final ?? character.rank_final;
  const displayName = snapshot?.display_name ?? profile.display_name;
  const events = snapshot?.attended_events ?? attendedEvents;

  return (
    <Card className="border-amber-400/40 dark:border-amber-300/20">
      <CardHeader>
        <p className="eyebrow">{t("profile.finalStanding")}</p>
        <CardTitle className="mt-1 text-xl">{displayName}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3">
          <Metric label={t("profile.finalPoints")} value={finalPoints} icon={<Trophy className="h-3.5 w-3.5" />} />
          <Metric label={t("profile.finalRank")} value={finalRank ? formatOrdinal(finalRank) : "—"} />
          <Metric label={t("profile.eventsCount")} value={events} />
        </div>
      </CardContent>
    </Card>
  );
}

function Metric({
  label,
  value,
  icon,
}: {
  label: string;
  value: number | string;
  icon?: ReactNode;
}) {
  return (
    <div className={cn("surface-muted p-3")}>
      <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-1 font-display text-lg font-semibold">{value}</p>
    </div>
  );
}
