import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BellOff, BellRing, Check, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useOneSignal } from "@/features/notifications/OneSignalProvider";
import { getPushPermission } from "@/lib/onesignal";

export function PushOptInCard() {
  const { t } = useTranslation();
  const { configured, ready, supported, permission, optedIn, enablePush } = useOneSignal();
  const [busy, setBusy] = useState(false);

  if (!configured || !ready) return null;

  if (permission === "denied" || getPushPermission() === "denied") {
    return (
      <Card>
        <CardContent className="flex items-center gap-3 py-4 sm:py-4">
          <BellOff className="h-5 w-5 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-medium">{t("push.blockedTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("push.blockedBody")}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (optedIn) {
    return (
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4 sm:py-4">
          <div className="flex items-center gap-3">
            <BellRing className="h-5 w-5 shrink-0 text-muted-foreground" />
            <div>
              <p className="font-medium">{t("push.title")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("push.enabled")}</p>
            </div>
          </div>
          <Button type="button" size="sm" variant="secondary" disabled>
            <Check className="h-4 w-4" />
            {t("push.on")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  async function handleEnable() {
    if (busy) return;
    setBusy(true);
    try {
      const enabled = await enablePush();
      if (enabled) {
        toast.success(t("push.enabledToast"));
      } else if (getPushPermission() === "denied") {
        toast.error(t("push.blockedTitle"));
      } else {
        toast.error(t("push.error"));
      }
    } catch {
      toast.error(t("push.error"));
    } finally {
      setBusy(false);
    }
  }

  if (!supported) {
    return (
      <Card>
        <CardContent className="flex items-center gap-3 py-4 sm:py-4">
          <Smartphone className="h-5 w-5 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-medium">{t("push.unsupportedTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("push.unsupportedBody")}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4 sm:py-4">
        <div className="flex items-center gap-3">
          <BellRing className="h-5 w-5 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-medium">{t("push.title")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("push.description")}</p>
          </div>
        </div>
        <Button type="button" size="sm" onClick={() => void handleEnable()} disabled={busy}>
          {busy ? t("push.enabling") : t("push.enable")}
        </Button>
      </CardContent>
    </Card>
  );
}
