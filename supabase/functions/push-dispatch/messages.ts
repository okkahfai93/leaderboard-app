export type PushKind = "event_reminder" | "season_started" | "season_ended";

export interface PushCopy {
  headings: Record<string, string>;
  contents: Record<string, string>;
}

function asRecord(payload: unknown): Record<string, unknown> {
  return payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function eventName(payload: unknown): string {
  return text(asRecord(payload).event_title) || "your event";
}

function seasonName(payload: unknown): string {
  const record = asRecord(payload);
  return text(record.season_name) || text(record.season_label) || "Your season";
}

// Keep these in sync with notifications.kinds.* in src/i18n/locales.
export function buildPushCopy(kind: PushKind, payload: unknown): PushCopy | null {
  switch (kind) {
    case "event_reminder": {
      const name = eventName(payload);
      return {
        headings: { en: `Coming up: ${name}`, "zh-Hans": `即将开始：${name}` },
        contents: {
          en: "You're going. Open the event for details.",
          "zh-Hans": "你已报名，打开活动查看详情。",
        },
      };
    }
    case "season_started": {
      const name = seasonName(payload);
      return {
        headings: { en: `${name} has started`, "zh-Hans": `${name} 已开始` },
        contents: {
          en: "A new season is underway.",
          "zh-Hans": "新赛季正在进行中。",
        },
      };
    }
    case "season_ended": {
      const name = seasonName(payload);
      return {
        headings: { en: `${name} has ended`, "zh-Hans": `${name} 已结束` },
        contents: {
          en: "Your final character is archived.",
          "zh-Hans": "你的最终角色已归档。",
        },
      };
    }
    default:
      return null;
  }
}

export function buildPushUrl(kind: PushKind, payload: unknown, origin: string): string {
  const record = asRecord(payload);
  const eventId = text(record.event_id);
  if (kind === "event_reminder" && eventId) return `${origin}/events/${eventId}`;
  if (kind === "season_started") return `${origin}/events`;
  if (kind === "season_ended") return `${origin}/me`;
  return `${origin}/notifications`;
}
