import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Mail, PencilLine, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/States";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  attachMemberEmail,
  invalidateAdminMember,
  updateMemberDisplayName,
} from "@/lib/api";
import type { AdminUserIdentity, Profile } from "@/types/db";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function MemberEditCard({
  profile,
  identity,
  onUpdated,
}: {
  profile: Profile;
  identity: AdminUserIdentity;
  onUpdated?: () => void;
}) {
  const { t } = useTranslation();
  const { session } = useAuth();
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [email, setEmail] = useState(identity.email ?? "");
  const [savingName, setSavingName] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);

  useEffect(() => {
    setDisplayName(profile.display_name);
  }, [profile.display_name, profile.id]);

  useEffect(() => {
    setEmail(identity.email ?? "");
  }, [identity.email, profile.id]);

  const isSelf = session?.user.id === profile.id;
  const oauthProvider = identity.providers.find(
    (provider) => provider !== "anonymous" && provider !== "email",
  );
  const protectedAdmin = profile.role === "admin" && !isSelf;
  const canEditEmail = !oauthProvider && !protectedAdmin;
  const trimmedName = displayName.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const currentEmail = (identity.email ?? "").toLowerCase();
  const nameChanged = trimmedName !== profile.display_name;
  const emailChanged = normalizedEmail !== currentEmail;
  const emailValid = EMAIL_RE.test(normalizedEmail) && normalizedEmail.length <= 254;

  async function saveName() {
    if (!trimmedName) {
      toast.error(t("adminUsers.displayNameRequired"));
      return;
    }
    setSavingName(true);
    try {
      await updateMemberDisplayName(profile.id, trimmedName);
      invalidateAdminMember(profile.id);
      onUpdated?.();
      toast.success(t("adminUsers.displayNameUpdated"));
    } catch (cause) {
      toast.error(t("adminUsers.memberUpdateFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setSavingName(false);
    }
  }

  async function saveEmail() {
    if (!emailValid) {
      toast.error(t("adminUsers.emailInvalid"));
      return;
    }
    setSavingEmail(true);
    try {
      await attachMemberEmail(profile.id, normalizedEmail);
      invalidateAdminMember(profile.id);
      onUpdated?.();
      setEmailDialogOpen(false);
      toast.success(t("adminUsers.emailUpdated"));
    } catch (cause) {
      toast.error(t("adminUsers.memberUpdateFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setSavingEmail(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <PencilLine className="h-4 w-4 text-amber-600 dark:text-amber-300" />
          {t("adminUsers.memberSettingsTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="member-display-name">{t("adminUsers.displayNameLabel")}</Label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="member-display-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                maxLength={60}
                disabled={savingName}
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => void saveName()}
                disabled={savingName || !nameChanged || !trimmedName}
              >
                {savingName ? <Spinner /> : <UserRound className="h-4 w-4" />}
                {t("adminUsers.saveDisplayName")}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="member-email">{t("adminUsers.emailLabel")}</Label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="member-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={254}
                disabled={!canEditEmail || savingEmail}
                placeholder={t("adminUsers.emailPlaceholder")}
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setEmailDialogOpen(true)}
                disabled={!canEditEmail || savingEmail || !emailChanged || !emailValid}
              >
                {savingEmail ? <Spinner /> : <Mail className="h-4 w-4" />}
                {t("adminUsers.saveEmail")}
              </Button>
            </div>
          </div>
        </div>

        {oauthProvider && (
          <Alert variant="warning">
            <ShieldCheck className="h-4 w-4" />
            <AlertTitle>{t("adminUsers.oauthEmailTitle")}</AlertTitle>
            <AlertDescription>
              {t("adminUsers.oauthEmailBody", { provider: oauthProvider })}
            </AlertDescription>
          </Alert>
        )}

        {protectedAdmin && (
          <Alert variant="destructive">
            <ShieldCheck className="h-4 w-4" />
            <AlertTitle>{t("adminUsers.protectedAdminEmailTitle")}</AlertTitle>
            <AlertDescription>{t("adminUsers.protectedAdminEmailBody")}</AlertDescription>
          </Alert>
        )}

        {!oauthProvider && !protectedAdmin && (
          <p className="text-xs text-muted-foreground">
            {t("adminUsers.emailAttachHelp")}
          </p>
        )}

        {isSelf && profile.role === "admin" && canEditEmail && (
          <Alert variant="warning">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>{t("adminUsers.selfEmailWarningTitle")}</AlertTitle>
            <AlertDescription>{t("adminUsers.selfEmailWarningBody")}</AlertDescription>
          </Alert>
        )}
      </CardContent>

      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("adminUsers.confirmEmailTitle")}</DialogTitle>
            <DialogDescription>
              {t("adminUsers.confirmEmailBody", {
                email: normalizedEmail,
                name: profile.display_name || t("common.unnamedMember"),
              })}
            </DialogDescription>
          </DialogHeader>
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>{t("adminUsers.emailConfirmedWarningTitle")}</AlertTitle>
            <AlertDescription>{t("adminUsers.emailConfirmedWarningBody")}</AlertDescription>
          </Alert>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmailDialogOpen(false)} disabled={savingEmail}>
              {t("common.cancel")}
            </Button>
            <Button onClick={() => void saveEmail()} disabled={savingEmail}>
              {savingEmail ? <Spinner /> : <Mail className="h-4 w-4" />}
              {savingEmail ? t("adminUsers.savingEmail") : t("adminUsers.confirmEmailAction")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
