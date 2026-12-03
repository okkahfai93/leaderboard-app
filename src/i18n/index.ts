import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "@/i18n/locales/en";
import zhCN from "@/i18n/locales/zh-CN";

export type AppLanguage = "en" | "zh-CN";

export const SUPPORTED_LANGUAGES: AppLanguage[] = ["en", "zh-CN"];
export const LANGUAGE_STORAGE_KEY = "community-quest-language";

export function normalizeLanguage(value: string | null | undefined): AppLanguage | null {
  if (!value) return null;
  const normalized = value.toLowerCase();
  if (normalized === "en" || normalized.startsWith("en-")) return "en";
  if (normalized === "zh" || normalized.startsWith("zh-")) return "zh-CN";
  return null;
}

function readStoredLanguage(): AppLanguage | null {
  try {
    if (typeof window === "undefined") return null;
    return normalizeLanguage(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return null;
  }
}

function writeStoredLanguage(language: AppLanguage): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Storage is optional; the in-memory language still works.
  }
}

export function detectLanguage(): AppLanguage {
  const stored = readStoredLanguage();
  if (stored) return stored;

  if (typeof navigator !== "undefined") {
    const candidates = navigator.languages?.length
      ? navigator.languages
      : [navigator.language];
    for (const candidate of candidates) {
      const normalized = normalizeLanguage(candidate);
      if (normalized) return normalized;
    }
  }

  return "en";
}

export function currentLanguage(): AppLanguage {
  return normalizeLanguage(i18n.resolvedLanguage ?? i18n.language) ?? "en";
}

export function isChinese(): boolean {
  return currentLanguage() === "zh-CN";
}

function applyDocumentLanguage(language: AppLanguage): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = language;
  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.setAttribute("content", i18n.t("meta.description"));
  }
}

export function setAppLanguage(language: AppLanguage | string): void {
  const next = normalizeLanguage(language) ?? "en";
  writeStoredLanguage(next);
  void i18n.changeLanguage(next).then(() => applyDocumentLanguage(next));
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    "zh-CN": { translation: zhCN },
  },
  lng: detectLanguage(),
  fallbackLng: "en",
  supportedLngs: SUPPORTED_LANGUAGES,
  returnNull: false,
  initAsync: false,
  interpolation: { escapeValue: false },
});

applyDocumentLanguage(currentLanguage());

i18n.on("languageChanged", (language) => {
  applyDocumentLanguage(normalizeLanguage(language) ?? "en");
});

export default i18n;
