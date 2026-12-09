import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, ShieldCheck, Trash2 } from "lucide-react";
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
import { deleteMember, invalidateAll } from "@/lib/api";
import type { AdminUserIdentity, Profile } from "@/types/db";

export function MemberDeleteCard({
  profile,
  identity,
  onDeleted,
}: {
  profile: Profile;
  identity: AdminUserIdentity;
  onDeleted?: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const displayName = profile.display_name || t("common.unnamedMember");
  const email = identity.email ?? t("adminUsers.guestNoEmail");
  const canDelete = confirmText.trim() === "DELETE";

  if (profile.role === "admin") {
    return (
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-rose-600 dark:text-rose-300" />
            {t("adminUsers.deleteAdminProtectedTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {t("adminUsers.deleteAdminProtectedBody")}
          </p>
        </CardContent>
      </Card>
    );
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) setConfirmText("");
  }

  async function handleDelete() {
    if (!canDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteMember(profile.id);
    } catch (cause) {
      toast.error(t("adminUsers.deleteFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
      setDeleting(false);
      return;
    }

    void invalidateAll();
    toast.success(t("adminUsers.deleteSuccess", { name: displayName }));
    handleOpenChange(false);
    setDeleting(false);
    if (onDeleted) {
      onDeleted();
    } else {
      navigate("/organizer/admin/users", { replace: true });
    }
  }

  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base text-destructive">
          <Trash2 className="h-4 w-4" />
          {t("adminUsers.deleteTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1">
          <p className="text-sm text-foreground">{t("adminUsers.deleteDescription")}</p>
          <p className="text-xs text-muted-foreground">{t("adminUsers.deleteKeptNote")}</p>
        </div>
        <Button variant="destructive" onClick={() => setOpen(true)} disabled={deleting}>
          <Trash2 className="h-4 w-4" />
          {t("adminUsers.deleteButton")}
        </Button>
      </CardContent>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("adminUsers.deleteDialogTitle", { name: displayName })}</DialogTitle>
            <DialogDescription>
              {t("adminUsers.deleteDialogBody", { name: displayName, email })}
            </DialogDescription>
          </DialogHeader>

          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>{t("adminUsers.deleteTitle")}</AlertTitle>
            <AlertDescription>
              <p>{t("adminUsers.deleteDescription")}</p>
              <p className="mt-2">{t("adminUsers.deleteKeptNote")}</p>
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Label htmlFor="member-delete-confirm">{t("adminUsers.deleteConfirmLabel")}</Label>
            <Input
              id="member-delete-confirm"
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
              placeholder={t("adminUsers.deleteConfirmPlaceholder")}
              autoComplete="off"
              disabled={deleting}
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={deleting}
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={!canDelete || deleting}
            >
              {deleting ? <Spinner /> : <Trash2 className="h-4 w-4" />}
              {deleting
                ? t("adminUsers.deleting")
                : t("adminUsers.deleteConfirmAction")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
