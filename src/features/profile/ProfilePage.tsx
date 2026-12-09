import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, EyeOff, Sparkles } from "lucide-react";
import { CharacterSheet } from "@/features/profile/CharacterSheet";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, FullPageSpinner } from "@/components/States";
import { Button } from "@/components/ui/button";
import { useCharacterBundle, useCurrentSeason, useLeaderboard, useSeasons } from "@/lib/api";
import { formatOrdinal } from "@/lib/format";
import { useAdventureMode } from "@/lib/useAdventureMode";
import { homeLabel, homePath } from "@/lib/modeHome";
import { usePageView } from "@/lib/analytics";

export function ProfilePage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const adventure = useAdventureMode();
  const { data: currentSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;
  const { data: bundle, error, isLoading, mutate } = useCharacterBundle(id, season?.id);
  const { data: leaderboard } = useLeaderboard(season?.id);
  const rank = leaderboard?.find((entry) => entry.profile.id === id)?.rank ?? null;

  usePageView(
    "retired_character_viewed",
    { surface: "other_profile" },
    {
      key: bundle?.character?.id ?? "retired-character",
      seasonId: bundle?.season?.id ?? null,
      enabled: bundle?.character?.status === "retired",
    },
  );

  if (isLoading) {
    return (
      <FullPageSpinner
        label={adventure ? t("profile.loadingCharacter") : t("profile.loadingProfile")}
      />
    );
  }
  if (error) return <ErrorState message={error.message} onRetry={() => void mutate()} />;
  if (!bundle) {
    return (
      <EmptyState
        title={t("profile.memberNotFound")}
        description={t("profile.profileUnavailable")}
      />
    );
  }
  if (!season)
    return (
      <EmptyState
        title={t("profile.noStandings")}
        description={t("profile.noStandingsBody")}
      />
    );

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link to={homePath(adventure)}>
          <ArrowLeft className="h-4 w-4" /> {homeLabel(adventure)}
        </Link>
      </Button>

      <PageHeader
        eyebrow={
          adventure
            ? `${season.label} · ${season.status === "completed" ? t("profile.retiredCard") : t("profile.seasonCharacter")}`
            : undefined
        }
        title={
          bundle.profile.display_name ||
          (adventure ? t("profile.seasonMember") : t("common.member"))
        }
        description={
          adventure ? t("profile.memberCharacter") : t("profile.memberProfile")
        }
        actions={
          rank && (
            <div className="surface px-4 py-2 text-right">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {adventure ? t("profile.seasonRank") : t("profile.rank")}
              </p>
              <p className="font-display text-xl font-semibold">{formatOrdinal(rank)}</p>
            </div>
          )
        }
      />

      {!bundle.character ? (
        <EmptyState
          title={adventure ? t("profile.noCharacterYet") : t("profile.noPointsYet")}
          description={
            adventure ? t("profile.noCharacterBody") : t("profile.noPointsBody")
          }
          icon={<EyeOff className="h-6 w-6" />}
        />
      ) : (
        <CharacterSheet
          profile={bundle.profile}
          character={bundle.character}
          season={bundle.season}
          titles={bundle.titles}
          thresholds={bundle.thresholds}
          rank={rank}
          attendedEvents={bundle.attendedEvents}
        />
      )}

      <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600/80 dark:text-amber-300/80" />
        {adventure ? (
          <p>{t("profile.presentationNote")}</p>
        ) : (
          <p>{t("profile.presentationNoteStandard")}</p>
        )}
      </div>
    </div>
  );
}
