import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { GoogleMark } from "@/components/GoogleMark";
import { Spinner } from "@/components/States";
import { setPostAuthRedirect } from "@/features/auth/postAuthRedirect";
import { authCallbackUrl } from "@/lib/config";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export function GoogleSignInButton({
  label,
  variant = "outline",
  className,
  postAuthRedirect,
}: {
  label?: string;
  variant?: "outline" | "gold";
  className?: string;
  postAuthRedirect?: string;
}) {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    setSubmitting(true);
    if (postAuthRedirect) setPostAuthRedirect(postAuthRedirect);
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: authCallbackUrl() },
      });
      if (authError) throw authError;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : t("auth.googleStartFailed");
      const normalized = message.toLowerCase();
      setError(
        normalized.includes("not enabled") || normalized.includes("unsupported provider")
          ? t("auth.googleNotEnabled")
          : message,
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant={variant}
        className={cn("w-full", className)}
        onClick={handleClick}
        disabled={submitting}
      >
        {submitting ? <Spinner /> : <GoogleMark />}
        {submitting ? t("auth.openingGoogle") : (label ?? t("auth.continueWithGoogle"))}
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>{t("auth.googleUnavailable")}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
