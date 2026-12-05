import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Lock, QrCode, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { eventHasStarted, eventShareUrl, eventStartLabel, type EventShareMode } from "@/lib/event-share";

function ShareLink({
  mode,
  title,
  text,
  url,
  copied,
  onCopy,
  children,
}: {
  mode: EventShareMode;
  title: string;
  text: string;
  url: string;
  copied: EventShareMode | null;
  onCopy: (mode: EventShareMode, url: string) => void;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const shareTitle = t(
    mode === "rsvp" ? "events.shareRsvpSubject" : "events.shareJoinSubject",
    { title },
  );
  return (
    <div className="space-y-3">
      {children}
      <div className="mx-auto w-fit qr-breathe rounded-2xl bg-white p-4">
        <QRCodeSVG value={url} size={220} bgColor="#ffffff" fgColor="#0b1020" level="M" />
      </div>
      <p className="break-all rounded-lg bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
        {url}
      </p>
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="outline" onClick={() => onCopy(mode, url)}>
          <Copy className="h-4 w-4" /> {copied === mode ? t("common.copied") : t("common.copyLink")}
        </Button>
        <ShareLinkButton url={url} title={shareTitle} text={text} />
        <Button variant="secondary" onClick={() => window.open(url, "_blank", "noopener")}>
          <QrCode className="h-4 w-4" /> {t("events.openPage")}
        </Button>
      </div>
    </div>
  );
}

export function EventShare({
  eventId,
  title,
  startsAt,
  label,
}: {
  eventId: string;
  title: string;
  startsAt: string;
  label?: string;
}) {
  const { t } = useTranslation();
  const rsvpUrl = useMemo(() => eventShareUrl(eventId, "rsvp"), [eventId]);
  const joinUrl = useMemo(() => eventShareUrl(eventId, "join"), [eventId]);
  const [copied, setCopied] = useState<EventShareMode | null>(null);
  const joinUnlocked = eventHasStarted(startsAt);
  const start = eventStartLabel(startsAt);

  async function copy(mode: EventShareMode, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(mode);
      toast.success(mode === "rsvp" ? t("events.rsvpLinkCopied") : t("events.joinLinkCopied"));
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error(t("events.copyFailed"));
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Share2 className="h-4 w-4" /> {label ?? t("events.shareEvent")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("events.shareTitle", { title })}</DialogTitle>
          <DialogDescription>{t("events.shareDescription")}</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue={joinUnlocked ? "join" : "rsvp"}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="rsvp">{t("events.rsvpBadge")}</TabsTrigger>
            <TabsTrigger value="join">{t("events.joinBadge")}</TabsTrigger>
          </TabsList>
          <TabsContent value="rsvp" className="pt-3">
            <ShareLink
              mode="rsvp"
              title={title}
              text={t("events.shareRsvpText", { title, date: start })}
              url={rsvpUrl}
              copied={copied}
              onCopy={(mode, url) => void copy(mode, url)}
            >
              <p className="text-sm text-muted-foreground">
                {t("events.rsvpLinkDescription")}
              </p>
            </ShareLink>
          </TabsContent>
          <TabsContent value="join" className="pt-3">
            {joinUnlocked ? (
              <ShareLink
                mode="join"
                title={title}
                text={t("events.shareJoinText", { title })}
                url={joinUrl}
                copied={copied}
                onCopy={(mode, url) => void copy(mode, url)}
              >
                <p className="text-sm text-muted-foreground">
                  {t("events.joinLinkDescription")}
                </p>
              </ShareLink>
            ) : (
              <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-5 text-center">
                <Lock className="mx-auto h-7 w-7 text-muted-foreground" />
                <p className="font-display text-base font-semibold">{t("events.joinUnlocks")}</p>
                <p className="text-sm text-muted-foreground">
                  {t("events.joinUnlocksBody", { date: start })}
                </p>
                <Button variant="outline" onClick={() => void copy("rsvp", rsvpUrl)}>
                  <Copy className="h-4 w-4" /> {t("events.copyRsvpInstead")}
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
