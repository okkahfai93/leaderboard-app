import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarDays, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/events", labelKey: "nav.events", icon: CalendarDays },
  { to: "/leaderboard", labelKey: "nav.leaderboard", icon: Trophy },
] as const;

export function SeasonTabs({ className }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <nav
      aria-label={t("nav.eventsAndLeaderboard")}
      className={cn("inline-flex items-center gap-0.5 rounded-xl bg-muted/60 p-1", className)}
    >
      {items.map(({ to, labelKey, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )
          }
        >
          <Icon className="h-4 w-4" />
          {t(labelKey)}
        </NavLink>
      ))}
    </nav>
  );
}
