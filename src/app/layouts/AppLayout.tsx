import { useEffect, useState } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ChevronDown,
  House,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { Logo } from "@/components/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AppVersion } from "@/components/AppVersion";
import { NotificationBell } from "@/features/notifications/NotificationBell";
import { CharacterBootstrap } from "@/features/profile/CharacterBootstrap";
import { useWhatsNewUnread } from "@/stores/whatsNew";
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
import { homePath } from "@/lib/modeHome";
import {
  ANALYTICS_SESSION_KEY,
  analyticsLanguage,
  analyticsMode,
  trackOnce,
} from "@/lib/analytics";

function navClass(active: boolean) {
  return cn(
    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
  );
}

export function AppLayout() {
  const { t } = useTranslation();
  const { session, profile, isOrganizer, signOut } = useAuth();
  const adventure = useAdventureMode();
  const whatsNewUnread = useWhatsNewUnread();
  const location = useLocation();
  const [feedbackPromptDismissed, setFeedbackPromptDismissed] = useState(() => {
    try {
      return window.sessionStorage.getItem("community-quest-feedback-prompt-dismissed") === "1";
    } catch {
      return false;
    }
  });

  function dismissFeedbackPrompt() {
    setFeedbackPromptDismissed(true);
    try {
      window.sessionStorage.setItem("community-quest-feedback-prompt-dismissed", "1");
    } catch {
      // Ignore storage failures; the prompt still dismisses for this page view.
    }
  }

  useEffect(() => {
    if (!session || !profile) return;
    trackOnce(
      `app_opened:${profile.id}`,
      "app_opened",
      { mode: analyticsMode(adventure), language: analyticsLanguage() },
      { sessionKey: `${ANALYTICS_SESSION_KEY}:app_opened:${profile.id}` },
    );
  }, [session, profile, adventure]);

  const initial = (profile?.display_name || session?.user.email || "?").slice(0, 1).toUpperCase();
  const profileLabel = adventure ? t("nav.character") : t("nav.profile");
  const ProfileIcon = adventure ? Sparkles : UserRound;
  const onSeasonHome =
    location.pathname === "/events" ||
    location.pathname.startsWith("/events/") ||
    location.pathname === "/leaderboard";
  const mainLinks = [
    { to: homePath(adventure), label: t("nav.home"), icon: House, season: true },
    { to: "/me", label: profileLabel, icon: ProfileIcon, season: false },
  ];
  const mobileLinks = [
    { to: homePath(adventure), label: t("nav.home"), icon: House, season: true },
    { to: "/me", label: profileLabel, icon: ProfileIcon, season: false },
    isOrganizer
      ? { to: "/organizer", label: t("nav.organizer"), icon: LayoutDashboard, season: false }
      : { to: "/feedback", label: t("nav.feedback"), icon: MessageSquare, season: false },
  ];
  const showFeedbackPrompt =
    Boolean(session) &&
    !feedbackPromptDismissed &&
    location.pathname !== "/feedback" &&
    !location.pathname.startsWith("/organizer");

  return (
    <div className="min-h-screen">
      <CharacterBootstrap />
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex min-h-[4rem] max-w-6xl items-center justify-between gap-3 px-4 py-2">
          <Logo className="min-w-0" />
          <nav className="hidden items-center gap-0.5 md:flex">
            {mainLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => navClass(link.season ? onSeasonHome : isActive)}
              >
                <link.icon className="h-4 w-4" />
                {link.label}
              </NavLink>
            ))}
            {isOrganizer && (
              <NavLink to="/organizer" className={({ isActive }) => navClass(isActive)}>
                <LayoutDashboard className="h-4 w-4" />
                {t("nav.organizer")}
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-2">
            {session && <NotificationBell />}
            <ThemeToggle />
            <LanguageSwitcher />
            {!session ? (
              <Button asChild variant="outline" size="sm">
                <Link to="/login">{t("nav.signIn")}</Link>
              </Button>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 p-1.5 pr-2 text-left transition-colors hover:bg-muted/70">
                    <span className="relative h-8 w-8 overflow-hidden rounded-lg border border-amber-400/40 bg-amber-400/10 dark:border-amber-300/20 dark:bg-amber-400/10">
                      <span className="grid h-full w-full place-items-center font-display text-sm font-semibold text-amber-700 dark:text-amber-200">
                        {initial}
                      </span>
                    </span>
                    <span className="hidden max-w-[120px] truncate text-sm font-medium sm:block">
                      {profile?.display_name ?? t("layout.member")}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="normal-case tracking-normal text-muted-foreground">
                    {session.user.email ??
                      (session.user.is_anonymous ? t("layout.guestSession") : t("layout.member"))}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/me">
                      <UserRound className="mr-2 h-4 w-4" />{" "}
                      {adventure ? t("layout.myCharacter") : t("layout.myProfile")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={homePath(adventure)}>
                      <House className="mr-2 h-4 w-4" /> {t("nav.home")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/feedback">
                      <MessageSquare className="mr-2 h-4 w-4" /> {t("layout.sendFeedback")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/whats-new">
                      <Megaphone className="mr-2 h-4 w-4" /> {t("nav.whatsNew")}
                      {whatsNewUnread && (
                        <>
                          <span
                            aria-hidden
                            className="ml-auto h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-300"
                          />
                          <span className="sr-only">{t("whatsNew.unread")}</span>
                        </>
                      )}
                    </Link>
                  </DropdownMenuItem>
                  {isOrganizer && (
                    <DropdownMenuItem asChild>
                      <Link to="/organizer">
                        <ShieldCheck className="mr-2 h-4 w-4" /> {t("layout.organizerConsole")}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void signOut()} className="text-red-700 focus:text-red-800 dark:text-red-300 dark:focus:text-red-200">
                    <LogOut className="mr-2 h-4 w-4" /> {t("nav.signOut")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>

      <main className="safe-bottom mx-auto max-w-6xl px-4 pb-24 pt-6 md:pb-12">
        <Outlet />
        {showFeedbackPrompt && (
          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 dark:border-amber-300/20 dark:bg-amber-400/[0.06] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-amber-400/40 bg-amber-400/10 text-amber-700 dark:border-amber-300/20 dark:bg-amber-400/10 dark:text-amber-200">
                <MessageSquare className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium">{t("layout.feedbackPromptTitle")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("layout.feedbackPromptBody")}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button asChild variant="gold" size="sm">
                <Link to="/feedback">
                  <Send className="h-3.5 w-3.5" /> {t("layout.shareFeedback")}
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={dismissFeedbackPrompt}
                aria-label={t("layout.dismissFeedbackPrompt")}
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
        <footer className="mt-10 border-t border-border/70 pt-4 text-center text-[11px] text-muted-foreground">
          <p>
            {adventure ? t("layout.footerAdventure") : t("layout.footerStandard")}
          </p>
          <Link to="/feedback" className="mt-1 inline-block transition-colors hover:text-foreground">
            {t("layout.sendFeedback")}
          </Link>
          <AppVersion className="mt-1 block" />
        </footer>
      </main>

      {session && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-xl md:hidden">
          <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-1.5">
            {mobileLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    "flex flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-colors",
                    (link.season ? onSeasonHome : isActive)
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-muted-foreground",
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
