import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const invalidateNotifications = vi.fn();

function makeSdk() {
  const listeners: Record<string, Array<(event: unknown) => void>> = {};
  return {
    init: vi.fn(async () => {}),
    login: vi.fn(async () => {}),
    logout: vi.fn(async () => {}),
    User: {
      setLanguage: vi.fn(),
      addTags: vi.fn(),
      PushSubscription: {
        id: "subscription-1",
        optedIn: false,
        optIn: vi.fn(async () => {}),
        optOut: vi.fn(async () => {}),
        addEventListener: vi.fn((event: string, callback: (event: unknown) => void) => {
          (listeners[`sub:${event}`] ??= []).push(callback);
        }),
      },
    },
    Notifications: {
      isPushSupported: vi.fn(() => true),
      permission: true,
      requestPermission: vi.fn(async () => true),
      addEventListener: vi.fn((event: string, callback: (event: unknown) => void) => {
        (listeners[`notif:${event}`] ??= []).push(callback);
      }),
    },
    Slidedown: { promptPush: vi.fn() },
    listeners,
  };
}

type FakeSdk = ReturnType<typeof makeSdk>;

function markScriptLoaded() {
  const script = document.createElement("script");
  script.dataset.onesignalSdk = "true";
  script.dataset.loaded = "true";
  document.head.appendChild(script);
}

function installImmediateSdk(sdk: FakeSdk) {
  const queue = {
    push: (callback: (sdk: FakeSdk) => void | Promise<void>) => {
      void callback(sdk);
    },
  };
  window.OneSignalDeferred = queue as unknown as typeof window.OneSignalDeferred;
}

async function loadModule(appId = "test-app-id") {
  vi.resetModules();
  vi.doMock("@/lib/config", () => ({ config: { onesignalAppId: appId } }));
  vi.doMock("@/lib/api", () => ({ invalidateNotifications }));
  return await import("@/lib/onesignal");
}

async function initModule(appId = "test-app-id") {
  markScriptLoaded();
  const mod = await loadModule(appId);
  const sdk = makeSdk();
  installImmediateSdk(sdk);
  await mod.initOneSignal();
  return { mod, sdk };
}

function stubNotification(
  permission: NotificationPermission = "default",
  result: NotificationPermission = "granted",
) {
  const requestPermission = vi.fn(async () => result);
  vi.stubGlobal("Notification", { permission, requestPermission });
  return requestPermission;
}

describe("onesignal", () => {
  beforeEach(() => {
    document.querySelectorAll("script[data-onesignal-sdk]").forEach((element) => element.remove());
    window.OneSignalDeferred = [];
    invalidateNotifications.mockClear();
    stubNotification();
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does nothing when the app id is missing", async () => {
    const mod = await loadModule("");

    expect(mod.isOneSignalConfigured()).toBe(false);
    await expect(mod.initOneSignal()).resolves.toBe(false);
    await expect(mod.enableOneSignalPush()).resolves.toBe(false);
    expect(document.querySelector("script[data-onesignal-sdk]")).toBeNull();
  });

  it("initializes once and links the signed-in profile", async () => {
    const { mod, sdk } = await initModule();

    expect(sdk.init).toHaveBeenCalledTimes(1);
    expect(sdk.Notifications.addEventListener).toHaveBeenCalledWith(
      "foregroundWillDisplay",
      expect.any(Function),
    );

    await mod.loginOneSignal("profile-1");
    expect(sdk.login).toHaveBeenCalledWith("profile-1");

    await mod.loginOneSignal("profile-1");
    expect(sdk.init).toHaveBeenCalledTimes(1);
    expect(sdk.login).toHaveBeenCalledTimes(2);
  });

  it("maps languages to OneSignal codes", async () => {
    const { mod, sdk } = await initModule();

    await mod.setOneSignalLanguage("zh-CN");
    expect(sdk.User.setLanguage).toHaveBeenCalledWith("zh-Hans");

    await mod.setOneSignalLanguage("en");
    expect(sdk.User.setLanguage).toHaveBeenLastCalledWith("en");
  });

  it("requests permission before opting in", async () => {
    const requestPermission = stubNotification("default", "granted");
    const { mod, sdk } = await initModule();

    await expect(mod.enableOneSignalPush()).resolves.toBe(true);
    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(sdk.User.PushSubscription.optIn).toHaveBeenCalledTimes(1);
  });

  it("does not opt in when permission is refused", async () => {
    stubNotification("default", "denied");
    const { mod, sdk } = await initModule();

    await expect(mod.enableOneSignalPush()).resolves.toBe(false);
    expect(sdk.User.PushSubscription.optIn).not.toHaveBeenCalled();
  });

  it("opts in without re-prompting when permission is already granted", async () => {
    const requestPermission = stubNotification("granted", "granted");
    const { mod, sdk } = await initModule();

    await expect(mod.enableOneSignalPush()).resolves.toBe(true);
    expect(requestPermission).not.toHaveBeenCalled();
    expect(sdk.User.PushSubscription.optIn).toHaveBeenCalledTimes(1);
  });

  it("suppresses foreground notifications only while the page is visible", async () => {
    const { sdk } = await initModule();
    const handler = sdk.listeners["notif:foregroundWillDisplay"]?.[0];

    const preventDefault = vi.fn();
    handler?.({ preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(invalidateNotifications).toHaveBeenCalled();

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    handler?.({ preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it("logs out only after initialization", async () => {
    const mod = await loadModule();
    await mod.logoutOneSignal();
    expect(document.querySelector("script[data-onesignal-sdk]")).toBeNull();

    markScriptLoaded();
    const sdk = makeSdk();
    installImmediateSdk(sdk);
    await mod.initOneSignal();

    await mod.logoutOneSignal();
    expect(sdk.logout).toHaveBeenCalledTimes(1);
  });
});
