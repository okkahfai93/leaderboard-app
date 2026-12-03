import { Link, useParams } from "react-router-dom";
import { ArrowLeft, EyeOff, Sparkles } from "lucide-react";
import { CharacterSheet } from "@/features/profile/CharacterSheet";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, FullPageSpinner } from "@/components/States";
import { Button } from "@/components/ui/button";
import { useCharacterBundle, useCurrentSeason, useLeaderboard, useSeasons } from "@/lib/api";
import { formatOrdinal } from "@/lib/format";
import { useAdventureMode } from "@/lib/useAdventureMode";
import { homeLabel, homePath } from "@/lib/modeHome";

export function ProfilePage() {
  const { id } = useParams();
  const adventure = useAdventureMode();
  const { data: currentSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;
  const { data: bundle, error, isLoading, mutate } = useCharacterBundle(id, season?.id);
  const { data: leaderboard } = useLeaderboard(season?.id);
  const rank = leaderboard?.find((entry) => entry.profile.id === id)?.rank ?? null;

  if (isLoading) return <FullPageSpinner label={adventure ? "Loading character" : "Loading profile"} />;
  if (error) return <ErrorState message={error.message} onRetry={() => void mutate()} />;
  if (!bundle) return <EmptyState title="Member not found" description="This profile is unavailable." />;
  if (!season)
    return (
      <EmptyState
        title="No standings yet"
        description="The organizer has not opened the community standings."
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
            ? `${season.label} · ${season.status === "completed" ? "Retired card" : "Season character"}`
            : undefined
        }
        title={bundle.profile.display_name || (adventure ? "Season member" : "Member")}
        description={
          adventure
            ? bundle.profile.adventure_mode
              ? "Adventure Mode member. Stats, level, and avatar are visible."
              : "Standard Mode member. Points and rank are visible; stats and avatar are private."
            : "Member profile. Points and rank."
        }
        actions={
          rank && (
            <div className="surface px-4 py-2 text-right">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {adventure ? "Season rank" : "Rank"}
              </p>
              <p className="font-display text-xl font-semibold">{formatOrdinal(rank)}</p>
            </div>
          )
        }
      />

      {!bundle.character ? (
        <EmptyState
          title={adventure ? "No character yet" : "No points yet"}
          description={
            adventure
              ? "This member has not joined an event in the active season."
              : "This member has not joined an event this season."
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

      <div className="flex items-start gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5 text-xs text-muted-foreground">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300/80" />
        {adventure ? (
          <p>
            Adventure Mode changes presentation only. The leaderboard, points, awards, and season
            close are identical in both modes.
          </p>
        ) : (
          <p>Points and rank are shared. Adventure Mode only changes presentation.</p>
        )}
      </div>
    </div>
  );
}
