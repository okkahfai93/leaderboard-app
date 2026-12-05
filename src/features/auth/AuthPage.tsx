import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthPanel } from "@/features/auth/AuthPanel";
import { Logo } from "@/components/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AppVersion } from "@/components/AppVersion";
import { Card, CardContent } from "@/components/ui/card";
import { config } from "@/lib/config";

export function AuthPage({
  mode,
  communityName,
  communitySlug,
  from,
}: {
  mode: "login" | "join";
  communityName?: string;
  communitySlug?: string;
  from?: string;
}) {
  const { t } = useTranslation();
  const name = communityName || config.communityName;
  const slug = communitySlug || config.communitySlug;
  const isLogin = mode === "login";

  return (
    <div className="relative grid min-h-[calc(100vh-5rem)] place-items-center px-4 py-10">
      <div className="absolute right-4 top-4 flex items-center gap-1">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center">
          <Logo to={isLogin ? "/login" : `/join/${slug}`} />
        </div>
        <Card>
          <CardContent className="space-y-5 p-6 sm:p-6">
            <div className="space-y-1 text-center">
              <h1 className="font-display text-2xl font-semibold">
                {isLogin ? t("auth.signIn") : t("auth.joinCommunity", { name })}
              </h1>
              <p className="text-sm text-muted-foreground">
                {isLogin ? t("auth.loginSubtitle") : t("auth.joinSubtitle")}
              </p>
            </div>

            {isLogin ? (
              <AuthPanel
                order="google-first"
                showGuest={false}
                emailCollapsed={false}
                postAuthRedirect={from}
              />
            ) : (
              <AuthPanel
                order="guest-first"
                guestSubmitLabel={t("auth.joinWithMyName")}
                showDisplayName
                emailCollapsed
                postAuthRedirect={from}
              />
            )}

            <p className="text-center text-xs text-muted-foreground">
              {isLogin ? (
                <>
                  {t("auth.newHere")}{" "}
                  <Link to={`/join/${slug}`} className="text-amber-700 underline-offset-4 hover:underline dark:text-amber-300">
                    {t("auth.joinWithName")}
                  </Link>
                </>
              ) : (
                <>
                  {t("auth.alreadyMember")}{" "}
                  <Link to="/login" className="text-amber-700 underline-offset-4 hover:underline dark:text-amber-300">
                    {t("auth.signIn")}
                  </Link>
                </>
              )}
            </p>
          </CardContent>
        </Card>
        <AppVersion className="block text-center" />
      </div>
    </div>
  );
}
