import { Navigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/features/auth/AuthProvider";
import { AuthPage } from "@/features/auth/AuthPage";
import { FullPageSpinner } from "@/components/States";
import { useSettings } from "@/lib/api";

export function LoginPage() {
  const { t } = useTranslation();
  const { session, loading } = useAuth();
  const { data: settings } = useSettings();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  if (loading) return <FullPageSpinner label={t("auth.checkingSession")} />;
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
