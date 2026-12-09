import i18n from "@/i18n";
import { invalidateNotifications } from "@/lib/api";
import { config } from "@/lib/config";

export type PushPermission = NotificationPermission | "unsupported";

export interface OneSignalState {
  supported: boolean;
  optedIn: boolean;
  permission: PushPermission;
}

type PushSubscription = {
  id: string | null;
  optedIn: boolean;
  optIn: () => Promise<void>;
  optOut: () => Promise<void>;
  addEventListener: (event: "change", listener: (event: unknown) => void) => void;
};

type OneSignalSdk = {
  init: (options: Record<string, unknown>) => Promise<void>;
  login: (externalId: string) => Promise<void>;
  logout: () => Promise<void>;
  User: {
    setLanguage: (language: string) => void;
    addTags: (tags: Record<string, string>) => void;
    PushSubscription: PushSubscription;
  };
  Notifications: {
    isPushSupported: () => boolean;
    permission: boolean;
    requestPermission: () => Promise<boolean>;
    addEventListener: (event: string, listener: (event: unknown) => void) => void;
  };
  Slidedown: {
    promptPush: (options?: { force?: boolean }) => void;
  };
};

declare global {
  interface Window {
    OneSignalDeferred?: Array<(sdk: OneSignalSdk) => void | Promise<void>>;
  }
}

const SDK_URL = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
const stateListeners = new Set<() => void>();

let scriptPromise: Promise<void> | null = null;
let initPromise: Promise<boolean> | null = null;
let initialized = false;
let listenersRegistered = false;

export function isOneSignalConfigured(): boolean {
  return config.onesignalAppId.length > 0;
}

export function getPushPermission(): PushPermission {
  if (typeof window === "undefined" || typeof Notification === "undefined") return "unsupported";
  return Notification.permission;
}

function injectSdk(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>("script[data-onesignal-sdk]");
  if (existing) {
    if (existing.dataset.loaded === "true") return Promise.resolve();
    return new Promise((resolve) => {
      existing.addEventListener("load", () => resolve(), { once: true });
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.defer = true;
    script.dataset.onesignalSdk = "true";
    script.addEventListener(
      "load",
      () => {
        script.dataset.loaded = "true";
        resolve();
      },
      { once: true },
    );
    script.addEventListener("error", () => reject(new Error("Failed to load OneSignal")), {
      once: true,
    });
    document.head.appendChild(script);
  });
}

function ensureScript(): Promise<void> {
  if (!scriptPromise) {
    scriptPromise = injectSdk().catch((error) => {
      scriptPromise = null;
      throw error;
    });
  }
  return scriptPromise;
}

function withSdk<T>(callback: (sdk: OneSignalSdk) => Promise<T>): Promise<T | null> {
  if (!isOneSignalConfigured() || typeof window === "undefined") return Promise.resolve(null);

  return new Promise<T | null>((resolve) => {
    const queue = (window.OneSignalDeferred = window.OneSignalDeferred || []);
    queue.push(async (sdk) => {
      try {
        resolve(await callback(sdk));
      } catch (error) {
        console.error("[OneSignal] SDK call failed", error);
        resolve(null);
      }
    });
    void ensureScript().catch(() => resolve(null));
  });
}

function notifyStateListeners(): void {
  for (const listener of stateListeners) listener();
}

function registerListeners(sdk: OneSignalSdk): void {
  if (listenersRegistered) return;
  listenersRegistered = true;

  sdk.Notifications.addEventListener("permissionChange", notifyStateListeners);
  sdk.User.PushSubscription.addEventListener("change", notifyStateListeners);

  sdk.Notifications.addEventListener("foregroundWillDisplay", (event) => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      (event as { preventDefault?: () => void }).preventDefault?.();
      invalidateNotifications();
    }
  });

  sdk.Notifications.addEventListener("click", () => {
    invalidateNotifications();
  });
}

function oneSignalLanguage(language: string): string {
  return language.toLowerCase().startsWith("zh") ? "zh-Hans" : "en";
}

export function initOneSignal(): Promise<boolean> {
  if (!isOneSignalConfigured()) return Promise.resolve(false);
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const ready = await withSdk(async (sdk) => {
      await sdk.init({
        appId: config.onesignalAppId,
        ...(import.meta.env.DEV ? { allowLocalhostAsSecureOrigin: true } : {}),
        autoResubscribe: true,
        welcomeNotification: {
          disable: false,
          title: i18n.t("push.welcomeTitle"),
          message: i18n.t("push.welcomeMessage"),
          ...(typeof window !== "undefined"
            ? { url: `${window.location.origin}/notifications` }
            : {}),
        },
        notifyButton: { enable: false },
        promptOptions: {
          slidedown: {
            prompts: [{ type: "push", autoPrompt: false }],
          },
        },
        notificationClickHandlerMatch: "origin",
        notificationClickHandlerAction: "navigate",
      });
      registerListeners(sdk);
      return true;
    });

    if (!ready) {
      console.error(
        "[OneSignal] initialization failed; check the app ID, Site URL, and CDN access",
      );
      initPromise = null;
      return false;
    }
    initialized = true;
    return true;
  })();

  return initPromise;
}

export async function loginOneSignal(profileId: string): Promise<void> {
  if (!profileId) return;
  const ready = await initOneSignal();
  if (!ready) return;
  await withSdk(async (sdk) => {
    await sdk.login(profileId);
  });
}

export async function logoutOneSignal(): Promise<void> {
  if (!initialized) return;
  await withSdk(async (sdk) => {
    await sdk.logout();
  });
}

export async function setOneSignalLanguage(language: string): Promise<void> {
  if (!initialized) return;
  await withSdk(async (sdk) => {
    sdk.User.setLanguage(oneSignalLanguage(language));
  });
}

export async function readOneSignalState(): Promise<OneSignalState> {
  const permission = getPushPermission();
  if (!initialized) {
    return { supported: false, optedIn: false, permission };
  }
  const state = await withSdk(async (sdk) => ({
    supported: sdk.Notifications.isPushSupported(),
    optedIn: sdk.User.PushSubscription.optedIn,
    permission,
  }));
  return state ?? { supported: false, optedIn: false, permission };
}

export async function enableOneSignalPush(): Promise<boolean> {
  if (!isOneSignalConfigured()) return false;
  if (typeof window === "undefined" || typeof Notification === "undefined") return false;

  // Request permission before any await so the click's user gesture is preserved.
  let permission = Notification.permission;
  if (permission === "default") {
    if (typeof Notification.requestPermission !== "function") return false;
    try {
      permission = await Notification.requestPermission();
    } catch (error) {
      console.error("[OneSignal] permission request failed", error);
      return false;
    }
  }
  if (permission !== "granted") return false;

  const ready = await initOneSignal();
  if (!ready) return false;

  const result = await withSdk(async (sdk) => {
    if (!sdk.Notifications.isPushSupported()) return false;
    await sdk.User.PushSubscription.optIn();
    return true;
  });
  return result === true;
}

export function subscribeOneSignal(listener: () => void): () => void {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}
