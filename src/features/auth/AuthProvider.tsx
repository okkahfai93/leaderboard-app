import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import i18n from "@/i18n";
import { ensureProfile } from "@/lib/api";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { useAchievementCelebrationStore } from "@/stores/achievementCelebration";
import type { Profile } from "@/types/db";

interface AuthContextValue {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  profileLoading: boolean;
  error: string | null;
  isOrganizer: boolean;
  isAdmin: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : i18n.t("errors.sessionRestore"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setError(null);
        useAchievementCelebrationStore.getState().clearAchievements();
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id;
  const userUpdatedAt = session?.user?.updated_at;
  const isAnonymous = session?.user?.is_anonymous;

  const loadProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null);
      return;
    }
    const id = requestId.current + 1;
    requestId.current = id;
    setProfileLoading(true);
    setError(null);
    try {
      const loaded = await ensureProfile();
      if (requestId.current === id) setProfile(loaded);
    } catch (cause) {
      if (requestId.current === id) {
        setError(cause instanceof Error ? cause.message : i18n.t("errors.profileLoad"));
      }
    } finally {
      if (requestId.current === id) setProfileLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadProfile();
    // Reload when the auth user is updated (for example after linking an
    // identity) even though the loader itself only needs the user id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, userUpdatedAt, isAnonymous]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    useAchievementCelebrationStore.getState().clearAchievements();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      loading,
      profileLoading,
      error,
      isOrganizer: profile?.role === "organizer" || profile?.role === "admin",
      isAdmin: profile?.role === "admin",
      refreshProfile: loadProfile,
      signOut,
    }),
    [session, profile, loading, profileLoading, error, loadProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
