import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";
import { FullPageSpinner } from "@/components/States";
import { EmptyState } from "@/components/States";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { homePath } from "@/lib/modeHome";
import { useAdventureMode } from "@/lib/useAdventureMode";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner label="Checking your session" />;
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}

export function RequireOrganizer({ children }: { children: ReactNode }) {
  const { session, profile, loading, profileLoading } = useAuth();
  const adventure = useAdventureMode();

  if (loading || (session && profileLoading && !profile)) {
    return <FullPageSpinner label="Checking organizer access" />;
  }
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (profile?.role !== "organizer" && profile?.role !== "admin") {
    return (
      <EmptyState
        title="Organizer access only"
        description="New email and Google accounts are organizers. Admins are assigned by the community's SQL-managed admin email list. Name-only guests can link an email or Google account to become an organizer."
        action={
          <Button asChild variant="outline">
            <Link to={homePath(adventure)}>
              {adventure ? "Back to the leaderboard" : "Back to events"}
            </Link>
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { session, profile, loading, profileLoading } = useAuth();
  const adventure = useAdventureMode();

  if (loading || (session && profileLoading && !profile)) {
    return <FullPageSpinner label="Checking admin access" />;
  }
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (profile?.role !== "admin") {
    return (
      <EmptyState
        title="Admin access only"
        description="App feedback is readable only by admins. Admins are assigned through the community's SQL-managed admin email list."
        action={
          <Button asChild variant="outline">
            <Link to={homePath(adventure)}>
              {adventure ? "Back to the leaderboard" : "Back to events"}
            </Link>
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
}

export function RequireAdventureMode({ children }: { children: ReactNode }) {
  const { session, profile, profileLoading } = useAuth();

  if (session && profileLoading && !profile) {
    return <FullPageSpinner label="Checking display mode" />;
  }
  if (!profile?.adventure_mode) {
    return (
      <EmptyState
        title="Adventure Mode only"
        description="Stat mappings are part of Adventure Mode. Turn Adventure Mode on in your profile to manage them."
        action={
          <Button asChild variant="outline">
            <Link to="/organizer">Back to organizer</Link>
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
}
