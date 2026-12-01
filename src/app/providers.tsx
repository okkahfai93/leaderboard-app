import { BrowserRouter } from "react-router-dom";
import { SWRConfig } from "swr";
import { AuthProvider } from "@/features/auth/AuthProvider";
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
        </AuthProvider>
      </BrowserRouter>
    </SWRConfig>
  );
}
