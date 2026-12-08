import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AvatarHoverPreview } from "@/features/profile/AvatarHoverPreview";

const coveredStats = { str: 5, dex: 3, int: 2, cha: 2 };

function trigger() {
  return screen.getByTestId("avatar-hover-trigger");
}

describe("AvatarHoverPreview", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the enlarged avatar after a short mouse hover", () => {
    render(<AvatarHoverPreview seed="seed-1" stage="novice" stats={coveredStats} />);
    expect(screen.queryByTestId("avatar-hover-preview")).not.toBeInTheDocument();

    fireEvent.pointerEnter(trigger(), { pointerType: "mouse" });
    expect(screen.queryByTestId("avatar-hover-preview")).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(screen.getByTestId("avatar-hover-preview")).toBeInTheDocument();
  });

  it("closes the preview after the pointer leaves", () => {
    render(<AvatarHoverPreview seed="seed-1" stage="novice" stats={coveredStats} />);

    fireEvent.pointerEnter(trigger(), { pointerType: "mouse" });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(screen.getByTestId("avatar-hover-preview")).toBeInTheDocument();

    fireEvent.pointerLeave(trigger());
    expect(screen.getByTestId("avatar-hover-preview")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(screen.queryByTestId("avatar-hover-preview")).not.toBeInTheDocument();
  });

  it("does not open for touch input", () => {
    render(<AvatarHoverPreview seed="seed-1" stage="novice" stats={coveredStats} />);

    fireEvent.pointerEnter(trigger(), { pointerType: "touch" });
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(screen.queryByTestId("avatar-hover-preview")).not.toBeInTheDocument();
  });

  it("cancels a pending open when the pointer leaves quickly", () => {
    render(<AvatarHoverPreview seed="seed-1" stage="novice" stats={coveredStats} />);

    fireEvent.pointerEnter(trigger(), { pointerType: "mouse" });
    fireEvent.pointerLeave(trigger());
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(screen.queryByTestId("avatar-hover-preview")).not.toBeInTheDocument();
  });
});
