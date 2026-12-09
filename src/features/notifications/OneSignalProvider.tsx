import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  enableOneSignalPush,
  getPushPermission,
  isOneSignalConfigured,
  loginOneSignal,
  logoutOneSignal,
  readOneSignalState,
  setOneSignalLanguage,
  subscribeOneSignal,
  type OneSignalState,
} from "@/lib/onesignal";

export interface OneSignalContextValue extends OneSignalState {
  configured: boolean;
  ready: boolean;
  enablePush: () => Promise<boolean>;
  refresh: () => Promise<void>;
}

const defaultValue: OneSignalContextValue = {
  configured: false,
  ready: false,
  supported: false,
  optedIn: false,
  permission: "unsupported",
  enablePush: async () => false,
  refresh: async () => undefined,
};

const OneSignalContext = createContext<OneSignalContextValue | null>(null);

export function OneSignalProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const { i18n } = useTranslation();
  const profileId = profile?.id ?? null;
  const language = i18n.language;
  const [state, setState] = useState<OneSignalState>(() => ({
    supported: false,
    optedIn: false,
    permission: getPushPermission(),
  }));
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    setState(await readOneSignalState());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!profileId) {
      setState({ supported: false, optedIn: false, permission: getPushPermission() });
      setReady(false);
      void logoutOneSignal();
      return;
    }

    let active = true;
    void (async () => {
      await loginOneSignal(profileId);
      if (!active) return;
      await setOneSignalLanguage(language);
      if (!active) return;
      await refresh();
    })();

    return () => {
      active = false;
    };
  }, [profileId, language, refresh]);

  useEffect(() => {
    if (!profileId) return;
    return subscribeOneSignal(() => {
      void refresh();
    });
  }, [profileId, refresh]);

  useEffect(() => {
    if (!profileId) return;
    const refreshOnFocus = () => {
      void refresh();
    };
    const refreshOnVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshOnVisible);
    return () => {
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshOnVisible);
    };
  }, [profileId, refresh]);

  const enablePush = useCallback(async () => {
    const enabled = await enableOneSignalPush();
    await refresh();
    return enabled;
  }, [refresh]);

  const value = useMemo<OneSignalContextValue>(
    () => ({
      ...state,
      configured: isOneSignalConfigured(),
      ready,
      enablePush,
      refresh,
    }),
    [state, ready, enablePush, refresh],
  );

  return <OneSignalContext.Provider value={value}>{children}</OneSignalContext.Provider>;
}

export function useOneSignal(): OneSignalContextValue {
  return useContext(OneSignalContext) ?? defaultValue;
}
