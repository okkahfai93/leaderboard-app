import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CharacterSheet } from "@/features/profile/CharacterSheet";
import { useAdventureMode } from "@/lib/useAdventureMode";
import type { Character, Profile, Season } from "@/types/db";

vi.mock("@/lib/useAdventureMode", () => ({
  useAdventureMode: vi.fn(),
}));

const profile: Profile = {
  id: "profile-1",
  display_name: "Standard Member",
  role: "member",
  adventure_mode: false,
  joined_as_guest: false,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

const season: Season = {
  id: "season-1",
  label: "S1",
  name: "Season One",
  starts_at: "2026-12-01T00:00:00Z",
  ends_at: "2027-03-01T00:00:00Z",
  status: "active",
  created_by: null,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

const activeCharacter: Character = {
  id: "character-1",
  profile_id: profile.id,
  season_id: season.id,
  status: "active",
  positive_points: 25,
  level: 1,
  stat_totals: { str: 5, dex: 3, int: 2, cha: 2 },
  total_stat_points: 8,
  stage: "novice",
  avatar_seed: "seed-1",
  points_final: null,
  rank_final: null,
  snapshot: null,
  retired_at: null,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

const retiredCharacter: Character = {
  ...activeCharacter,
  id: "character-2",
  status: "retired",
  points_final: 25,
  rank_final: 1,
  retired_at: "2027-03-01T00:00:00Z",
  snapshot: {
    display_name: profile.display_name,
    level: 1,
    stage: "novice",
    stat_totals: { str: 5, dex: 3, int: 2, cha: 2 },
    points_final: 25,
    rank_final: 1,
    avatar_seed: "seed-1",
    attended_events: 3,
    titles: [],
    retired_title: "S1 Adventurer",
  },
};

function renderSheet(options: { character?: Character | null; adventure: boolean }) {
  vi.mocked(useAdventureMode).mockReturnValue(options.adventure);
  return render(
    <MemoryRouter>
      <CharacterSheet
        profile={profile}
        character={options.character ?? activeCharacter}
        season={season}
        titles={[]}
        thresholds={[]}
        rank={1}
        attendedEvents={3}
      />
    </MemoryRouter>,
  );
}

describe("CharacterSheet viewer-centric rendering", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the character view to an Adventure viewer even when the member is Standard", () => {
    renderSheet({ adventure: true });

    expect(
      screen.getByRole("img", { name: "T0 pixel-art character at Novice stage" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Level 1").length).toBeGreaterThan(0);
    expect(screen.queryByText("Final standing")).not.toBeInTheDocument();
  });

  it("shows the standard view to a Standard viewer even when the member is Adventure", () => {
    renderSheet({ adventure: false });

    expect(screen.getByText("Points")).toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: "T0 pixel-art character at Novice stage" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Level 1")).not.toBeInTheDocument();
  });

  it("uses the viewer mode for retired characters", () => {
    const { rerender } = renderSheet({ adventure: true, character: retiredCharacter });
    expect(screen.getByText("Character card")).toBeInTheDocument();

    vi.mocked(useAdventureMode).mockReturnValue(false);
    rerender(
      <MemoryRouter>
        <CharacterSheet
          profile={profile}
          character={retiredCharacter}
          season={season}
          titles={[]}
          thresholds={[]}
          rank={1}
          attendedEvents={3}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Final standing")).toBeInTheDocument();
  });
});
