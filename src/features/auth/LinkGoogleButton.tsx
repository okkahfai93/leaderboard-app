import { useState } from "react";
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

function describeLinkError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("manual linking") || normalized.includes("manual_linking")) {
    return "Manual linking is disabled for this project.";
  }
  if (
    normalized.includes("already") &&
    (normalized.includes("linked") || normalized.includes("identity"))
  ) {
    return "That Google account is already linked to another member. Sign in with Google instead.";
  }
  if (
    normalized.includes("already") &&
    (normalized.includes("registered") || normalized.includes("exists") || normalized.includes("email"))
  ) {
    return "That Google email belongs to another account. Sign in with it instead.";
  }
  if (normalized.includes("disabled") || normalized.includes("not enabled")) {
    return "Manual linking is disabled for this project.";
  }
  return message;
}

export function LinkGoogleButton({ className }: { className?: string }) {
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
        cause instanceof Error ? cause.message : "Could not start linking Google.";
      setError(describeLinkError(message));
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
        {submitting ? "Opening Google" : "Link Google"}
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Google not linked</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
