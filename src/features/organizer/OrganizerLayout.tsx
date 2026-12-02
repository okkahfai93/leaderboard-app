import { NavLink, Outlet } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { CalendarCog, CalendarRange, ListChecks, MessageSquare, Settings2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { cn } from "@/lib/utils";
import { useAdventureMode } from "@/lib/useAdventureMode";

const links: Array<{
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  adminOnly?: boolean;
  adventureOnly?: boolean;
}> = [
  { to: "/organizer", label: "Overview", icon: ShieldCheck, end: true },
  { to: "/organizer/season", label: "Season", icon: Settings2 },
  { to: "/organizer/events", label: "Events", icon: CalendarRange },
  { to: "/organizer/mappings", label: "Mappings", icon: ListChecks, adventureOnly: true },
  { to: "/organizer/feedback", label: "Feedback", icon: MessageSquare, adminOnly: true },
];

export function OrganizerLayout() {
  const adventure = useAdventureMode();
  const { isAdmin } = useAuth();
  const visibleLinks = links.filter((link) => {
    if (link.adminOnly) return isAdmin;
    if (link.adventureOnly) return adventure;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarCog className="h-3.5 w-3.5 text-amber-300" />
        Organizer console · one community, one auto-running season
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
                  ? "bg-white/10 text-foreground"
                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
              )
            }
          >
            <link.icon className="h-4 w-4" />
            {link.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
