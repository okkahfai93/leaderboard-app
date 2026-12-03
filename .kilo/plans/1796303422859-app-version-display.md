# Add App Version Number

## Goal

Display the app version (`v0.4.0` today) in the footer of every screen, sourced from `package.json` so it updates automatically on release.

## Decisions

- Use `package.json` `version` as the single source of truth.
- Inject it at build time through Vite `define` as `__APP_VERSION__`, avoiding a hand-maintained duplicate.
- Render a small, low-emphasis `v<version>` line consistent with the existing muted footer text.
- Cover all root-level shells, not just the signed-in app: member/organizer footer, login/join auth page, public event page, setup page, callback states, and join-page error states.

## Tasks

1. **Inject the version in Vite**
   - In `vite.config.ts`, import the package metadata (`import packageJson from "./package.json";`) and add:
     ```ts
     define: {
       __APP_VERSION__: JSON.stringify(packageJson.version),
     },
     ```
   - `tsconfig.json` already has `resolveJsonModule: true` and includes `vite.config.ts`, so no config change should be needed. If the JSON default import causes trouble, fall back to reading `package.json` with `node:fs`.

2. **Declare the global for TypeScript**
   - In `src/vite-env.d.ts`, add:
     ```ts
     declare const __APP_VERSION__: string;
     ```

3. **Expose the version to the app**
   - Add `appVersion: __APP_VERSION__` to the `config` object in `src/lib/config.ts`.

4. **Create a reusable version label**
   - Add `src/components/AppVersion.tsx`:
     ```tsx
     import { cn } from "@/lib/utils";
     import { config } from "@/lib/config";

     export function AppVersion({ className }: { className?: string }) {
       return (
         <span className={cn("text-[11px] text-muted-foreground", className)}>
           v{config.appVersion}
         </span>
       );
     }
     ```

5. **Place the label on every shell**
   - `src/app/layouts/AppLayout.tsx`: add `<AppVersion className="mt-1 block" />` inside the existing `<footer>` (around line 214), after the feedback link.
   - `src/features/auth/AuthPage.tsx`: add a centered `<AppVersion />` below the `<Card>`.
   - `src/features/events/PublicEventPage.tsx`: add a centered `<AppVersion />` after the main grid, before the closing root `</div>`.
   - `src/features/auth/SetupPage.tsx`: add `<AppVersion className="mt-6 text-center" />` after the setup `<Card>`.
   - `src/features/auth/CallbackPage.tsx`: add `<AppVersion />` under the error card and under the success/“You are in” card.
   - `src/features/join/JoinPage.tsx`: add `<AppVersion />` under the “Join link unavailable” and “This join link is not active” cards.
   - `NotFoundPage` is already rendered inside `AppLayout`, so it inherits the footer version.

6. **Release process**
   - No change needed: bumping `package.json` `version` (already done for `0.4.0`) is enough. The next build bakes the new value into the bundle.

## Risks / Notes

- The version is baked at build time, so a running dev server or deployed bundle reflects the `package.json` version at build/start time. This is the intended behavior for version display.
- Tests run through Vitest use the same Vite config, so `__APP_VERSION__` will be defined there too.
- Keep the label muted and small so it does not compete with existing footer content or the mobile bottom navigation.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm run test`
- `npm run build`
- Spot-check in the browser (or `npm run preview`): member footer, `/login`, `/join/:slug`, a public `/e/:eventId` page, and the setup page all show `v0.4.0`.

## Open Questions

None.
