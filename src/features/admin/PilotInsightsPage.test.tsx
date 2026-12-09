import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PilotInsightsPage } from "@/features/admin/PilotInsightsPage";
import type { PilotInsights } from "@/types/domain";

const { useCurrentSeason, useSeasons, usePilotInsights } = vi.hoisted(() => ({
  useCurrentSeason: vi.fn(),
  useSeasons: vi.fn(),
  usePilotInsights: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  useCurrentSeason: () => useCurrentSeason(),
  useSeasons: () => useSeasons(),
  usePilotInsights: (seasonId: string | null | undefined) => usePilotInsights(seasonId),
}));

const season = {
  id: "season-1",
  label: "S1",
  name: "Season 1",
  status: "active",
  starts_at: "2026-01-01T00:00:00Z",
  ends_at: "2026-03-26T00:00:00Z",
};

const insights: PilotInsights = {
  generated_at: "2026-02-01T00:00:00Z",
  season,
  totals: {
    profiles: 10,
    participants: 4,
    participation_rate: 40,
    joins: 6,
    events: 3,
    completed_events: 1,
    points: 60,
  },
  weekly: [
    { week_start: "2026-01-05", active_members: 5, joined_members: 2, app_opens: 9 },
  ],
  latest_weekly_active: {
    week_start: "2026-01-05",
    active_members: 5,
    joined_members: 2,
    app_opens: 9,
    partial: false,
  },
  retention: {
    d7: { eligible: 4, returned: 2, rate: 50 },
    d14: { eligible: 2, returned: 1, rate: 50 },
    cohorts: [
      { cohort_week: "2026-01-05", cohort_size: 4, week_1: 2, week_2: 1, week_4: 1 },
    ],
  },
  modes: {
    standard: 6,
    adventure: 4,
    toggled_to_adventure: 2,
    toggled_to_standard: 1,
  },
  event_funnel: { viewed: 5, rsvp: 3, joined: 2, completed_events: 1 },
  event_rows: [
    {
      event_id: "event-1",
      title: "Opening Social",
      starts_at: "2026-01-10T00:00:00Z",
      status: "completed",
      viewed: 5,
      rsvp: 3,
      joined: 2,
    },
  ],
  shares: [{ channel: "whatsapp", count: 3 }],
  notifications: {
    delivered: 10,
    read: 6,
    clicked: 4,
    by_kind: [{ kind: "release", delivered: 10, read: 6, clicked: 4 }],
  },
  progression: {
    titles_awarded: 3,
    titles_read: 2,
    level_ups: 4,
    stage_ups: 1,
    celebrations_acknowledged: 2,
  },
  features: {
    leaderboard_views: 8,
    whats_new_views: 3,
    whats_new_viewers: 2,
    retired_card_views: 1,
  },
};

describe("PilotInsightsPage", () => {
  beforeEach(() => {
    useCurrentSeason.mockReturnValue({ data: season });
    useSeasons.mockReturnValue({ data: [season] });
    usePilotInsights.mockReturnValue({
      data: insights,
      error: undefined,
      isLoading: false,
      isValidating: false,
      mutate: vi.fn(),
    });
  });

  it("renders the loading state", () => {
    usePilotInsights.mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: true,
      isValidating: false,
      mutate: vi.fn(),
    });

    render(<PilotInsightsPage />);

    expect(screen.queryByText("Pilot insights")).toBeNull();
  });

  it("renders the error state", () => {
    usePilotInsights.mockReturnValue({
      data: undefined,
      error: new Error("boom"),
      isLoading: false,
      isValidating: false,
      mutate: vi.fn(),
    });

    render(<PilotInsightsPage />);

    expect(screen.getByText("boom")).toBeInTheDocument();
  });

  it("renders the empty state when there is no season", () => {
    useCurrentSeason.mockReturnValue({ data: null });
    useSeasons.mockReturnValue({ data: [] });

    render(<PilotInsightsPage />);

    expect(screen.getByText("No season yet")).toBeInTheDocument();
  });

  it("renders the populated scorecard", () => {
    render(<PilotInsightsPage />);

    expect(screen.getByText("Pilot insights")).toBeInTheDocument();
    expect(screen.getByText("Pilot scorecard")).toBeInTheDocument();
    expect(screen.getByText("D7 return")).toBeInTheDocument();
    expect(screen.getByText("Opening Social")).toBeInTheDocument();
    expect(screen.getByText("whatsapp · 3")).toBeInTheDocument();
  });
});
