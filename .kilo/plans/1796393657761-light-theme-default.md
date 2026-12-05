# Light Theme as Default with Dark Toggle

## Goal

Make the app's default appearance a white-based light theme, keep the existing dark look available through a persistent theme toggle, and ensure every surface, control, and accent remains readable in both themes.

## Decisions

- Default theme: **light** for first-time and returning users with no stored preference.
- Supported themes: `light` and `dark`. Dark is opt-in through the toggle and stored in `localStorage`.
- Do not auto-follow `prefers-color-scheme`; the explicit request is for a white-based default.
- Theme state is applied by adding/removing the `dark` class on `<html>`, matching the existing `darkMode: ["class"]` Tailwind configuration.
- Theme toggle appears next to `LanguageSwitcher` in the app header and on standalone pages.
- Static docs pages `docs/overview.html` and untracked `avatar-designs.html` are out of scope.

## Design Tokens

Move the current dark values out of `:root` into a `.dark` block, and make `:root` the light theme.

Light values (HSL, matching the existing token names):

```css
:root {
  --background: 0 0% 100%;
  --foreground: 222 47% 11%;
  --card: 0 0% 100%;
  --card-foreground: 222 47% 11%;
  --popover: 0 0% 100%;
  --popover-foreground: 222 47% 11%;
  --primary: 38 92% 50%;
  --primary-foreground: 222 47% 8%;
  --secondary: 210 40% 96%;
  --secondary-foreground: 222 47% 11%;
  --muted: 210 40% 96%;
  --muted-foreground: 215 16% 42%;
  --accent: 173 72% 38%;
  --accent-foreground: 0 0% 100%;
  --destructive: 0 72% 48%;
  --destructive-foreground: 0 0% 100%;
  --border: 214 32% 91%;
  --input: 214 32% 91%;
  --ring: 38 92% 50%;
  --radius: 0.75rem;
  color-scheme: light;
}

.dark {
  /* Existing dark values from src/index.css */
  color-scheme: dark;
}
```

Also:

- Change the light `body` background to a soft white gradient with restrained gold/teal radial tints. Keep the current dark gradient inside `.dark`.
- Make `.surface`, `.surface-muted`, and `.grid-texture` use theme tokens instead of hardcoded white/black values.
- Keep QR code panels and share cards `bg-white` with `#0b1020` QR foreground; these must not become theme-dependent.
- Keep dialogs' `bg-black/70` and the achievement overlay translucent dark; those work in both themes.
- Keep code blocks in `SetupPage` intentionally dark (`bg-slate-950`, light emerald text) or convert them to a tokenized dark block, but do not make them white.

## Implementation Tasks

1. **Add theme state**
   - Create `src/features/theme/ThemeProvider.tsx`.
   - Export `Theme` (`"light" | "dark"`), `THEME_STORAGE_KEY = "community-quest-theme"`, `ThemeProvider`, and `useTheme`.
   - Default to `light`; read a stored `"dark"` value as the only way to start dark.
   - On change, toggle `document.documentElement.classList` and update the `theme-color` meta tag (`#f8fafc` light, `#0b1020` dark). Persist with try/catch, mirroring the i18n storage pattern.
   - Wrap the app with `ThemeProvider` in `src/app/providers.tsx` so it covers auth, public, join, and organizer routes.
   - Add an inline script in `index.html` before the app bundle that reads `community-quest-theme` and adds the `dark` class before first paint, preventing a light-to-dark flash for existing dark users.

2. **Add the toggle**
   - Create `src/components/ThemeToggle.tsx` using `Button` (`variant="ghost"`, `size="icon"` or `sm`), `Sun`/`Moon` icons, and an accessible label/title.
   - Add `ThemeToggle` next to every `LanguageSwitcher` instance:
     - `src/app/layouts/AppLayout.tsx` desktop header.
     - `src/features/auth/AuthPage.tsx` top-right controls.
     - `src/features/auth/CallbackPage.tsx`.
     - `src/features/auth/SetupPage.tsx`.
     - `src/features/join/JoinPage.tsx` loading/error/active states.
     - `src/features/events/PublicEventPage.tsx` loading/error/not-found/main states.
   - Add i18n keys to `src/i18n/locales/en.ts` and `zh-CN.ts`:
     - `theme.label`, `theme.light`, `theme.dark`, `theme.switchToLight`, `theme.switchToDark`.
   - Keep the toggle compact on mobile; it should not crowd the header.

3. **Update base HTML/CSS**
   - In `index.html`, remove `class="dark"` from `<html>`, set the default `theme-color` to the light color, and add the pre-paint theme script.
   - In `src/index.css`, split `:root`/`.dark`, update `color-scheme`, light/dark body gradients, `.surface`, `.surface-muted`, `.grid-texture`, and any hardcoded shadow colors.

4. **Replace dark-only surface utilities**
   - Audit and replace hardcoded white overlay utilities so they respect both themes. Suggested mapping:
     - `border-white/5`, `border-white/10`, `border-white/15` → `border-border` or `border-border/70` for the subtlest lines.
     - `divide-white/5` → `divide-border/70`.
     - `bg-white/[0.02]`, `bg-white/[0.03]` → `bg-muted/40` or `bg-surface-muted` if a semantic utility is added.
     - `bg-white/[0.04]`, `bg-white/[0.05]`, `bg-white/[0.06]`, `bg-white/5` → `bg-muted/60` or `bg-muted`.
     - `bg-white/10` use for tabs, skeletons, separators, toggle tracks → `bg-muted` or `bg-secondary`.
     - `hover:bg-white/5`, `hover:bg-white/[0.05]`, `hover:bg-white/10` → `hover:bg-muted` / `hover:bg-muted/60`.
     - `from-white/[0.055]` gradient → `from-muted/70`.
   - Cover at minimum these files (grep is the source of truth; do not leave unrelated `white/` utilities behind):
     - `src/app/layouts/AppLayout.tsx`
     - `src/components/ui/{card,button,input,textarea,select,dropdown-menu,dialog,alert-dialog,popover,tabs,table,badge,alert,separator,progress,skeleton,calendar,sonner}.tsx`
     - `src/components/{TitleChip,States,StatChip,DateTimePicker,LanguageSwitcher}.tsx`
     - `src/features/events/{EventCard,EventDetailPage,EventsPage,EventShare,SeriesOccurrenceList}.tsx`
     - `src/features/leaderboard/LeaderboardPage.tsx`
     - `src/features/profile/{AdventureToggle,CharacterSheet,MePage,ProfilePage}.tsx`
     - `src/features/organizer/{OrganizerLayout,OrganizerOverviewPage,OrganizerEventsPage,ParticipantsPage,SeasonPage}.tsx`
     - `src/features/auth/{AccountCard,AuthPanel}.tsx`
     - `src/features/achievements/AchievementCelebration.tsx`
   - Do not replace `bg-white` on QR panels in `JoinQr.tsx` / `EventShare.tsx`.
   - Do not replace `text-white` on red destructive buttons.

5. **Fix accent contrast in light mode**
   - Light surfaces need darker accent text than the current dark-theme shades. Prefer paired classes, for example `text-amber-700 dark:text-amber-300`.
   - Mapping guidance:
     - `text-amber-100`, `text-amber-200`, `text-amber-300` (and opacity variants) → `text-amber-800` / `text-amber-700` / `text-amber-600`, with the existing shade retained under `dark:`.
     - `text-cyan-100`, `text-cyan-300` → `text-cyan-800` / `text-cyan-700` plus `dark:` originals.
     - `text-emerald-100`, `text-emerald-200`, `text-emerald-300` → `text-emerald-800` / `text-emerald-700` plus `dark:` originals.
     - `text-red-100`, `text-red-200`, `text-red-300` → `text-red-800` / `text-red-700` plus `dark:` originals.
     - Keep light text in intentionally dark code blocks and on saturated gold/red backgrounds.
   - Also strengthen very pale accent borders/backgrounds where needed (for example `border-amber-400/40 bg-amber-400/10 dark:border-amber-300/30 dark:bg-amber-400/10`). Focus on the brand gold used by `Logo`, nav active states, badges, and the feedback prompt.
   - Check the `gold` button variant (`text-slate-950`) and `text-white` destructive buttons; both stay as-is.

6. **Make integrations theme-aware**
   - `src/components/ui/sonner.tsx`: use `useTheme()` and pass `theme={theme}` instead of hardcoded `"dark"`; replace `border-white/10` in toast class names with a semantic border token.
   - `src/features/auth/AuthPanel.tsx`: pass the resolved theme to Turnstile (`options={{ theme: theme === "dark" ? "dark" : "light" }}`) and remount if needed when the theme changes.
   - `src/features/achievements/AchievementCelebration.tsx`: replace `bg-slate-950` card background with `bg-card`/tokens while keeping the celebratory amber overlay; adjust amber heading/points text using the accent mapping so it stays readable on white.
   - `src/lib/scoring.ts` + `src/components/StatChip.tsx`: add a light-mode color variant for `STAT_META` (for example `lightColor` or a `statColor(stat, theme)` helper) and use it for stat chip text, borders, meter labels, and fills. Keep the existing neon colors for dark mode and for the avatar illustration.

7. **Final audit**
   - Run `rg "white/|bg-white|text-white|black/|bg-black|text-(amber|cyan|emerald|red)-(100|200|300)" src` and confirm each remaining match is intentional (QR panels, destructive buttons, dark code blocks, dark overlays).
   - Confirm no hardcoded `dark` class remains in `index.html`.
   - Update `CHANGELOG.md` under `## [Unreleased]` → `### Added` with a concise user-facing entry such as "Light theme is now the default appearance, with a persistent dark theme toggle."

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`
- Manual checks in both themes:
  - Fresh load with no stored preference starts light; no flash.
  - Toggle to dark persists across reload and navigation.
  - Stored dark preference is applied before first paint.
  - Header, mobile bottom nav, organizer nav, dropdowns, dialogs, popovers, calendar, date/time picker, tabs, tables, inputs, alerts, badges, progress, skeletons, and toasts are readable.
  - Login, join, public event, callback, setup, profile, leaderboard, events, and organizer pages all render correctly.
  - Turnstile uses the matching theme when captcha is enabled.
  - QR codes remain on white backgrounds and remain scannable.
  - Stat chips/meters use darker text in light mode and retain neon colors in dark mode.
  - `prefers-reduced-motion` and mobile/safe-area behavior are unchanged.

## Risks / Notes

- The app has many hardcoded white-overlay utilities; missing one can produce invisible borders or text in light mode. The final grep audit is required.
- Tinted accent backgrounds that look fine in dark mode may be too pale on white; adjust the affected brand/badge/warning styles rather than only changing text colors.
- The achievement celebration is the most visually different surface; verify it on both themes.
- `_deprecated/` remains untouched.
