import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar } from "@/features/profile/Avatar";

const coveredStats = { str: 5, dex: 3, int: 2, cha: 2 };
const newlyCoveredStats = { str: 5, cha: 4, dex: 1, int: 0 };

describe("Avatar sprites", () => {
  it("renders the T0 sprite for a novice on a covered path", () => {
    render(<Avatar seed="seed-1" stage="novice" stats={coveredStats} />);

    const image = screen.getByRole("img", { name: "T0 pixel-art character at Novice stage" });
    expect(image.getAttribute("src")).toMatch(
      /^\/sprites\/avatars\/t0\/str-dex\.png\?v=[a-f0-9]{8}$/,
    );
  });

  it("treats the legacy apprentice stage as Novice", () => {
    render(<Avatar seed="seed-1" stage="apprentice" stats={coveredStats} />);

    expect(screen.getByRole("img").getAttribute("src")).toMatch(
      /^\/sprites\/avatars\/t0\/str-dex\.png\?v=[a-f0-9]{8}$/,
    );
  });

  it("keeps the procedural avatar when a path has no sprite for that stage", () => {
    render(<Avatar seed="seed-1" stage="champion" stats={newlyCoveredStats} />);

    const image = screen.getByRole("img", { name: "Procedural character at Champion stage" });
    expect(image).not.toHaveAttribute("src");
  });

  it("renders the T1 sprite for an adept on a covered tier", () => {
    render(<Avatar seed="seed-1" stage="adept" stats={coveredStats} />);

    const image = screen.getByRole("img", { name: "T1 pixel-art character at Adept stage" });
    expect(image.getAttribute("src")).toMatch(
      /^\/sprites\/avatars\/t1\/str-dex\.png\?v=[a-f0-9]{8}$/,
    );
  });

  it("renders the T2 sprite for a champion on a covered tier", () => {
    render(<Avatar seed="seed-1" stage="champion" stats={coveredStats} />);

    const image = screen.getByRole("img", { name: "T2 pixel-art character at Champion stage" });
    expect(image.getAttribute("src")).toMatch(
      /^\/sprites\/avatars\/t2\/str-dex\.png\?v=[a-f0-9]{8}$/,
    );
  });

  it("renders the T3 sprite for an awakened character on a covered tier", () => {
    render(<Avatar seed="seed-1" stage="awakened" stats={coveredStats} />);

    const image = screen.getByRole("img", { name: "T3 pixel-art character at Awakened stage" });
    expect(image.getAttribute("src")).toMatch(
      /^\/sprites\/avatars\/t3\/str-dex\.png\?v=[a-f0-9]{8}$/,
    );
  });

  it("renders the T0 sprite for a newly covered path", () => {
    render(<Avatar seed="seed-1" stage="novice" stats={newlyCoveredStats} />);

    const image = screen.getByRole("img", { name: "T0 pixel-art character at Novice stage" });
    expect(image.getAttribute("src")).toMatch(
      /^\/sprites\/avatars\/t0\/str-cha\.png\?v=[a-f0-9]{8}$/,
    );
  });

  it("keeps the procedural avatar when stats are missing", () => {
    render(<Avatar seed="seed-1" stage="novice" />);

    const image = screen.getByRole("img", { name: "Procedural character at Novice stage" });
    expect(image).not.toHaveAttribute("src");
  });
});
