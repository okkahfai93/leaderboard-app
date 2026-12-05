import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { SeasonTabs } from "@/components/SeasonTabs";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SeasonTabs />
    </MemoryRouter>,
  );
}

describe("SeasonTabs", () => {
  it("links to the events and leaderboard hub pages", () => {
    renderAt("/events");

    expect(screen.getByRole("link", { name: "Events" })).toHaveAttribute("href", "/events");
    expect(screen.getByRole("link", { name: "Leaderboard" })).toHaveAttribute(
      "href",
      "/leaderboard",
    );
  });

  it("marks the matching hub tab active", () => {
    renderAt("/leaderboard");

    const events = screen.getByRole("link", { name: "Events" });
    const leaderboard = screen.getByRole("link", { name: "Leaderboard" });

    expect(leaderboard).toHaveClass("bg-background");
    expect(events).not.toHaveClass("bg-background");
  });
});
