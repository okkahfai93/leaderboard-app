import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar } from "@/features/profile/Avatar";

const coveredStats = { str: 5, dex: 3, int: 2, cha: 2 };
const newlyCoveredStats = { str: 5, cha: 4, dex: 1, int: 0 };

function expectSprite(image: HTMLElement, tier: string, key: string) {
  const src = image.getAttribute("src");
  expect(src).toContain(`/avatars/${tier}/${key}`);
  expect(src).not.toContain("?v=");
}

describe("Avatar sprites", () => {
  it("renders the T0 sprite for a novice on a covered path", () => {
    render(<Avatar seed="seed-1" stage="novice" stats={coveredStats} />);

    const image = screen.getByRole("img", { name: "T0 pixel-art character at Novice stage" });
    expectSprite(image, "t0", "str-dex");
  });

  it("treats the legacy apprentice stage as Novice", () => {
    render(<Avatar seed="seed-1" stage="apprentice" stats={coveredStats} />);

    expectSprite(screen.getByRole("img"), "t0", "str-dex");
  });

  it("keeps the procedural avatar when a path has no sprite for that stage", () => {
    render(<Avatar seed="seed-1" stage="champion" stats={newlyCoveredStats} />);

    const image = screen.getByRole("img", { name: "Procedural character at Champion stage" });
    expect(image).not.toHaveAttribute("src");
  });

  it("renders the T1 sprite for an adept on a covered tier", () => {
    render(<Avatar seed="seed-1" stage="adept" stats={coveredStats} />);

    const image = screen.getByRole("img", { name: "T1 pixel-art character at Adept stage" });
    expectSprite(image, "t1", "str-dex");
  });

  it("renders the T2 sprite for a champion on a covered tier", () => {
    render(<Avatar seed="seed-1" stage="champion" stats={coveredStats} />);

    const image = screen.getByRole("img", { name: "T2 pixel-art character at Champion stage" });
    expectSprite(image, "t2", "str-dex");
  });

  it("renders the T3 sprite for an awakened character on a covered tier", () => {
    render(<Avatar seed="seed-1" stage="awakened" stats={coveredStats} />);

    const image = screen.getByRole("img", { name: "T3 pixel-art character at Awakened stage" });
    expectSprite(image, "t3", "str-dex");
  });

  it("renders the T0 sprite for a newly covered path", () => {
    render(<Avatar seed="seed-1" stage="novice" stats={newlyCoveredStats} />);

    const image = screen.getByRole("img", { name: "T0 pixel-art character at Novice stage" });
    expectSprite(image, "t0", "str-cha");
  });

  it("keeps the procedural avatar when stats are missing", () => {
    render(<Avatar seed="seed-1" stage="novice" />);

    const image = screen.getByRole("img", { name: "Procedural character at Novice stage" });
    expect(image).not.toHaveAttribute("src");
  });
});
