import { NavLink, Outlet, Link } from "react-router-dom";
import {
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { Logo } from "@/components/Logo";
import { CharacterBootstrap } from "@/features/profile/CharacterBootstrap";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useAdventureMode } from "@/lib/useAdventureMode";

function navClass(active: boolean) {
  return cn(
    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    active ? "bg-white/10 text-foreground" : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
  );
}

export function AppLayout() {
  const { session, profile, isOrganizer, signOut } = useAuth();
  const adventure = useAdventureMode();
  const initial = (profile?.display_name || session?.user.email || "?").slice(0, 1).toUpperCase();
  const profileLabel = adventure ? "Character" : "Profile";
  const ProfileIcon = adventure ? Sparkles : UserRound;
  const mainLinks = [
    { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
    { to: "/events", label: "Events", icon: CalendarDays },
    { to: "/me", label: profileLabel, icon: ProfileIcon },
  ];
  const mobileLinks = [
    { to: "/leaderboard", label: "Board", icon: Trophy },
    { to: "/events", label: "Events", icon: CalendarDays },
    { to: "/me", label: profileLabel, icon: ProfileIcon },
  ];

  return (
    <div className="min-h-screen">
      <CharacterBootstrap />
      <header className="sticky top-0 z-40 border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Logo />
          <nav className="hidden items-center gap-0.5 md:flex">
            {mainLinks.map((link) => (
              <NavLink key={link.to} to={link.to} className={({ isActive }) => navClass(isActive)}>
                <link.icon className="h-4 w-4" />
                {link.label}
              </NavLink>
            ))}
            {isOrganizer && (
              <NavLink to="/organizer" className={({ isActive }) => navClass(isActive)}>
                <LayoutDashboard className="h-4 w-4" />
                Organizer
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-2">
            {!session ? (
              <Button asChild variant="outline" size="sm">
                <Link to="/login">Sign in</Link>
              </Button>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-1.5 pr-2 text-left transition-colors hover:bg-white/[0.06]">
                    <span className="relative h-8 w-8 overflow-hidden rounded-lg border border-amber-300/20 bg-amber-400/10">
                      <span className="grid h-full w-full place-items-center font-display text-sm font-semibold text-amber-200">
                        {initial}
                      </span>
                    </span>
                    <span className="hidden max-w-[120px] truncate text-sm font-medium sm:block">
                      {profile?.display_name ?? "Member"}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="normal-case tracking-normal text-muted-foreground">
                    {session.user.email ??
                      (session.user.is_anonymous ? "Guest session · this device" : "Member")}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/me">
                      <UserRound className="mr-2 h-4 w-4" /> {adventure ? "My character" : "My profile"}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/leaderboard">
                      <Trophy className="mr-2 h-4 w-4" /> Leaderboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/feedback">
                      <MessageSquare className="mr-2 h-4 w-4" /> Send feedback
                    </Link>
                  </DropdownMenuItem>
                  {isOrganizer && (
                    <DropdownMenuItem asChild>
                      <Link to="/organizer">
                        <ShieldCheck className="mr-2 h-4 w-4" /> Organizer console
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void signOut()} className="text-red-300 focus:text-red-200">
                    <LogOut className="mr-2 h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>

      <main className="safe-bottom mx-auto max-w-6xl px-4 pb-24 pt-6 md:pb-12">
        <Outlet />
        <footer className="mt-10 border-t border-white/5 pt-4 text-center text-[11px] text-muted-foreground">
          <p>
            {adventure
              ? "Community Quest · seasonal points and characters · Adventure Mode is presentation only"
              : "Community Quest · community points, events, and standings"}
          </p>
          <Link to="/feedback" className="mt-1 inline-block transition-colors hover:text-foreground">
            Send feedback
          </Link>
        </footer>
      </main>

      {session && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-background/90 backdrop-blur-xl md:hidden">
          <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-1.5">
            {mobileLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    "flex flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-colors",
                    isActive ? "text-amber-300" : "text-muted-foreground",
                  )
                }
              >
                <link.icon className="h-5 w-5" />
                {link.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
