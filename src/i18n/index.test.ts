import { afterEach, describe, expect, it } from "vitest";
import i18n, {
  LANGUAGE_STORAGE_KEY,
  detectLanguage,
  normalizeLanguage,
  setAppLanguage,
} from "@/i18n";
import en from "@/i18n/locales/en";
import zhCN from "@/i18n/locales/zh-CN";

function keyPaths(value: object, prefix = ""): string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof child === "string" ? [path] : keyPaths(child as object, path);
  });
}

describe("language detection", () => {
  afterEach(async () => {
    window.localStorage.clear();
    await i18n.changeLanguage("en");
  });

  it("normalizes supported language values", () => {
    expect(normalizeLanguage("en-US")).toBe("en");
    expect(normalizeLanguage("zh")).toBe("zh-CN");
    expect(normalizeLanguage("zh-Hans")).toBe("zh-CN");
    expect(normalizeLanguage("fr")).toBeNull();
  });

  it("prefers a stored language over the browser language", () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "zh-CN");
    expect(detectLanguage()).toBe("zh-CN");
  });

  it("persists the chosen language and updates the document language", async () => {
    setAppLanguage("zh-CN");
    await i18n.changeLanguage("zh-CN");
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("zh-CN");
    expect(document.documentElement.lang).toBe("zh-CN");
    expect(i18n.t("language.label")).toBe("语言");
  });
});

describe("translation resources", () => {
  it("has matching English and Simplified Chinese keys", () => {
    expect(keyPaths(zhCN)).toEqual(keyPaths(en));
  });

  it("has no empty translation values", () => {
    const values = (value: object): string[] =>
      Object.values(value).flatMap((child) =>
        typeof child === "string" ? [child] : values(child as object),
      );

    expect(values(en).every((value) => value.trim().length > 0)).toBe(true);
    expect(values(zhCN).every((value) => value.trim().length > 0)).toBe(true);
  });
});
