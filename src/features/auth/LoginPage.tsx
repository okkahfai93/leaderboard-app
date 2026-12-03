import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";
import { AuthPage } from "@/features/auth/AuthPage";
import { FullPageSpinner } from "@/components/States";
import { useSettings } from "@/lib/api";

export function LoginPage() {
  const { session, loading } = useAuth();
  const { data: settings } = useSettings();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  if (loading) return <FullPageSpinner label="Checking your session" />;
  if (session) return <Navigate to={from ?? "/"} replace />;

  return (
    <AuthPage
      mode="login"
      communityName={settings?.name}
      communitySlug={settings?.slug}
      from={from}
    />
  );
}
