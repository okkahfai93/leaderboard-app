import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ExternalLink, History, IdCard, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthProvider";
import { AccountCard } from "@/features/auth/AccountCard";
import { CharacterSheet } from "@/features/profile/CharacterSheet";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, FullPageSpinner } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  invalidateAll,
  updateProfile,
  useCharacterBundle,
  useCharacterProgression,
  useCurrentSeason,
  useHistory,
  useLeaderboard,
  useSeasons,
} from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { statShort } from "@/i18n/catalog";
import { STAT_KEYS, stageLabel } from "@/lib/scoring";
import { useAdventureMode } from "@/lib/useAdventureMode";
import { usePageView } from "@/lib/analytics";
import type { CharacterProgression } from "@/types/db";

export function MePage() {
  const { t } = useTranslation();
  const { profile, session, refreshProfile } = useAuth();
  const adventure = useAdventureMode();
  const { data: currentSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;
  const { data: bundle, error, isLoading, mutate } = useCharacterBundle(profile?.id, season?.id);
  const { data: leaderboard } = useLeaderboard(season?.id);
  const rank = leaderboard?.find((entry) => entry.profile.id === profile?.id)?.rank ?? null;
  const { data: history } = useHistory(bundle?.character?.id);
  const { data: progression } = useCharacterProgression(bundle?.character?.id);

  usePageView(
    "retired_character_viewed",
    { surface: "own_profile" },
    {
      key: bundle?.character?.id ?? "retired-character",
      seasonId: bundle?.season?.id ?? null,
      enabled: bundle?.character?.status === "retired",
    },
  );

  if (!profile || !session) return <FullPageSpinner label={t("profile.loading")} />;
  if (isLoading) return <FullPageSpinner label={t("profile.loading")} />;
  if (error) return <ErrorState message={error.message} onRetry={() => void mutate()} />;

  if (!season) {
    return (
      <EmptyState
        title={t("profile.nothingYet")}
        description={
          adventure ? t("profile.nothingAdventure") : t("profile.nothingStandard")
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          adventure
            ? `${season.label} · ${season.status === "completed" ? t("events.retired") : t("events.active")}`
            : undefined
        }
        title={adventure ? t("profile.myCharacter") : t("profile.myProfile")}
        description={
          adventure ? t("profile.characterDescription") : t("profile.profileDescription")
        }
        actions={
          <Button asChild variant="outline">
            <Link to={`/profile/${profile.id}`}>
              <ExternalLink className="h-4 w-4" />{" "}
              {adventure ? t("profile.publicCard") : t("profile.publicProfile")}
            </Link>
          </Button>
        }
      />

      <AccountCard />

      {!bundle ? (
        <EmptyState
          title={adventure ? t("profile.characterNotCreated") : t("profile.noRecordYet")}
          description={
            adventure ? t("profile.characterNotCreatedBody") : t("profile.noRecordBody")
          }
          action={
            <Button asChild variant="gold">
              <Link to="/events">{t("events.title")}</Link>
            </Button>
          }
        />
      ) : (
        <>
          <CharacterSheet
            profile={profile}
            character={bundle.character}
            season={bundle.season}
            titles={bundle.titles}
            thresholds={bundle.thresholds}
            rank={rank}
            canToggle
            attendedEvents={bundle.attendedEvents}
          />

          {adventure && progression && <ProgressionBreakdown progression={progression} />}

          <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <History className="h-4 w-4 text-amber-600 dark:text-amber-300" /> {t("profile.awardHistory")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!history || history.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {t("profile.noAwards")}
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {history.map((award) => (
                      <li
                        key={award.id}
                        className="flex items-start gap-3 rounded-xl border border-border/70 bg-muted/40 p-3"
                      >
                        <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground">
                          {adventure
                            ? award.source === "attendance"
                              ? "A"
                              : award.source === "title"
                                ? "T"
                                : "★"
                            : award.source === "attendance"
                              ? "A"
                              : "P"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className={award.revoked_at ? "text-sm font-medium line-through opacity-60" : "text-sm font-medium"}>
                              {adventure
                                ? `${award.event_title ?? (award.source === "auto" ? t("profile.achievement") : t("profile.seasonAward"))}${award.title_name && award.source === "title" ? ` · ${award.title_name}` : ""}`
                                : (award.event_title ?? (award.source === "attendance" ? t("profile.participation") : t("profile.pointsAward")))}
                            </p>
                            {award.revoked_at && <Badge variant="destructive">{t("profile.revoked")}</Badge>}
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {formatDateTime(award.created_at)}
                            {award.revoked_at ? ` · ${t("profile.reversed")}` : ""}
                          </p>
                        </div>
                        <span className={award.revoked_at ? "font-mono text-sm text-muted-foreground line-through" : "font-mono text-sm text-amber-700 dark:text-amber-200"}>
                          +{award.points}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>

            <ProfileEditor currentName={profile.display_name} onSaved={refreshProfile} />
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600/80 dark:text-amber-300/80" />
            {adventure ? (
              <p>
                {t("profile.characterStatus", {
                  status:
                    bundle.character?.status === "retired"
                      ? t("profile.retiredLabel")
                      : stageLabel(bundle.character?.stage),
                  seed: bundle.character?.avatar_seed
                    ? t("profile.characterSeed", {
                        seed: bundle.character.avatar_seed.slice(0, 8),
                      })
                    : "",
                })}
              </p>
            ) : (
              <p>{t("profile.pointsNote")}</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ProgressionBreakdown({ progression }: { progression: CharacterProgression }) {
  const { t } = useTranslation();
  const { points, stats, attended_events: attended, stage, next_level_threshold: next } = progression;
  const unmet = progression.unmet_stages;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-300" /> {t("profile.howAddsUp")}
          </CardTitle>
          <Badge variant="muted">{stageLabel(stage)}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <BreakdownMetric label={t("profile.basePoints")} value={points.base} />
          <BreakdownMetric label={t("profile.titlePoints")} value={points.titles} />
          <BreakdownMetric label={t("profile.totalPoints")} value={points.total} />
          <BreakdownMetric label={t("profile.events")} value={attended} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {STAT_KEYS.map((stat) => (
            <div key={stat} className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-sm">
              <span className="text-muted-foreground">{statShort(stat)}</span>
              <span className="font-mono text-amber-700 dark:text-amber-200">
                {Number(stats.displayed[stat] ?? 0).toFixed(2)}
                <span className="ml-1 text-[11px] text-muted-foreground">
                  ({Number(stats.baseline[stat] ?? 1).toFixed(0)} base +{Number(stats.growth[stat] ?? 0).toFixed(2)})
                </span>
              </span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {next === null
            ? t("profile.topOfCurve")
            : t("profile.pointsToNext", { count: Math.max(0, next - points.total) })}{" "}
          {unmet.length > 0
            ? t("profile.unmetStages", { stages: unmet.map(stageLabel).join(", ") })
            : t("profile.allStagesMet")}
        </p>
      </CardContent>
    </Card>
  );
}

function BreakdownMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="surface-muted p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-lg font-semibold">{value}</p>
    </div>
  );
}

function ProfileEditor({ currentName, onSaved }: { currentName: string; onSaved: () => Promise<void> | void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(currentName);
  const [saving, setSaving] = useState(false);

  useEffect(() => setName(currentName), [currentName]);

  async function save() {
    setSaving(true);
    try {
      await updateProfile({ displayName: name.trim() });
      toast.success(t("profile.displayNameUpdated"));
      await onSaved();
      await invalidateAll();
    } catch (cause) {
      toast.error(t("profile.displayNameFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <IdCard className="h-4 w-4 text-amber-600 dark:text-amber-300" /> {t("profile.profile")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="profile-name">{t("profile.displayName")}</Label>
          <Input
            id="profile-name"
            value={name}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <Button onClick={() => void save()} disabled={saving || name.trim() === currentName || name.trim().length === 0} className="w-full" variant="outline">
          <Save className="h-4 w-4" /> {saving ? t("profile.saving") : t("profile.saveName")}
        </Button>
        <p className="text-xs text-muted-foreground">
          {t("profile.nameHelp")}
        </p>
      </CardContent>
    </Card>
  );
}
