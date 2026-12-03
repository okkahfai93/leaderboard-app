import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/features/auth/AuthProvider";
import { FullPageSpinner } from "@/components/States";
import { EmptyState } from "@/components/States";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { homePath } from "@/lib/modeHome";
import { useAdventureMode } from "@/lib/useAdventureMode";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner label={t("states.checkingSession")} />;
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}

export function RequireOrganizer({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { session, profile, loading, profileLoading } = useAuth();
  const adventure = useAdventureMode();

  if (loading || (session && profileLoading && !profile)) {
    return <FullPageSpinner label={t("states.checkingOrganizer")} />;
  }
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (profile?.role !== "organizer" && profile?.role !== "admin") {
    return (
      <EmptyState
        title={t("guards.organizerTitle")}
        description={t("guards.organizerBody")}
        action={
          <Button asChild variant="outline">
            <Link to={homePath(adventure)}>
              {adventure ? t("common.backToLeaderboard") : t("common.backToEvents")}
            </Link>
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { session, profile, loading, profileLoading } = useAuth();
  const adventure = useAdventureMode();

  if (loading || (session && profileLoading && !profile)) {
    return <FullPageSpinner label={t("states.checkingAdmin")} />;
  }
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (profile?.role !== "admin") {
    return (
      <EmptyState
        title={t("guards.adminTitle")}
        description={t("guards.adminBody")}
        action={
          <Button asChild variant="outline">
            <Link to={homePath(adventure)}>
              {adventure ? t("common.backToLeaderboard") : t("common.backToEvents")}
            </Link>
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
}

export function RequireAdventureMode({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { session, profile, profileLoading } = useAuth();

  if (session && profileLoading && !profile) {
    return <FullPageSpinner label={t("states.checkingDisplayMode")} />;
  }
  if (!profile?.adventure_mode) {
    return (
      <EmptyState
        title={t("guards.adventureTitle")}
        description={t("guards.adventureBody")}
        action={
          <Button asChild variant="outline">
            <Link to="/organizer">{t("guards.backToOrganizer")}</Link>
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
}
