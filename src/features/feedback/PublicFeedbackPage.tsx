import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, MessageSquare } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AppVersion } from "@/components/AppVersion";
import { FullPageSpinner } from "@/components/States";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/features/auth/AuthProvider";
import { FeedbackComposer } from "@/features/feedback/FeedbackComposer";
import { config } from "@/lib/config";
import { useSettings } from "@/lib/api";

export function PublicFeedbackPage() {
  const { t } = useTranslation();
  const { loading } = useAuth();
  const { data: settings, isLoading } = useSettings();
  const [submitted, setSubmitted] = useState(false);

  if (loading || isLoading) {
    return (
      <div className="relative">
        <div className="absolute right-4 top-4 z-10 flex items-center gap-1">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
        <FullPageSpinner label={t("feedback.publicLoading")} />
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-2xl space-y-6 px-4 py-10">
      <div className="flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
      </div>

      <div className="space-y-2 text-center">
        <p className="eyebrow">{settings?.name ?? config.communityName}</p>
        <h1 className="font-display text-3xl font-semibold tracking-wide">
          {t("feedback.publicTitle")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("feedback.publicDescription")}</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4 text-amber-600 dark:text-amber-300" />{" "}
            {t("feedback.publicCardTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {submitted ? (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700 dark:text-emerald-300" />
              <div className="space-y-1">
                <h2 className="font-display text-xl font-semibold">
                  {t("feedback.publicSentTitle")}
                </h2>
                <p className="text-sm text-muted-foreground">{t("feedback.publicSentBody")}</p>
              </div>
              <Button variant="outline" onClick={() => setSubmitted(false)}>
                {t("feedback.sendAnother")}
              </Button>
            </div>
          ) : (
            <FeedbackComposer mode="public" onSubmitted={() => setSubmitted(true)} />
          )}
        </CardContent>
      </Card>

      <AppVersion className="block text-center" />
    </div>
  );
}
