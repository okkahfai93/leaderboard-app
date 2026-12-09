import { NavLink, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { LucideIcon } from "lucide-react";
import { CalendarCog, CalendarRange, BarChart3, MessageSquare, Settings2, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { cn } from "@/lib/utils";

const links: Array<{
  to: string;
  labelKey:
    | "organizer.overview"
    | "organizer.season"
    | "organizer.events"
    | "organizer.users"
    | "organizer.feedback"
    | "organizer.insights";
  icon: LucideIcon;
  end?: boolean;
  adminOnly?: boolean;
}> = [
  { to: "/organizer", labelKey: "organizer.overview", icon: ShieldCheck, end: true },
  { to: "/organizer/season", labelKey: "organizer.season", icon: Settings2 },
  { to: "/organizer/events", labelKey: "organizer.events", icon: CalendarRange },
  { to: "/organizer/admin/users", labelKey: "organizer.users", icon: Users, adminOnly: true },
  { to: "/organizer/feedback", labelKey: "organizer.feedback", icon: MessageSquare, adminOnly: true },
  { to: "/organizer/admin/insights", labelKey: "organizer.insights", icon: BarChart3, adminOnly: true },
];

export function OrganizerLayout() {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();
  const visibleLinks = links.filter((link) => {
    if (link.adminOnly) return isAdmin;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarCog className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
        {t("organizer.console")}
      </div>
      <nav className="-mx-1 flex gap-1 overflow-x-auto pb-1">
        {visibleLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )
            }
          >
            <link.icon className="h-4 w-4" />
            {t(link.labelKey)}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
