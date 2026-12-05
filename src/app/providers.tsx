import { BrowserRouter } from "react-router-dom";
import { SWRConfig } from "swr";
import { I18nextProvider } from "react-i18next";
import i18n from "@/i18n";
import { ThemeProvider } from "@/features/theme/ThemeProvider";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { AchievementCelebration } from "@/features/achievements/AchievementCelebration";
import { AchievementPreviewButton } from "@/features/achievements/AchievementPreviewButton";
import { TitleAchievementWatcher } from "@/features/achievements/TitleAchievementWatcher";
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
              <TitleAchievementWatcher />
              <ErrorBoundary>{children}</ErrorBoundary>
              <Toaster />
              <AchievementCelebration />
              <AchievementPreviewButton />
            </AuthProvider>
          </BrowserRouter>
        </SWRConfig>
      </ThemeProvider>
    </I18nextProvider>
  );
}
