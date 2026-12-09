import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function joinUrl(slug: string): string {
  if (typeof window === "undefined") return `/join/${slug}`;
  return `${window.location.origin}/join/${slug}`;
}

export function JoinQrCard({ slug, name }: { slug: string; name: string }) {
  const { t } = useTranslation();
  const url = useMemo(() => joinUrl(slug), [slug]);

  return (
    <Card className="overflow-hidden">
      <CardContent className="flex flex-col items-center gap-4 p-5 sm:p-5 text-center sm:flex-row sm:text-left">
        <div className="qr-breathe rounded-2xl bg-white p-3">
          <QRCodeSVG value={url} size={116} bgColor="#ffffff" fgColor="#0b1020" level="M" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="eyebrow">{t("joinQr.publicJoin")}</p>
          <p className="font-display text-base font-semibold tracking-wide">{name}</p>
          <p className="break-all rounded-lg bg-muted/40 px-2 py-1.5 font-mono text-[11px] text-muted-foreground">
            {url}
          </p>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <ShareLinkButton
              url={url}
              title={t("joinQr.shareTitle")}
              text={t("joinQr.shareText")}
              size="sm"
              analyticsTarget="community_join"
            />
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm" variant="secondary">
                  <QrCode className="h-3.5 w-3.5" />
                  {t("joinQr.enlarge")}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-sm text-center">
                <DialogHeader>
                  <DialogTitle>{t("joinQr.scanToJoin")}</DialogTitle>
                  <DialogDescription>{t("joinQr.scanDescription")}</DialogDescription>
                </DialogHeader>
                <div className="mx-auto w-fit qr-breathe rounded-2xl bg-white p-4">
                  <QRCodeSVG value={url} size={240} bgColor="#ffffff" fgColor="#0b1020" level="M" />
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                  <ShareLinkButton
                    url={url}
                    title={t("joinQr.shareTitle")}
                    text={t("joinQr.shareText")}
                    variant="secondary"
                    analyticsTarget="community_join"
                  />
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function JoinQrButton({ slug, name }: { slug: string; name: string }) {
  const { t } = useTranslation();
  const url = useMemo(() => joinUrl(slug), [slug]);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <QrCode className="h-4 w-4" /> {t("joinQr.shareJoinQr")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("joinQr.publicJoinName", { name })}</DialogTitle>
          <DialogDescription>{t("joinQr.shareDescription")}</DialogDescription>
        </DialogHeader>
        <div className="mx-auto w-fit qr-breathe rounded-2xl bg-white p-4">
          <QRCodeSVG value={url} size={240} bgColor="#ffffff" fgColor="#0b1020" level="M" />
        </div>
        <p className="break-all rounded-lg bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
          {url}
        </p>
        <div className="flex flex-wrap justify-between gap-2">
          <ShareLinkButton
            url={url}
            title={t("joinQr.shareTitle")}
            text={t("joinQr.shareText")}
            analyticsTarget="community_join"
          />
          <Button asChild variant="secondary">
            <Link to={`/join/${slug}`}>{t("joinQr.openJoinPage")}</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
