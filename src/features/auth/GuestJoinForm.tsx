import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Spinner } from "@/components/States";
import type { CaptchaControls } from "@/features/auth/useCaptcha";
import { isCaptchaError } from "@/features/auth/useCaptcha";
import { supabase } from "@/lib/supabase";

export function GuestJoinForm({
  submitLabel,
  onAuthenticated,
  captcha,
}: {
  submitLabel?: string;
  onAuthenticated?: () => void | Promise<void>;
  captcha: CaptchaControls;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { required: captchaRequired, token: captchaToken, reset: resetCaptcha } = captcha;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t("auth.guestNameRequired"));
      return;
    }
    if (captchaRequired && !captchaToken) {
      setError(t("auth.guestCaptchaRequired"));
      return;
    }

    setSubmitting(true);
    try {
      const { error: authError } = await supabase.auth.signInAnonymously({
        options: {
          captchaToken: captchaToken ?? undefined,
          data: { display_name: trimmed.slice(0, 60) },
        },
      });
      if (authError) throw authError;
      if (onAuthenticated) await onAuthenticated();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : t("auth.guestCreateFailed");
      setError(
        message.toLowerCase().includes("anonymous sign-ins are disabled")
          ? t("auth.guestDisabled")
          : isCaptchaError(message)
            ? t("auth.captchaFailed")
            : message,
      );
    } finally {
      setSubmitting(false);
      resetCaptcha();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="guest-name">{t("auth.guestNameLabel")}</Label>
        <Input
          id="guest-name"
          name="name"
          placeholder={t("auth.guestNamePlaceholder")}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          autoComplete="nickname"
          required
        />
        <p className="text-xs text-muted-foreground">
          {t("auth.guestNameHelp")}
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{t("auth.guestFailedTitle")}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" variant="gold" className="w-full" disabled={submitting}>
        {submitting ? <Spinner /> : <UserRound className="h-4 w-4" />}
        {submitting ? t("auth.creatingGuest") : (submitLabel ?? t("auth.joinAsGuest"))}
      </Button>
    </form>
  );
}
