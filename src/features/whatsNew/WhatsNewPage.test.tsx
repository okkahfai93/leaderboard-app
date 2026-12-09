import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import i18n from "@/i18n";
import { LATEST_RELEASE_ID } from "@/content/releaseNotes";
import { WhatsNewPage } from "@/features/whatsNew/WhatsNewPage";
import { WHATS_NEW_SEEN_STORAGE_KEY, useWhatsNewStore } from "@/stores/whatsNew";

describe("WhatsNewPage", () => {
  beforeEach(() => {
    useWhatsNewStore.setState({ seenId: null });
  });

  it("renders the latest updates first", () => {
    render(<WhatsNewPage />);

    expect(screen.getByRole("heading", { name: "What's new" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Latest updates" })).toBeInTheDocument();
    expect(
      screen.getByText(/Your character now gets a new look at every stage/),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "v0.8.0" })).toBeInTheDocument();
  });

  it("marks the latest release as seen on mount", () => {
    render(<WhatsNewPage />);

    expect(window.localStorage.getItem(WHATS_NEW_SEEN_STORAGE_KEY)).toBe(LATEST_RELEASE_ID);
    expect(useWhatsNewStore.getState().seenId).toBe(LATEST_RELEASE_ID);
  });

  it("falls back to English copy when Chinese is selected", async () => {
    await i18n.changeLanguage("zh-CN");

    render(<WhatsNewPage />);

    expect(screen.getByRole("heading", { name: "新功能" })).toBeInTheDocument();
    expect(
      screen.getByText(/Your character now gets a new look at every stage/),
    ).toBeInTheDocument();
  });

  it("does not render admin-only wording", () => {
    const { container } = render(<WhatsNewPage />);

    expect(container.textContent).not.toMatch(/admin/i);
  });
});
