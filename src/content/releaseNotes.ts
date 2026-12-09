export type ReleaseNoteCategory = "added" | "changed" | "fixed" | "removed";

export type ReleaseNoteEntry = {
  category: ReleaseNoteCategory;
  en: string;
  zhCN?: string;
};

export type ReleaseNotesGroup = {
  id: string;
  version: string | null;
  date: string | null;
  entries: ReleaseNoteEntry[];
};

export const RELEASE_NOTES: ReleaseNotesGroup[] = [
  {
    id: "0.9.3",
    version: "0.9.3",
    date: "2026-12-09",
    entries: [
      {
        category: "fixed",
        en: "Push reminder settings now stay visible after subscribing and clearly show when notifications are blocked by the browser.",
        zhCN: "推送提醒设置现在会在订阅后保持可见，并在浏览器屏蔽通知时明确提示。",
      },
    ],
  },
  {
    id: "0.9.2",
    version: "0.9.2",
    date: "2026-12-09",
    entries: [
      {
        category: "added",
        en: "You can now turn on browser push reminders for events you're going to, and for season start and end, so they can reach you when you're not on the site.",
        zhCN: "现在可以开启浏览器推送提醒，在活动即将开始以及赛季开始、结束时收到通知，即使你不在本站也能收到。",
      },
    ],
  },
  {
    id: "0.9.1",
    version: "0.9.1",
    date: "2026-12-09",
    entries: [
      {
        category: "fixed",
        en: "Bug fixes and stability improvements.",
        zhCN: "错误修复和稳定性改进。",
      },
    ],
  },
  {
    id: "0.9.0",
    version: "0.9.0",
    date: "2026-12-09",
    entries: [
      {
        category: "added",
        en: "There is a new notification center behind the bell in the header. It collects new versions, achievements, event reminders, and season updates, with unread badges and a notifications page.",
        zhCN: "页眉新增了通知铃铛。新版本、成就、活动提醒和赛季更新都会集中在这里，并显示未读提示和通知页面。",
      },
      {
        category: "added",
        en: "You can now read plain-language update notes on the What's new page, opened from the footer version or the account menu.",
        zhCN: "现在可以从页脚版本号或账户菜单打开「新功能」页面，阅读通俗易懂的更新说明。",
      },
      {
        category: "changed",
        en: "Reaching a new stage now plays the dedicated tier-up sound.",
        zhCN: "达到新阶段时现在会播放专门的阶段提升音效。",
      },
    ],
  },
  {
    id: "0.8.1",
    version: "0.8.1",
    date: "2026-12-08",
    entries: [
      {
        category: "added",
        en: "Your character now gets a new look at every stage, with more hand-drawn avatars across the paths.",
      },
      {
        category: "changed",
        en: "Reaching a new stage now triggers a short celebration.",
      },
      {
        category: "changed",
        en: "Hover over a leaderboard avatar to see a larger, gently floating preview.",
      },
      {
        category: "changed",
        en: "The top three on the Adventure leaderboard now stand on separate gold, silver, and bronze plinths.",
      },
    ],
  },
  {
    id: "0.8.0",
    version: "0.8.0",
    date: "2026-12-08",
    entries: [
      {
        category: "changed",
        en: "Characters now change costume as they grow, with four costumes and the stage names Novice, Adept, Champion, and Awakened.",
      },
      {
        category: "changed",
        en: "Novice characters on the first six paths now use hand-drawn avatars.",
      },
      {
        category: "changed",
        en: "Your stats now show as a four-corner diamond chart; hover over it to see the exact values.",
      },
      {
        category: "changed",
        en: "Stages are spaced more evenly, at roughly four events apart.",
      },
      {
        category: "changed",
        en: "Profiles now match your chosen view: Adventure Mode shows character sheets for everyone, while Standard Mode keeps profiles simple.",
      },
      {
        category: "changed",
        en: "Share messages are warmer, include the event date, and keep Copy link inside the Share menu.",
      },
    ],
  },
  {
    id: "0.7.1",
    version: "0.7.1",
    date: "2026-12-05",
    entries: [
      {
        category: "added",
        en: "New title celebrations congratulate you the next time you open the app.",
      },
      {
        category: "added",
        en: "Share community and event links through your phone's share sheet, with WhatsApp, Telegram, and email options elsewhere.",
      },
      {
        category: "added",
        en: "You can send feedback from a public link before signing in, and attach up to three screenshots.",
      },
      {
        category: "changed",
        en: "Navigation is simpler: Home now holds Events and Leaderboard, with Profile and Organizer in the header.",
      },
      {
        category: "changed",
        en: "Organizers can give themselves an event title after joining and now see RSVP-only guests separately.",
      },
      {
        category: "changed",
        en: "QR codes gently pulse to catch the eye.",
      },
    ],
  },
  {
    id: "0.7.0",
    version: "0.7.0",
    date: "2026-12-05",
    entries: [
      {
        category: "added",
        en: "The app opens in a light theme by default, with a switch to return to dark mode whenever you like.",
      },
    ],
  },
  {
    id: "0.6.4",
    version: "0.6.4",
    date: "2026-12-04",
    entries: [
      {
        category: "changed",
        en: "Organizers now see only the events they created and get quicker defaults for new events.",
      },
      {
        category: "fixed",
        en: "Sign-in now explains when the bot check is unavailable instead of showing a raw error.",
      },
    ],
  },
  {
    id: "0.6.3",
    version: "0.6.3",
    date: "2026-12-04",
    entries: [
      {
        category: "added",
        en: "Organizers can undo an accidental join while keeping the member's RSVP, so they can join again.",
      },
    ],
  },
  {
    id: "0.6.2",
    version: "0.6.2",
    date: "2026-12-04",
    entries: [
      {
        category: "fixed",
        en: "Cards and panels have cleaner spacing, especially on wider screens.",
      },
    ],
  },
  {
    id: "0.6.1",
    version: "0.6.1",
    date: "2026-12-03",
    entries: [
      {
        category: "added",
        en: "Recurring events appear as one entry with a timeline, and organizers can expand a series to manage each date.",
      },
      {
        category: "changed",
        en: "Joining opens when an event starts and stays open until an organizer marks it complete; RSVP is available earlier.",
      },
      {
        category: "changed",
        en: "Pages load faster thanks to smaller initial downloads.",
      },
    ],
  },
  {
    id: "0.6.0",
    version: "0.6.0",
    date: "2026-12-03",
    entries: [
      {
        category: "added",
        en: "The app is now available in English and Simplified Chinese, with a language switch that remembers your choice.",
      },
      {
        category: "added",
        en: "Each event can now build particular stats, with a live preview of how 10 points will be shared.",
      },
      {
        category: "changed",
        en: "Recurring events keep their stat settings on every date.",
      },
      {
        category: "changed",
        en: "Chinese text now uses clean, consistent fonts.",
      },
    ],
  },
];

export const LATEST_RELEASE_ID = RELEASE_NOTES[0]?.id ?? "";
