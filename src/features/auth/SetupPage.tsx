import { useTranslation } from "react-i18next";
import { Database, KeyRound, Terminal } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AppVersion } from "@/components/AppVersion";

export function SetupPage() {
  const { t } = useTranslation();
  return (
    <div className="relative mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-12">
      <div className="absolute right-4 top-4 flex items-center gap-1">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
      <Logo className="mb-8" />
      <Card>
        <CardHeader>
          <p className="eyebrow">{t("auth.setupEyebrow")}</p>
          <CardTitle className="text-2xl">{t("auth.setupTitle")}</CardTitle>
          <p className="text-sm text-muted-foreground">{t("auth.setupBody")}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="surface-muted space-y-3 p-4">
            <div className="flex items-center gap-2 font-semibold">
              <Terminal className="h-4 w-4 text-amber-600 dark:text-amber-300" />
              {t("auth.startLocalStack")}
            </div>
            <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-emerald-300">
              <code>{`supabase start
supabase db reset`}</code>
            </pre>
          </div>
          <div className="surface-muted space-y-3 p-4">
            <div className="flex items-center gap-2 font-semibold">
              <KeyRound className="h-4 w-4 text-amber-600 dark:text-amber-300" />
              {t("auth.copyCredentials")}
            </div>
            <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-emerald-300">
              <code>{`cp .env.example .env
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
# from the output of "supabase status"`}</code>
            </pre>
          </div>
          <div className="surface-muted space-y-3 p-4">
            <div className="flex items-center gap-2 font-semibold">
              <Database className="h-4 w-4 text-amber-600 dark:text-amber-300" />
              {t("auth.setFirstAdmin")}
            </div>
            <p className="text-sm text-muted-foreground">{t("auth.adminEmailsBody")}</p>
            <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-emerald-300">
              <code>{`update public.community_settings
set admin_emails = array['owner@example.com'];`}</code>
            </pre>
            <p className="text-sm text-muted-foreground">{t("auth.adminEmailsNote")}</p>
          </div>
          <Button variant="outline" onClick={() => window.location.reload()}>
            {t("auth.reloadAfterSetup")}
          </Button>
        </CardContent>
      </Card>
      <AppVersion className="mt-6 block text-center" />
    </div>
  );
}
