import { useState, type FormEvent } from "react";
import { Trans, useTranslation } from "react-i18next";
import { MailCheck, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Spinner } from "@/components/States";
import { setPostAuthRedirect } from "@/features/auth/postAuthRedirect";
import type { CaptchaControls } from "@/features/auth/useCaptcha";
import { isCaptchaError } from "@/features/auth/useCaptcha";
import { authCallbackUrl } from "@/lib/config";
import { supabase } from "@/lib/supabase";

export function MagicLinkForm({
  showDisplayName = false,
  submitLabel,
  compact = false,
  postAuthRedirect,
  captcha,
}: {
  showDisplayName?: boolean;
  submitLabel?: string;
  compact?: boolean;
  postAuthRedirect?: string;
  captcha: CaptchaControls;
}) {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { required: captchaRequired, token: captchaToken, reset: resetCaptcha } = captcha;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError(t("auth.invalidEmail"));
      return;
    }
    if (captchaRequired && !captchaToken) {
      setError(t("auth.magicCaptchaRequired"));
      return;
    }

    setSubmitting(true);
    try {
      if (postAuthRedirect) setPostAuthRedirect(postAuthRedirect);
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: {
          emailRedirectTo: authCallbackUrl(),
          captchaToken: captchaToken ?? undefined,
          data: displayName.trim() ? { display_name: displayName.trim() } : undefined,
        },
      });
      if (authError) throw authError;
      setSentTo(trimmed);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : t("auth.magicSendFailed");
      setError(isCaptchaError(message) ? t("auth.captchaFailed") : message);
    } finally {
      setSubmitting(false);
      resetCaptcha();
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-3 text-center">
        <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-emerald-400/15 text-emerald-700 dark:text-emerald-300">
          <MailCheck className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-display text-base font-semibold">{t("auth.checkInbox")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            <Trans
              i18nKey="auth.magicSent"
              values={{ email: sentTo }}
              components={{ strong: <span className="font-medium text-foreground" /> }}
            />
          </p>
        </div>
        <Button variant="ghost" size="sm" className="w-full" onClick={() => setSentTo(null)}>
          {t("auth.differentEmail")}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {showDisplayName && (
        <div className="space-y-2">
          <Label htmlFor="display-name">{t("auth.displayName")}</Label>
          <Input
            id="display-name"
            name="name"
            placeholder={t("auth.displayNamePlaceholder")}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={60}
            autoComplete="nickname"
          />
          {!compact && (
            <p className="text-xs text-muted-foreground">{t("auth.displayNameHelp")}</p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="email">{t("common.email")}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{t("auth.magicFailedTitle")}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" variant="gold" className="w-full" disabled={submitting}>
        {submitting ? <Spinner /> : <Send className="h-4 w-4" />}
        {submitting ? t("auth.sendingLink") : (submitLabel ?? t("auth.sendMagicLink"))}
      </Button>
      <p className="text-center text-xs text-muted-foreground">{t("auth.noPassword")}</p>
    </form>
  );
}
