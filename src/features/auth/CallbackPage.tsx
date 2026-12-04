import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  clearPostAuthRedirect,
  hasPostAuthRedirect,
  readPostAuthRedirect,
} from "@/features/auth/postAuthRedirect";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppVersion } from "@/components/AppVersion";
import { FullPageSpinner } from "@/components/States";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { homePath } from "@/lib/modeHome";

export function CallbackPage() {
  const { t } = useTranslation();
  const { session, profile, loading, error } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [timedOut, setTimedOut] = useState(false);
  const [postAuthRedirect] = useState(readPostAuthRedirect);
  const [hadPostAuthRedirect] = useState(hasPostAuthRedirect);
  const errorDescription = params.get("error_description") ?? params.get("error");
  const sessionProviders = session?.user.app_metadata.providers ?? [];
  const linkIncomplete = Boolean(
    hadPostAuthRedirect &&
      session?.user.is_anonymous &&
      !sessionProviders.includes("google"),
  );
  const hasError = Boolean(errorDescription || timedOut || linkIncomplete);

  useEffect(() => {
    if (!session || hasError) return undefined;
    if (!profile && !error) return undefined;
    const destination = postAuthRedirect ?? homePath(profile?.adventure_mode ?? false);
    clearPostAuthRedirect();
    const timer = window.setTimeout(() => navigate(destination, { replace: true }), 350);
    return () => window.clearTimeout(timer);
  }, [session, hasError, postAuthRedirect, navigate, profile, error]);

  useEffect(() => {
    if (session || errorDescription) return undefined;
    const timer = window.setTimeout(() => setTimedOut(true), 8000);
    return () => window.clearTimeout(timer);
  }, [session, errorDescription]);

  useEffect(() => {
    if (hasError) clearPostAuthRedirect();
  }, [hasError]);

  if (loading) {
    return (
      <div className="relative">
        <div className="absolute right-4 top-4 z-10 flex items-center gap-1">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
        <FullPageSpinner label={t("auth.completingSignIn")} />
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="relative mx-auto grid min-h-[60vh] max-w-md place-items-center px-4">
        <div className="absolute right-0 top-4 z-10 flex items-center gap-1">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
        <Card className="w-full">
          <CardContent className="space-y-4 pt-6">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>{t("auth.signInProblem")}</AlertTitle>
              <AlertDescription>
                {errorDescription ??
                  (linkIncomplete
                    ? t("auth.linkIncomplete")
                    : t("auth.genericCallbackError"))}
              </AlertDescription>
            </Alert>
            {hadPostAuthRedirect ? (
              <Button asChild variant="gold" className="w-full">
                <Link to="/me">
                  {profile?.adventure_mode ? t("auth.backToMyCharacter") : t("auth.backToMyProfile")}
                </Link>
              </Button>
            ) : (
              <Button asChild variant="gold" className="w-full">
                <Link to="/login">{t("auth.backToSignIn")}</Link>
              </Button>
            )}
          </CardContent>
        </Card>
        <AppVersion className="mt-2 block text-center" />
      </div>
    );
  }

  if (session) {
    return (
      <div className="relative mx-auto grid min-h-[60vh] max-w-md place-items-center px-4">
        <div className="absolute right-0 top-4 z-10 flex items-center gap-1">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
        <Card className="w-full text-center">
          <CardContent className="space-y-3 pt-6">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700 dark:text-emerald-300" />
            <h1 className="font-display text-xl font-semibold">{t("auth.youAreIn")}</h1>
            <p className="text-sm text-muted-foreground">{t("auth.openingSeason")}</p>
          </CardContent>
        </Card>
        <AppVersion className="mt-2 block text-center" />
      </div>
    );
  }

  return <FullPageSpinner label={t("auth.completingSignIn")} />;
}
