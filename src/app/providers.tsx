import { BrowserRouter } from "react-router-dom";
import { SWRConfig } from "swr";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { AchievementCelebration } from "@/features/achievements/AchievementCelebration";
import { AchievementPreviewButton } from "@/features/achievements/AchievementPreviewButton";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{
        revalidateOnFocus: true,
        shouldRetryOnError: false,
        keepPreviousData: true,
      }}
    >
      <BrowserRouter>
        <AuthProvider>
          <ErrorBoundary>{children}</ErrorBoundary>
          <Toaster />
          <AchievementCelebration />
          <AchievementPreviewButton />
        </AuthProvider>
      </BrowserRouter>
    </SWRConfig>
  );
}
