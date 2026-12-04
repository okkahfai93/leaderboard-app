import { Link, Navigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/features/auth/AuthProvider";
import { AuthPage } from "@/features/auth/AuthPage";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppVersion } from "@/components/AppVersion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FullPageSpinner } from "@/components/States";
import { useSettings } from "@/lib/api";

export function JoinPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const { session, loading } = useAuth();
  const { data: settings, error, isLoading } = useSettings();

  if (loading || isLoading) {
    return (
      <div className="relative">
        <div className="absolute right-4 top-4 z-10 flex items-center gap-1">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
        <FullPageSpinner label={t("auth.loadingCommunity")} />
      </div>
    );
  }

  if (error || !settings) {
    return (
      <div className="relative mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4">
        <div className="absolute right-0 top-4 z-10 flex items-center gap-1">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
        <Card className="w-full">
          <CardContent className="space-y-4 pt-6">
            <Alert variant="destructive">
              <AlertTitle>{t("auth.joinUnavailableTitle")}</AlertTitle>
              <AlertDescription>{t("auth.joinUnavailableBody")}</AlertDescription>
            </Alert>
            <Button asChild variant="outline" className="w-full">
              <Link to="/login">{t("auth.goToSignIn")}</Link>
            </Button>
          </CardContent>
        </Card>
        <AppVersion className="mt-2 block text-center" />
      </div>
    );
  }

  if (slug && settings.slug !== slug) {
    return (
      <div className="relative mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4">
        <div className="absolute right-0 top-4 z-10 flex items-center gap-1">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
        <Card className="w-full text-center">
          <CardContent className="space-y-3 pt-6">
            <h1 className="font-display text-xl font-semibold">{t("auth.joinInactiveTitle")}</h1>
            <p className="text-sm text-muted-foreground">
              {t("auth.joinInactiveBody", { slug: settings.slug })}
            </p>
            <Button asChild variant="gold">
              <Link to={`/join/${settings.slug}`}>{t("auth.openCurrentJoin")}</Link>
            </Button>
          </CardContent>
        </Card>
        <AppVersion className="mt-2 block text-center" />
      </div>
    );
  }

  if (session) return <Navigate to="/" replace />;

  return (
    <AuthPage
      mode="join"
      communityName={settings.name}
      communitySlug={settings.slug}
    />
  );
}
