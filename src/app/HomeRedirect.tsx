import { Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/features/auth/AuthProvider";
import { FullPageSpinner } from "@/components/States";
import { homePath } from "@/lib/modeHome";

export function HomeRedirect() {
  const { t } = useTranslation();
  const { session, profile, loading, error } = useAuth();

  const waitingForProfile = Boolean(session && !profile && !error);
  if (loading || waitingForProfile) {
    return <FullPageSpinner label={t("common.loadingApp")} />;
  }
  if (!session) {
    return <Navigate to="/login" replace state={{ from: "/" }} />;
  }

  return <Navigate to={homePath(profile?.adventure_mode ?? false)} replace />;
}
