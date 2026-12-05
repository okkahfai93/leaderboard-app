# Navigation Consolidation: Home Hub + Tabs

## Goal

Reduce the desktop top navigation from up to 5 links (Events, Leaderboard, Profile/Character, Feedback, Organizer) to at most 3 (Home, Profile/Character, Organizer) by grouping Events and Leaderboard into one Home hub with in-page tabs. Keep all existing routes working.

## Decisions

- **Top-level label:** `Home` (reuses existing `nav.home` key).
- **Hub contents:** tabs labeled `Events` and `Leaderboard`, rendered as route links (`/events`, `/leaderboard`).
- **Top nav (desktop):** Home, Profile/Character, Organizer (organizer only). Feedback is removed from the top nav; it remains in the account menu, footer, and feedback prompt.
- **Mobile bottom bar:** always 3 items.
  - Members: Home, Profile/Character, Feedback.
  - Organizers: Home, Profile/Character, Organizer.
- **Routes unchanged.** `/events`, `/events/:id`, `/leaderboard` all keep their URLs and guards.
- **Home active state:** active on `/events`, `/events/*`, and `/leaderboard`, regardless of which tab is selected.
- **Tabs placement:** only on the two hub index pages (`EventsPage`, `LeaderboardPage`), above their `PageHeader`. Event detail does not render the tabs.
- Remove the now-redundant cross-link action buttons between the two pages (tabs replace them).

## Files and Changes

### 1. New `src/components/SeasonTabs.tsx`

Create a small segmented route tab bar:

```tsx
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
    <nav aria-label={t("nav.home")} className={cn("inline-flex items-center gap-0.5 rounded-xl bg-muted/60 p-1", className)}>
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
```

### 2. `src/app/layouts/AppLayout.tsx`

- Replace `homeLinks` + `mainLinks` with a single season/home entry plus profile:

```ts
const mainLinks = [
  { to: homePath(adventure), label: t("nav.home"), icon: House, season: true },
  { to: "/me", label: profileLabel, icon: ProfileIcon },
];
```

- Import `House` from `lucide-react`. Keep `CalendarDays`/`Trophy` only if still used elsewhere in the file; otherwise remove.
- Compute a section-active flag from `location`:

```ts
const onSeasonHome =
  location.pathname === "/events" ||
  location.pathname.startsWith("/events/") ||
  location.pathname === "/leaderboard";
```

- Desktop `NavLink` rendering: for the season entry use `navClass(onSeasonHome)` instead of `isActive`; keep normal `isActive` for the other links.

```tsx
<NavLink
  key={link.to}
  to={link.to}
  className={({ isActive }) => navClass(link.season ? onSeasonHome : isActive)}
>
```

- Organizer link stays top-level and conditional as today.
- Remove the Feedback link from the desktop `<nav>`.
- Mobile links: build exactly 3 based on role:

```ts
const mobileLinks = [
  { to: homePath(adventure), label: t("nav.home"), icon: House, season: true },
  { to: "/me", label: profileLabel, icon: ProfileIcon },
  isOrganizer
    ? { to: "/organizer", label: t("nav.organizer"), icon: LayoutDashboard }
    : { to: "/feedback", label: t("nav.feedback"), icon: MessageSquare },
];
```

- Change the mobile bottom bar grid from `grid-cols-4` to `grid-cols-3`; apply `onSeasonHome` for the season item's active styling.
- Account dropdown: replace the `homeLinks.map(...)` block with one item linking to `homePath(adventure)` labeled `t("nav.home")`. Keep My profile, Send feedback, Organizer, Sign out.
- Leave `showFeedbackPrompt`, footer link, and auth behavior unchanged.

### 3. `src/features/events/EventsPage.tsx`

- Import and render `<SeasonTabs />` as the first child of the page container, above `<PageHeader>`.
- Remove the non-organizer fallback action (`Button` linking to `/leaderboard`) from `PageHeader.actions`; keep the organizer "Manage events" action and the empty-state organizer action.
- Remove any imports that become unused (`Link` may still be used by the organizer action/empty state; verify).

### 4. `src/features/leaderboard/LeaderboardPage.tsx`

- Import and render `<SeasonTabs />` as the first child of the page container, above `<PageHeader>`.
- Remove the `/events` action button from `PageHeader.actions`; keep the join QR button.
- Remove the now-unused `CalendarDays` import. Keep `Button` (still used by the empty state).

### 5. i18n: `src/i18n/locales/en.ts`, `src/i18n/locales/zh-CN.ts`

- No new keys are required: `nav.home`, `nav.events`, `nav.leaderboard`, `nav.profile`, `nav.character`, `nav.organizer`, and `nav.feedback` already exist.
- Remove the now-unused `nav.board` key from both locale files (it was only used by the old mode-swapping mobile labels).

### 6. Docs and changelog (required by AGENTS.md)

- `CHANGELOG.md`: under `## [Unreleased]`, add `### Changed` with a concise entry, e.g. "Consolidated the top navigation into a Home hub with Events and Leaderboard tabs; the header now shows Home, Profile/Character, and Organizer, with Feedback in the account menu and footer, and the mobile bar adapts to three role-aware items."
- `README.md` line ~266: update the navigation sentence to say Standard Mode opens on `/events` and Adventure Mode opens on `/leaderboard`, both under the Home hub, and that the header consolidates to Home, Profile/Character, and Organizer.
- No release bump or `docs/overview.html` version change; this is an Unreleased change.

## Edge Cases

- **Standard vs Adventure:** Home always points to the member's mode home (`homePath(adventure)`), but highlights on both hub routes so switching tabs does not drop the active state.
- **Deep link `/events/:id`:** no tab bar rendered, but Home stays active in the header.
- **Guest / signed-out:** the header nav still renders; `/events` and `/leaderboard` remain guarded and redirect to login as today.
- **Organizer on mobile:** bottom bar shows Organizer instead of Feedback; Feedback remains in the account menu/footer/prompt.
- **Narrow desktop (`md`):** confirm the header no longer overflows at 768–1024px after dropping to 3 links.
- **Active state of Home:** use the shared `onSeasonHome` flag in both desktop and mobile nav to avoid duplicating path logic.

## Validation

1. `npm run typecheck`
2. `npm run lint`
3. `npm test`
4. `npm run build`
5. Manual checks:
   - Desktop 768px, 1024px, and 1280px: header shows Home, Profile/Character, and Organizer only for organizers; no overflow or wrap.
   - `/events` and `/leaderboard`: tabs visible, correct tab active, Home highlighted in header.
   - Switching tabs on mobile via the in-page tab bar; bottom bar shows 3 role-aware items and Home highlights on both routes.
   - Feedback reachable from the account dropdown and footer; organizer reachable from header/bottom bar.
   - `en` and `zh-CN` render the hub labels correctly.
6. Optional: `npm run test:e2e` (requires the Vite dev server; run only if the Supabase env is available).

## Out of Scope

- Merging the `MePage` and `ProfilePage` pages.
- Changing organizer sub-navigation or any route paths.
- Release version bump.
