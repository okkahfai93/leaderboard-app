import { useAuth } from "@/features/auth/AuthProvider";

/**
 * Viewer-centric display mode. A null profile is treated as Standard because
 * Standard is the default for new and unloaded members.
 */
export function useAdventureMode(): boolean {
  const { profile } = useAuth();
  return profile?.adventure_mode ?? false;
}
