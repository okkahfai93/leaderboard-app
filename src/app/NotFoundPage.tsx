import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdventureMode } from "@/lib/useAdventureMode";
import { homePath } from "@/lib/modeHome";

export function NotFoundPage() {
  const adventure = useAdventureMode();

  return (
    <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-4 text-center">
      <div className="space-y-4">
        <Compass className="mx-auto h-10 w-10 text-amber-300" />
        <h1 className="font-display text-2xl font-semibold">This path is not on the map</h1>
        <p className="text-sm text-muted-foreground">
          The page may have moved, or the link may belong to a retired season.
        </p>
        <Button asChild variant="gold">
          <Link to={homePath(adventure)}>
            {adventure ? "Back to the leaderboard" : "Back to events"}
          </Link>
        </Button>
      </div>
    </div>
  );
}
