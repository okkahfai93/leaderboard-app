# Push Notifications

Off-site notifications use [OneSignal Web Push](https://documentation.onesignal.com/docs/web-sdk-setup). The in-app notification center remains the source of truth; push only mirrors a small allowlist of time-critical kinds:

- `event_reminder` — the member RSVP'd going and the event starts within 24 hours
- `season_started`
- `season_ended`

Achievements, titles, level-ups, releases, and new-event notices stay in-app only. The allowlist lives in `private.push_kinds` and can be extended by inserting a kind row.

## Prerequisites

- HTTPS. Web push does not work over plain HTTP; `localhost`/`127.0.0.1` are exempt for development.
- The site must serve `/OneSignalSDKWorker.js` from its own origin. The file in `public/` is a one-line loader that imports the OneSignal CDN worker; it cannot be replaced by the CDN URL directly.
- iOS 16.4+ only works for a PWA added to the Home Screen, and permission must be user-initiated. The app shows an "Add to Home Screen" hint when push is unsupported.

## OneSignal dashboard

1. Create a production app and a separate localhost app (recommended).
2. Settings → Push & in-app setup → Web → **Custom Code**.
3. Set Site name, Site URL to the exact origin (for example `https://quest.example.com`), and a default icon. `/icons/icon-192.png` works; a 256×256 upload is optional.
4. Enable **Auto Resubscribe**.
5. Settings → Keys & IDs: copy the **App ID** and the **REST API Key**.
6. Enable multi-language messaging for `en` and `zh-Hans` so the dispatcher's localized `headings`/`contents` are used.
7. Do not enable automatic prompts or the notify button. The app asks from an explicit button on `/notifications` and after an RSVP of "going".

## Client configuration

```dotenv
VITE_ONESIGNAL_APP_ID=your-onesignal-app-id
```

This is public and safe in the browser. When it is empty, the SDK is never loaded and every push helper no-ops.

The page SDK is loaded from the OneSignal CDN by `src/lib/onesignal.ts`. The local service worker must remain at `public/OneSignalSDKWorker.js`; `scripts/check-assets.mjs` allowlists it, and `public/_headers` disables caching for it.

## Supabase setup

### Migration

Apply `supabase/migrations/20261212000000_push_notifications.sql`. It adds delivery state to `public.notifications`, the private push config and kind allowlist, the server-side notification generator, the dispatch claim/mark RPCs, and the `pg_cron` jobs.

Local:

```bash
npm run db:reset
npm run db:test
```

Remote (after review):

```bash
supabase db push
```

### Edge Function deploy

`push-dispatch` is declared in `supabase/config.jsonc` with `verify_jwt: false`; it authenticates with a shared token header instead of a user JWT. The GitHub integration deploys declared functions on push. To deploy manually:

```bash
supabase functions deploy push-dispatch
```

### Edge Function secrets

```bash
supabase secrets set \
  ONESIGNAL_APP_ID=your-onesignal-app-id \
  ONESIGNAL_REST_API_KEY=your-onesignal-rest-api-key \
  APP_ORIGIN=https://quest.example.com \
  PUSH_DISPATCH_TOKEN=generate-a-long-random-string
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided by the Edge Function runtime; the function also accepts `SUPABASE_SECRET_KEY` for newer projects.

Never put the REST API key in the SPA or in a `VITE_*` variable.

### Enable dispatch

The dispatch cron no-ops until the function URL and token are configured:

```sql
update private.push_config
set dispatch_url = 'https://<project-ref>.supabase.co/functions/v1/push-dispatch',
    dispatch_token = '<the same value as PUSH_DISPATCH_TOKEN>',
    updated_at = now();
```

Verify the jobs:

```sql
select jobname, schedule, command
  from cron.job
 where jobname like 'push-%';
```

`push-generate-notifications` runs every five minutes and creates time-based rows for every affected member, including members who never open the app. `push-dispatch` runs every minute and calls the Edge Function. If the team prefers the Dashboard, the same function can instead be scheduled from Supabase Edge Functions → Cron; do not run both.

## Testing

1. Build with `VITE_ONESIGNAL_APP_ID` set and confirm `dist/OneSignalSDKWorker.js` is emitted.
2. Open the site on HTTPS (or a localhost app configured in OneSignal), sign in, go to `/notifications`, and click **Turn on reminders**.
3. Confirm the browser subscription appears in OneSignal → Audience → Users & subscriptions.
4. RSVP going to an event starting within 24 hours. The generation job creates the row and the dispatch job sends it.
5. Inspect delivery state and pg_net responses:

```sql
select id, kind, pushed_at, push_attempts, push_last_error
  from public.notifications
 where pushed_at is null
 order by created_at desc
 limit 20;

select status_code, content, created_at
  from net._http_response
 order by created_at desc
 limit 10;
```

6. Confirm the notification appears in OneSignal → Messages → All messages, and clicking it opens the event deep link.

## Troubleshooting

- **No subscription in OneSignal**: confirm the service worker URL returns JavaScript from your own origin (not a redirect, not `text/html`), the Site URL matches the exact origin, and the browser permission is allowed. Private/incognito windows do not persist subscriptions.
- **`push_last_error` is `401`/`403`**: the REST API key is wrong or belongs to a different OneSignal app.
- **`push_last_error` is `misconfigured`**: one of `ONESIGNAL_APP_ID`, `ONESIGNAL_REST_API_KEY`, `APP_ORIGIN`, or the Supabase service key is missing from the function environment.
- **Nothing claims**: rows older than 30 minutes, expired rows, non-allowlisted kinds, and rows with `push_attempts >= 3` are intentionally skipped.
- **iOS has no prompt**: install the site to the Home Screen first (iOS 16.4+); the opt-in card shows this hint.
- **OS banners while on-site**: foreground pushes are always displayed, so the OS banner and the in-app bell can both appear while the app is open. Restore the `foregroundWillDisplay` `preventDefault()` handler if you prefer to suppress banners while the page is focused.

## Disabling

- Set `VITE_ONESIGNAL_APP_ID` empty and rebuild to stop loading the SDK and showing prompts.
- To stop sending, set `private.push_config.dispatch_url` and `dispatch_token` to null, or unschedule the `push-dispatch` job.
- Existing subscriptions remain in OneSignal until removed there.

## Known limitation

`OneSignal.login(profile.id)` trusts the browser to claim the external ID. A signed-in user could call `login` with another profile's ID and receive that profile's pushes. Payloads contain only event titles and season results, but this is still a privacy leak. The follow-up mitigation is OneSignal Identity Verification (JWT); do not add sensitive data to push payloads until then.
