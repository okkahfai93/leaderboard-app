import { useEffect } from "react";
import { mutate } from "swr";
import { useAuth } from "@/features/auth/AuthProvider";
import { config } from "@/lib/config";
import { invalidateNotifications, syncNotifications } from "@/lib/api";

export function NotificationWatcher() {
  const { profile } = useAuth();
  const profileId = profile?.id ?? null;

  useEffect(() => {
    void mutate(
      (key) => typeof key === "string" && key.startsWith("notifications:"),
      undefined,
      { revalidate: false },
    );

    if (!profileId) {
      return;
    }

    let active = true;
    let syncing = false;

    async function run() {
      if (!active || syncing) return;
      syncing = true;
      try {
        await syncNotifications(config.appVersion);
        if (active) invalidateNotifications();
      } catch {
        void 0;
      } finally {
        syncing = false;
      }
    }

    void run();
    const interval = window.setInterval(() => void run(), 60_000);
    const handleFocus = () => void run();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void run();
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [profileId]);

  return null;
}
