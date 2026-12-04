import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdventureMode } from "@/lib/useAdventureMode";
import { homePath } from "@/lib/modeHome";

export function NotFoundPage() {
  const { t } = useTranslation();
  const adventure = useAdventureMode();

  return (
    <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-4 text-center">
      <div className="space-y-4">
        <Compass className="mx-auto h-10 w-10 text-amber-600 dark:text-amber-300" />
        <h1 className="font-display text-2xl font-semibold">{t("pages.notFoundTitle")}</h1>
        <p className="text-sm text-muted-foreground">{t("pages.notFoundBody")}</p>
        <Button asChild variant="gold">
          <Link to={homePath(adventure)}>
            {adventure ? t("common.backToLeaderboard") : t("common.backToEvents")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
