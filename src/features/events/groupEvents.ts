import type { EventSeries } from "@/types/db";
import type { EventWithRelations } from "@/types/domain";

export interface EventGroup {
  key: string;
  seriesGroup: EventSeries | null;
  events: EventWithRelations[];
  focusEvent: EventWithRelations;
  upcomingCount: number;
  pastCount: number;
  totalCount: number;
  isSeries: boolean;
}

function eventTime(value: string): number {
  return new Date(value).getTime();
}

export function groupEvents(
  events: EventWithRelations[],
  now: number = Date.now(),
): { upcoming: EventGroup[]; past: EventGroup[] } {
  const groups = new Map<string, EventGroup>();

  for (const event of events) {
    const key = event.series_group_id
      ? `series:${event.series_group_id}`
      : `event:${event.id}`;
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        seriesGroup: event.series_group ?? null,
        events: [],
        focusEvent: event,
        upcomingCount: 0,
        pastCount: 0,
        totalCount: 0,
        isSeries: Boolean(event.series_group_id),
      };
      groups.set(key, group);
    }
    group.events.push(event);
    if (!group.seriesGroup && event.series_group) {
      group.seriesGroup = event.series_group;
    }
  }

  const upcoming: EventGroup[] = [];
  const past: EventGroup[] = [];

  for (const group of groups.values()) {
    group.events.sort((a, b) => eventTime(a.starts_at) - eventTime(b.starts_at));
    group.totalCount = group.events.length;
    group.upcomingCount = group.events.filter((event) => eventTime(event.ends_at) >= now).length;
    group.pastCount = group.totalCount - group.upcomingCount;

    const nextOccurrence = group.events.find((event) => eventTime(event.ends_at) >= now);
    group.focusEvent = nextOccurrence ?? group.events[group.events.length - 1];

    if (group.upcomingCount > 0) {
      upcoming.push(group);
    } else {
      past.push(group);
    }
  }

  upcoming.sort((a, b) => eventTime(a.focusEvent.starts_at) - eventTime(b.focusEvent.starts_at));
  past.sort((a, b) => eventTime(b.focusEvent.ends_at) - eventTime(a.focusEvent.ends_at));

  return { upcoming, past };
}
