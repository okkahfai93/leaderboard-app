import { useTranslation } from "react-i18next";
import { Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { LinkEmailForm } from "@/features/auth/LinkEmailForm";
import { LinkGoogleButton } from "@/features/auth/LinkGoogleButton";
import { useUserIdentities } from "@/features/auth/useUserIdentities";
import { GoogleMark } from "@/components/GoogleMark";
import { Spinner } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AccountCard() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const { googleLinked, loading, error, refresh } = useUserIdentities();

  if (!session) return null;

  const user = session.user;
  const email = user.email ?? null;
  const emailVerified = Boolean(user.email_confirmed_at ?? user.confirmed_at);
  const isAnonymous = Boolean(user.is_anonymous);
  const showGuestActions = isAnonymous && !googleLinked;

  return (
    <Card id="save-progress" className="border-border bg-muted/40">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-300" /> {t("auth.account")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                <Mail className="h-3.5 w-3.5" /> {t("common.email")}
              </p>
              <p className="truncate text-sm">{email ?? t("auth.noEmail")}</p>
            </div>
            {email && emailVerified && <Badge variant="success">{t("auth.verified")}</Badge>}
          </div>

          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{t("auth.google")}</p>
            {loading ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Spinner /> {t("auth.checkingIdentities")}
              </p>
            ) : error ? (
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-muted-foreground">
                  {t("auth.identitiesFailed")}
                </p>
                <Button variant="ghost" size="sm" onClick={() => void refresh()}>
                  {t("common.retry")}
                </Button>
              </div>
            ) : googleLinked ? (
              <Badge variant="success" className="gap-1.5">
                <GoogleMark className="h-3.5 w-3.5" /> {t("auth.googleLinked")}
              </Badge>
            ) : showGuestActions ? (
              <LinkGoogleButton />
            ) : (
              <p className="text-sm text-muted-foreground">{t("auth.notLinked")}</p>
            )}
          </div>
        </div>

        {showGuestActions && (
          <div className="space-y-3 border-t border-border/70 pt-4">
            <p className="text-sm text-muted-foreground">
              {t("auth.linkAccountBody")}
            </p>
            <LinkEmailForm embedded />
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          {t("auth.accountPrivacy")}
        </p>
      </CardContent>
    </Card>
  );
}
