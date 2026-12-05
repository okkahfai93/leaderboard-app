# QR centring, breathing animation, and share links

## Goal

1. Centre the large QR shown in the share/enlarge dialogs (currently sits slightly left inside its white box).
2. Add a slow "enlarge then settle" animation to every QR code, with reduced-motion support.
3. Add a Share control that uses the native Web Share API where available and falls back to WhatsApp / Telegram / Email / Copy link everywhere else.

## Decisions

- Native share means `navigator.share` (OS share sheet, includes WhatsApp on mobile). It is a browser feature, not an app-native feature; support is good on mobile and partial on desktop, so a fallback is required.
- Share appears on all link/QR surfaces: join QR card, both join QR dialogs, and the event RSVP/join share tabs.
- Animation applies to all four QR presentations.
- Animation is a looping 3.6s ease-in-out scale from `1` to `1.06` back to `1`; it must be disabled under `prefers-reduced-motion`.

## Root cause of the off-centre QR

In `src/features/join/JoinQr.tsx` (lines 61, 91) and `src/features/events/EventShare.tsx` (line 35), the white QR wrapper is a block element (`mx-auto rounded-2xl bg-white p-4`). A block fills the dialog width, and the QR is an inline `<svg>`, so the QR sits at the left of a full-width white area. `mx-auto` has no effect because the block has no shrink-wrapped width.

## Implementation

### 1. Shared share helpers — new `src/lib/share.ts`

Add small, framework-free helpers:

```ts
export type ShareOutcome = "shared" | "cancelled" | "unsupported" | "failed";

export function canUseNativeShare(): boolean;
export async function shareLink(data: { title?: string; text?: string; url: string }): Promise<ShareOutcome>;
export function whatsAppShareUrl(text: string, url: string): string;
export function telegramShareUrl(text: string, url: string): string;
export function emailShareUrl(subject: string, body: string, url: string): string;
```

- `canUseNativeShare`: `typeof navigator !== "undefined" && typeof navigator.share === "function"`.
- `shareLink`: returns `"unsupported"` when unavailable; maps `DOMException` with name `AbortError` to `"cancelled"`; other throws to `"failed"`.
- URL builders (always `encodeURIComponent`):
  - WhatsApp: `https://wa.me/?text=<text + " " + url>`
  - Telegram: `https://t.me/share/url?url=<url>&text=<text>`
  - Email: `mailto:?subject=<subject>&body=<body + "\n" + url>`

### 2. Reusable Share control — new `src/components/ShareLinkButton.tsx`

Props: `{ url, title, text?, label?, variant?, size?, className? }`.

- Default label `t("common.share")`, icon `Share2` from `lucide-react`.
- If `canUseNativeShare()`: render one `Button` that calls `shareLink`. Show `toast.error(t("share.failed"))` only on `"failed"`; stay silent on `"cancelled"` and `"shared"`.
- If not supported: render a `DropdownMenu` (existing `@radix-ui/react-dropdown-menu` wrapper) whose trigger is the Share `Button`. Items:
  - WhatsApp → `whatsAppShareUrl`
  - Telegram → `telegramShareUrl`
  - Email → `emailShareUrl`
  - Copy link → clipboard + success/failure toast (reuse existing copy messaging)
- External items should render as anchors via `asChild` with `href`, `target="_blank"`, and `rel="noopener noreferrer"` so they behave like normal links and the menu closes on select.
- Use `useTranslation` for all labels/toasts.

### 3. Centre the dialog QR boxes

- `src/features/join/JoinQr.tsx` line 61 and line 91: change the wrapper to `mx-auto w-fit rounded-2xl bg-white p-4`.
- `src/features/events/EventShare.tsx` line 35: change the wrapper to `mx-auto w-fit rounded-2xl bg-white p-4`.
- `w-fit` shrink-wraps the white box; `mx-auto` then genuinely centres it. No change is needed to the small row-layout card.

### 4. Breathing animation

Add to `tailwind.config.ts` alongside the existing keyframes/animations:

```ts
keyframes: {
  "qr-breathe": {
    "0%, 100%": { transform: "scale(1)" },
    "50%": { transform: "scale(1.06)" },
  },
},
animation: {
  "qr-breathe": "qr-breathe 3.6s ease-in-out infinite",
},
```

Apply `animate-qr-breathe motion-reduce:animate-none origin-center` to each white QR wrapper:

- `JoinQr.tsx` small card wrapper (line 35)
- `JoinQr.tsx` enlarge dialog wrapper (line 61)
- `JoinQr.tsx` share dialog wrapper (line 91)
- `EventShare.tsx` share tab wrapper (line 35)

Transform-only scaling avoids layout shift. The small card is `overflow-hidden`, so verify the ~4px growth per side stays inside the `p-3`/`p-5` padding; if it clips, drop the peak to `1.04`.

### 5. Wire Share into each surface

- `JoinQrCard` action row: add `<ShareLinkButton url={url} title={name} text={t("joinQr.shareText", { name })} size="sm" />` next to Copy/Enlarge.
- `JoinQrButton` dialog: keep Copy (change its misleading `Share2` icon to `Copy`) and add the Share control in the bottom action row.
- `EventShare`:
  - Pass event `title` into `ShareLink`.
  - Add `<ShareLinkButton url={url} title={t("events.shareTitle", { title })} text={...} />` beside Copy/Open page.
  - Use the RSVP-specific text for the RSVP tab and the join-specific text for the join tab.

### 6. i18n keys

Add matching keys to both `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts` (the test enforces identical key paths):

```ts
share: {
  whatsApp: "WhatsApp",
  telegram: "Telegram",
  email: "Email",
  failed: "Could not share the link",
},
joinQr: {
  // existing keys...
  shareTitle: "Join {{name}}",
  shareText: "Join {{name}} on Community Quest",
},
events: {
  // existing keys...
  shareRsvpText: "RSVP for {{title}}",
  shareJoinText: "Join {{title}}",
},
```

Provide natural Simplified Chinese translations for each. Reuse existing `common.share`, `common.copyLink`, and `common.copied` where possible.

### 7. Tests

- Add `src/lib/share.test.ts` (vitest) covering:
  - WhatsApp/Telegram/Email URL encoding with special characters and a URL containing query params.
  - `canUseNativeShare` / `shareLink` behaviour with a mocked `navigator.share` (shared, AbortError → cancelled, other throw → failed, missing → unsupported).
- Existing i18n test already validates key parity and non-empty values.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm run test`
- Manual desktop: open each enlarging/share dialog and confirm the QR is centred in the white box; confirm the slow breathing animation; enable "reduce motion" and confirm it stops.
- Manual share: on desktop (no native share) confirm the fallback menu opens and WhatsApp/Telegram/Email links are correctly encoded; confirm Copy still works.
- Manual mobile: confirm one-tap Share opens the OS sheet, WhatsApp is offered, and cancelling does not show an error toast.

## Changelog

After implementation, update `CHANGELOG.md` under `## [Unreleased]`:

- `### Added`: native share plus WhatsApp/Telegram/Email fallback for join and event links.
- `### Changed`: QR codes now gently pulse, respecting reduced-motion.
- `### Fixed`: large QR codes are centred inside share/enlarge dialogs.

## Risks / edge cases

- `navigator.share` requires a secure context and a user gesture; treat unsupported and failure separately.
- Cancelling the native sheet throws `AbortError` and must not surface an error.
- Clipboard writes can fail in insecure contexts; keep the existing error toast.
- Email share depends on a configured mail client; acceptable fallback.
- Animated wrappers inside `overflow-hidden` cards can clip at the peak; check and lower the scale if needed.

## Out of scope

- Downloadable QR image/PNG export.
- Native app deep links or universal links.
- Additional social networks beyond WhatsApp, Telegram, and Email.
