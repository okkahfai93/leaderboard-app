# Warm share-copy refresh

## Goal

Rewrite the four share templates in a warm, community tone, with one emoji in the body only, no brand name in any template, and the event date added to the RSVP invite. Behavior and share mechanics stay unchanged.

## Decisions

- Tone: warm community, no fantasy/quest framing.
- Emoji: exactly one per message, body only, never in the subject/title.
- RSVP: include the formatted event start date.
- Brand: no `Community Quest` and no `{{name}}` in share copy. The join URL/page supplies community context.
- `events.shareTitle` stays as the internal dialog heading (`"Share {{title}}"`); email/native-share subjects use new per-mode keys.
- No new shareables, no URL changes, no new channels.

## Final copy

### English (`src/i18n/locales/en.ts`)

```ts
events: {
  shareTitle: "Share {{title}}", // unchanged, dialog heading only
  shareRsvpSubject: "You're invited: {{title}}",
  shareRsvpText: "Join us for {{title}} on {{date}}. Let us know if you can make it. 👋",
  shareJoinSubject: "{{title}} is on now",
  shareJoinText: "{{title}} is on now — come join us. 🎉",
  // remove shareRsvpText/shareJoinText old values
},
joinQr: {
  shareTitle: "Come join us",
  shareText: "You're invited! Guests can join with just a name. 🤝",
},
feedback: {
  sharePublicTitle: "We'd love your feedback",
  sharePublicText: "Got a bug or an idea? Send us a note — we read every one. 💬",
},
```

### Simplified Chinese (`src/i18n/locales/zh-CN.ts`)

```ts
events: {
  shareRsvpSubject: "诚邀你参加：{{title}}",
  shareRsvpText: "{{date}}，来参加 {{title}} 吧。能不能来，跟我们说一声。👋",
  shareJoinSubject: "{{title}} 正在进行中",
  shareJoinText: "{{title}} 已经开始啦，快来一起玩。🎉",
},
joinQr: {
  shareTitle: "快来加入我们",
  shareText: "诚邀你加入我们！只用昵称就能加入。🤝",
},
feedback: {
  sharePublicTitle: "想听听你的反馈",
  sharePublicText: "遇到问题或有想法？给我们留句话吧，每一条我们都会看。💬",
},
```

## Implementation

1. **`src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts`**
   - Add `events.shareRsvpSubject` and `events.shareJoinSubject`.
   - Replace `events.shareRsvpText`, `events.shareJoinText`, `joinQr.shareTitle`, `joinQr.shareText`, `feedback.sharePublicTitle`, `feedback.sharePublicText` with the copy above.
   - Keep `events.shareTitle` unchanged for the dialog heading.
   - Keep key paths identical in both files; `src/i18n/index.test.ts` enforces parity.

2. **`src/features/events/EventShare.tsx`**
   - In `ShareLink`, choose the title by mode instead of always using `events.shareTitle`:
     ```tsx
     const shareTitle = t(
       mode === "rsvp" ? "events.shareRsvpSubject" : "events.shareJoinSubject",
       { title },
     );
     <ShareLinkButton url={url} title={shareTitle} text={text} />
     ```
   - Pass the formatted date into the RSVP text:
     ```tsx
     text={t("events.shareRsvpText", { title, date: start })}
     ```
   - Join text stays `t("events.shareJoinText", { title })`.
   - `start` already exists (`eventStartLabel(startsAt)`) and is locale-aware; do not re-format it.

3. **`src/features/join/JoinQr.tsx`**
   - Remove the now-unused `{ name }` interpolation from the three `joinQr.shareTitle` / `joinQr.shareText` calls. `name` is still needed for display, so keep the component props.

4. **`CHANGELOG.md`**
   - Under `## [Unreleased] > ### Changed`, add one bullet: warmer share messages with the event date on RSVP invites.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm run test`
- Manual, English and Chinese:
  - Upcoming event RSVP tab: email subject is `You're invited: {{title}}`; body includes the formatted date and exactly one body emoji.
  - Started event Join tab: subject is `{{title}} is on now`; body has no date and one emoji.
  - Community join share (requires `VITE_SHOW_COMMUNITY_IDENTITY=true`): no community name appears in title or text.
  - Public feedback share: warm subject/body, no brand.
  - Native share sheet and fallback menu still use the same URLs; copy link still copies only the URL.

## Risks

- Long event titles plus the date can push the RSVP WhatsApp line past ~120 characters; keep the template short rather than truncating titles.
- The RSVP date depends on `EventShare` always passing `start`; there is no other caller of `events.shareRsvpText`.
- Brand-free join/feedback subjects are more generic in email; this is intentional per the chosen direction.
- Community join surfaces remain hidden unless the flag is enabled; the `/join/:slug` page itself is unchanged.

## Out of scope

- Adding new share channels or changing URL builders.
- Making the message editable by end users.
- Changing the internal dialog heading `events.shareTitle`.
- Any community-management or feature-flag changes.
