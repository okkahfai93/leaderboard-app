import { BrowserRouter } from "react-router-dom";
import { SWRConfig } from "swr";
import { I18nextProvider } from "react-i18next";
import i18n from "@/i18n";
import { ThemeProvider } from "@/features/theme/ThemeProvider";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { AchievementCelebration } from "@/features/achievements/AchievementCelebration";
import { DevPreviewDock } from "@/features/dev/DevPreviewDock";
import { ProgressionCelebrationWatcher } from "@/features/achievements/ProgressionCelebrationWatcher";
import { TitleAchievementWatcher } from "@/features/achievements/TitleAchievementWatcher";
import { NotificationWatcher } from "@/features/notifications/NotificationWatcher";
import { OneSignalProvider } from "@/features/notifications/OneSignalProvider";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <SWRConfig
          value={{
            revalidateOnFocus: true,
            shouldRetryOnError: false,
            keepPreviousData: true,
          }}
        >
          <BrowserRouter>
            <AuthProvider>
              <OneSignalProvider>
                <TitleAchievementWatcher />
                <ProgressionCelebrationWatcher />
                <NotificationWatcher />
                <ErrorBoundary>{children}</ErrorBoundary>
                <Toaster />
                <AchievementCelebration />
                <DevPreviewDock />
              </OneSignalProvider>
            </AuthProvider>
          </BrowserRouter>
        </SWRConfig>
      </ThemeProvider>
    </I18nextProvider>
  );
}
