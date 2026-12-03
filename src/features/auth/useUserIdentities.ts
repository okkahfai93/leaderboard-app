import { useCallback, useEffect, useRef, useState } from "react";
import type { UserIdentity } from "@supabase/supabase-js";
import i18n from "@/i18n";
import { useAuth } from "@/features/auth/AuthProvider";
import { supabase } from "@/lib/supabase";

export function useUserIdentities() {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const userUpdatedAt = session?.user.updated_at ?? null;
  const isAnonymous = Boolean(session?.user.is_anonymous);
  const requestId = useRef(0);
  const [identities, setIdentities] = useState<UserIdentity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const id = requestId.current + 1;
    requestId.current = id;

    if (!userId) {
      setIdentities([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data, error: identityError } = await supabase.auth.getUserIdentities();
      if (requestId.current !== id) return;
      if (identityError) throw identityError;
      setIdentities(data.identities);
    } catch (cause) {
      if (requestId.current !== id) return;
      setIdentities([]);
      setError(
        cause instanceof Error ? cause.message : i18n.t("errors.identitiesLoad"),
      );
    } finally {
      if (requestId.current === id) setLoading(false);
    }
  }, [userId]);

  const sessionSignature = `${userId ?? ""}|${userUpdatedAt ?? ""}|${isAnonymous}`;
  const lastSessionSignature = useRef<string | null>(null);

  useEffect(() => {
    if (lastSessionSignature.current === sessionSignature) return;
    lastSessionSignature.current = sessionSignature;
    void refresh();
  }, [refresh, sessionSignature]);

  return {
    identities,
    googleLinked: identities.some((identity) => identity.provider === "google"),
    loading,
    error,
    refresh,
  };
}
