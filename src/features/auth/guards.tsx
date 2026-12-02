import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";
import { FullPageSpinner } from "@/components/States";
import { EmptyState } from "@/components/States";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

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

  if (loading || (session && profileLoading && !profile)) {
    return <FullPageSpinner label="Checking organizer access" />;
  }
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (profile?.role !== "organizer") {
    return (
      <EmptyState
        title="Organizer access only"
        description="This area is limited to the pilot organizer account. Ask the organizer to update the seeded organizer email if this is unexpected."
        action={
          <Button asChild variant="outline">
            <Link to="/leaderboard">Back to the leaderboard</Link>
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
