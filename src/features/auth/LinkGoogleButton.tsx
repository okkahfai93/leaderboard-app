import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { GoogleMark } from "@/components/GoogleMark";
import { Spinner } from "@/components/States";
import {
  clearPostAuthRedirect,
  setPostAuthRedirect,
} from "@/features/auth/postAuthRedirect";
import { authCallbackUrl } from "@/lib/config";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

function describeLinkError(message: string, t: TFunction): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("manual linking") || normalized.includes("manual_linking")) {
    return t("auth.manualLinkingDisabled");
  }
  if (
    normalized.includes("already") &&
    (normalized.includes("linked") || normalized.includes("identity"))
  ) {
    return t("auth.googleAlreadyLinked");
  }
  if (
    normalized.includes("already") &&
    (normalized.includes("registered") || normalized.includes("exists") || normalized.includes("email"))
  ) {
    return t("auth.googleEmailTaken");
  }
  if (normalized.includes("disabled") || normalized.includes("not enabled")) {
    return t("auth.manualLinkingDisabled");
  }
  return message;
}

export function LinkGoogleButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    setSubmitting(true);
    setPostAuthRedirect("/me");
    try {
      const { error: linkError } = await supabase.auth.linkIdentity({
        provider: "google",
        options: {
          redirectTo: authCallbackUrl(),
          queryParams: { prompt: "select_account" },
        },
      });
      if (linkError) throw linkError;
    } catch (cause) {
      clearPostAuthRedirect();
      const message =
        cause instanceof Error ? cause.message : t("auth.linkGoogleFailed");
      setError(describeLinkError(message, t));
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        className={cn("w-full", className)}
        onClick={handleClick}
        disabled={submitting}
      >
        {submitting ? <Spinner /> : <GoogleMark />}
        {submitting ? t("auth.openingGoogle") : t("auth.linkGoogle")}
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>{t("auth.googleNotLinkedTitle")}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
