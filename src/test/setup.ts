import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";
import i18n from "@/i18n";

beforeEach(async () => {
  try {
    window.localStorage.clear();
  } catch {
    // Storage may be unavailable in some test environments.
  }
  await i18n.changeLanguage("en");
});
