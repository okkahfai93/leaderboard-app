import type { ReactNode } from "react";
import { Link } from "react-router-dom";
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
import { AdventureToggle, StandardModeHint } from "@/features/profile/AdventureToggle";
import { StatChip, StatMeter } from "@/components/StatChip";
import { TitleChip } from "@/components/TitleChip";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { formatOrdinal } from "@/lib/format";
import {
  DEFAULT_LEVEL_THRESHOLDS,
  STAT_KEYS,
  highestStat,
  levelProgress,
  stageLabel,
  statTotal,
} from "@/lib/scoring";
import { cn } from "@/lib/utils";

export interface CharacterSheetProps {
  profile: Profile;
  character: Character | null;
  season: Season;
  titles: Array<Title & { awarded_at: string }>;
  thresholds: LevelThreshold[];
  rank?: number | null;
  canToggle?: boolean;
  showHistoryLink?: boolean;
}

function NextStageHint({ level }: { level: number }) {
  if (level >= 3) {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-cyan-300/20 bg-cyan-400/[0.06] px-3 py-2.5 text-xs text-cyan-100/90">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
        Apprentice stage reached. The next visible evolution is parked for a future season.
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2.5 text-xs text-amber-100/90">
      <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
      Reach Level 3 to unlock the Apprentice stage and its visible avatar evolution.
    </div>
  );
}

function TitlesSection({ titles }: { titles: Array<Title & { awarded_at?: string }> }) {
  if (titles.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-xs text-muted-foreground">
        Titles appear here after your first award.
      </div>
    );
  }

  const groups: Array<{ key: Title["kind"]; label: string; items: typeof titles }> = [
    { key: "common", label: "Role titles", items: titles.filter((title) => title.kind === "common") },
    { key: "event", label: "Event titles", items: titles.filter((title) => title.kind === "event") },
    { key: "auto", label: "Achievements", items: titles.filter((title) => title.kind === "auto") },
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
}: CharacterSheetProps) {
  if (character?.status === "retired") {
    return (
      <div className="space-y-4">
        {canToggle && <AdventureToggle className="sm:max-w-sm" compact />}
        {profile.adventure_mode ? (
          <CharacterCard profile={profile} character={character} season={season} />
        ) : (
          <SeasonCard profile={profile} character={character} season={season} />
        )}
      </div>
    );
  }

  if (!profile.adventure_mode) {
    return (
      <StandardPanel
        profile={profile}
        character={character}
        season={season}
        rank={rank}
        canToggle={canToggle}
        titles={titles}
      />
    );
  }

  if (!character) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-amber-300" />
          <h3 className="font-display text-lg font-semibold">No character for this season yet</h3>
          <p className="text-sm text-muted-foreground">
            A character is created lazily on your first visit or first award. RSVP to an event to
            get started.
          </p>
          <Button asChild variant="gold">
            <Link to="/events">See events</Link>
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
        <div className="relative grid place-items-center border-b border-white/10 bg-gradient-to-b from-white/[0.055] to-transparent p-5 md:border-b-0 md:border-r">
          <div className="relative aspect-[4/5] w-full max-w-[190px]">
            <Avatar seed={character.avatar_seed} stage={character.stage} stats={stats} />
            <div className="absolute inset-x-0 bottom-0 flex justify-center">
              <Badge variant="default" className="border-amber-300/30 bg-amber-400/15 text-amber-200">
                <Flame className="mr-1 h-3 w-3" /> Level {character.level}
              </Badge>
            </div>
          </div>
          <div className="mt-3 w-full text-center">
            <h2 className="truncate font-display text-xl font-semibold">{profile.display_name || "Unnamed adventurer"}</h2>
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {stageLabel(character.stage)} · {season.label}
            </p>
            <div className="mt-3 flex items-center justify-center gap-3 text-sm">
              <span className="flex items-center gap-1 font-mono text-amber-200">
                <Trophy className="h-3.5 w-3.5" /> {character.positive_points} pts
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
              <p className="eyebrow">Season character</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {character.positive_points} positive points across {season.name}.
              </p>
            </div>
            {canToggle && <AdventureToggle className="w-full sm:w-64" compact />}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">Level {progress.level}</span>
              <span className="text-muted-foreground">
                {progress.nextMin === null
                  ? "Top of the pilot curve"
                  : `${progress.pointsNeeded} pts to Level ${progress.level + 1}`}
              </span>
            </div>
            <Progress value={progress.percent} />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>{progress.currentMin} pts</span>
              <span>{progress.nextMin ?? progress.currentMin} pts</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {STAT_KEYS.map((stat) => (
              <StatMeter key={stat} stat={stat} value={statTotal(stats, stat)} max={maxStat} />
            ))}
          </div>

          <NextStageHint level={character.level} />

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="eyebrow">Titles</p>
              <span className="text-[11px] text-muted-foreground">{titles.length} earned</span>
            </div>
            <TitlesSection titles={titles} />
          </div>

          {showHistoryLink && (
            <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
              <Link to="/me">
                Award history <ArrowUpRight className="h-3.5 w-3.5" />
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
  season,
  rank,
  canToggle,
  titles,
}: {
  profile: Profile;
  character: Character | null;
  season: Season;
  rank?: number | null;
  canToggle: boolean;
  titles: Array<Title & { awarded_at: string }>;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Standard Mode</p>
            <CardTitle className="mt-1 text-xl">{profile.display_name || "Season member"}</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {season.label} · {season.name}
            </p>
          </div>
          {canToggle && <AdventureToggle className="w-full sm:w-64" compact />}
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Metric label="Points" value={character?.positive_points ?? 0} icon={<Trophy className="h-3.5 w-3.5" />} />
          <Metric label="Rank" value={typeof rank === "number" ? formatOrdinal(rank) : "—"} />
          <Metric
            label="Events"
            value={character?.snapshot?.attended_events ?? "—"}
            icon={<CalendarCheck2 className="h-3.5 w-3.5" />}
          />
          <Metric label="Titles" value={titles.length} icon={<Crown className="h-3.5 w-3.5" />} />
        </div>
        <StandardModeHint />
        {titles.length > 0 && <TitlesSection titles={titles} />}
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
  const snapshot = character.snapshot;
  const stats = snapshot?.stat_totals ?? character.stat_totals;
  const finalPoints = snapshot?.points_final ?? character.points_final ?? character.positive_points;
  const finalRank = snapshot?.rank_final ?? character.rank_final;
  const retiredTitle = snapshot?.retired_title ?? `${season.label} Adventurer`;
  const titles = snapshot?.titles ?? [];
  const focus = highestStat(stats);
  const displayName = snapshot?.display_name ?? profile.display_name;

  return (
    <Card className="overflow-hidden border-amber-300/20">
      <div className="grid gap-0 md:grid-cols-[240px_1fr]">
        <div className="relative grid place-items-center border-b border-white/10 bg-gradient-to-b from-amber-400/[0.08] to-transparent p-5 md:border-b-0 md:border-r">
          <div className="relative aspect-[4/5] w-full max-w-[190px]">
            <Avatar
              seed={snapshot?.avatar_seed ?? character.avatar_seed}
              stage={snapshot?.stage ?? character.stage}
              stats={stats}
            />
            <div className="absolute inset-x-0 bottom-0 flex justify-center">
              <Badge variant="default" className="border-amber-300/30 bg-amber-400/15 text-amber-200">
                Retired · {season.label}
              </Badge>
            </div>
          </div>
          <p className="mt-3 text-center font-display text-lg font-semibold">{retiredTitle}</p>
          <p className="text-xs text-muted-foreground">{displayName}</p>
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <p className="eyebrow">Character card</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">
              Level {snapshot?.level ?? character.level} · {stageLabel(snapshot?.stage ?? character.stage)}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {finalPoints} pts · {finalRank ? formatOrdinal(finalRank) : "Unranked"} ·{" "}
              {snapshot?.attended_events ?? 0} events · {season.name}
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
            <p className="eyebrow mb-2">Season recognition</p>
            <div className="flex flex-wrap gap-1.5">
              {titles.length === 0 ? (
                <span className="text-xs text-muted-foreground">No titles on this card.</span>
              ) : (
                titles.map((title) => (
                  <span
                    key={title}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-400/[0.07] px-2.5 py-1 text-xs text-amber-100"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    {title}
                  </span>
                ))
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Retired characters are frozen. The next season starts a new Level 1 character; the
            account keeps this card.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-3 text-center text-xs text-muted-foreground sm:px-6">
        Focus: {focus.toUpperCase()} · Character seed {character.avatar_seed?.slice(0, 8) ?? "—"}
      </div>
    </Card>
  );
}

export function SeasonCard({
  profile,
  character,
  season,
}: {
  profile: Profile;
  character: Character;
  season: Season;
}) {
  const snapshot = character.snapshot;
  const finalPoints = snapshot?.points_final ?? character.points_final ?? character.positive_points;
  const finalRank = snapshot?.rank_final ?? character.rank_final;
  const displayName = snapshot?.display_name ?? profile.display_name;
  return (
    <Card className="border-amber-300/20">
      <CardHeader>
        <p className="eyebrow">Season card · Standard Mode</p>
        <CardTitle className="mt-1 text-xl">{displayName}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {season.label} · {season.name} · Retired
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Metric label="Final points" value={finalPoints} icon={<Trophy className="h-3.5 w-3.5" />} />
          <Metric label="Final rank" value={finalRank ? formatOrdinal(finalRank) : "—"} />
          <Metric label="Events" value={snapshot?.attended_events ?? 0} />
          <Metric label="Titles" value={snapshot?.titles?.length ?? 0} />
        </div>
        <div className="rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2.5 text-sm text-amber-100">
          {snapshot?.retired_title ?? `${season.label} Adventurer`}
        </div>
        <p className="text-xs text-muted-foreground">
          Standard Mode receives the same season artifact. Adventure Mode adds stats, level, and
          the character portrait.
        </p>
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
