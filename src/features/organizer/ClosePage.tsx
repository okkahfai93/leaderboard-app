import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, DoorClosed, DoorOpen, Trophy, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, FullPageSpinner, Spinner } from "@/components/States";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  closeSeason,
  invalidateAll,
  useCurrentSeason,
  useEvents,
  useLeaderboard,
  useSeasons,
} from "@/lib/api";
import { formatDate, formatOrdinal } from "@/lib/format";
import { useAdventureMode } from "@/lib/useAdventureMode";
import type { CloseSeasonResult } from "@/types/db";

export function ClosePage() {
  const adventure = useAdventureMode();
  const { data: currentSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;
  const { data: leaderboard, error, isLoading, mutate } = useLeaderboard(season?.id);
  const { data: events } = useEvents(season?.id);
  const [closing, setClosing] = useState(false);
  const [result, setResult] = useState<CloseSeasonResult | null>(null);

  async function close() {
    if (!season) return;
    setClosing(true);
    try {
      const outcome = await closeSeason(season.id);
      setResult(outcome);
      await Promise.all([mutate(), invalidateAll()]);
      toast.success(outcome.already_closed ? "Season was already closed" : "Season closed", {
        description: `${outcome.retired_characters} ${adventure ? "character cards" : "final standings"} written.`,
      });
    } catch (cause) {
      toast.error("Could not close the season", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setClosing(false);
    }
  }

  if (isLoading && !leaderboard) return <FullPageSpinner label="Loading season summary" />;
  if (error) return <ErrorState message={error.message} onRetry={() => void mutate()} />;
  if (!season) {
    return (
      <EmptyState
        title="No season to close"
        description="Create the pilot season first."
        action={
          <Button asChild variant="gold">
            <Link to="/organizer/season">Season setup</Link>
          </Button>
        }
      />
    );
  }

  const completed = season.status === "completed" || result?.already_closed;
  const activeEvents = (events ?? []).filter((event) => event.status !== "completed");
  const totalPoints = leaderboard?.reduce((sum, entry) => sum + entry.character.positive_points, 0) ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${season.label} · ${season.name}`}
        title="Close season"
        description={
          adventure
            ? "Freeze standings, assign final ranks, and write an immutable character snapshot for every active character."
            : "Freeze standings, assign final ranks, and record the final result for every active member."
        }
      />

      {completed ? (
        <Card className="border-emerald-400/20 bg-emerald-400/[0.03]">
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center gap-2 text-emerald-200">
              <CheckCircle2 className="h-5 w-5" />
              <p className="font-display text-lg font-semibold">This season is retired</p>
            </div>
            <p className="text-sm text-muted-foreground">
              {adventure
                ? "Standings are frozen and cards are written for both Adventure and Standard Mode. Closing again is idempotent."
                : "Standings are frozen and final results are recorded for every member. Closing again is idempotent."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="gold">
                <Link to="/leaderboard">View final standings</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/me">{adventure ? "My card" : "My profile"}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Alert variant="warning">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Closing is frozen for the MVP</AlertTitle>
          <AlertDescription>
            After close, awards are rejected and characters cannot be un-retired. Reopening a season
            is out of scope. Make corrections before closing.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Summary icon={<Users className="h-4 w-4" />} label="Members" value={leaderboard?.length ?? 0} />
        <Summary icon={<Trophy className="h-4 w-4" />} label="Points awarded" value={totalPoints} />
        <Summary icon={<DoorOpen className="h-4 w-4" />} label="Events still open" value={activeEvents.length} />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Final standings preview</CardTitle>
            <Badge variant="muted">{formatDate(season.ends_at)}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {(leaderboard?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No members have been recorded this season.</p>
          ) : (
            leaderboard?.map((entry) => (
              <div key={entry.character.id} className="flex items-center justify-between gap-3 border-b border-white/5 py-2 last:border-0">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="w-8 font-mono text-xs text-muted-foreground">{formatOrdinal(entry.rank)}</span>
                  <span className="truncate text-sm">{entry.profile.display_name}</span>
                  {adventure && (
                    <Badge variant="outline" className="hidden sm:inline-flex">
                      Lv {entry.character.level} · {entry.character.stage}
                    </Badge>
                  )}
                </div>
                <span className="font-mono text-sm text-amber-200">{entry.character.positive_points} pts</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {!completed && (
        <Card>
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-display text-lg font-semibold">Ready to retire {season.label}?</p>
              <p className="text-sm text-muted-foreground">
                {leaderboard?.length ?? 0} {adventure ? "cards" : "members"} will be finalized. This
                action closes the season immediately.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="lg" disabled={closing}>
                  {closing ? <Spinner /> : <DoorClosed className="h-4 w-4" />}
                  {closing ? "Closing" : "Close season"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Close {season.label} permanently?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {adventure
                      ? "Standings and character snapshots become immutable. Members still see their Season Card and Character Card, but no further awards can be recorded."
                      : "Standings become immutable. Members still see their final points and rank, but no further awards can be recorded."}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => void close()}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Close season
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Summary({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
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
