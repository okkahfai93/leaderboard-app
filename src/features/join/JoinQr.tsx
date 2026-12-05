import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Copy, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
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
  const [copied, setCopied] = useState(false);
  const url = useMemo(() => joinUrl(slug), [slug]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(t("joinQr.joinLinkCopied"));
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(t("joinQr.copyFailed"));
    }
  }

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
            <Button size="sm" variant="outline" onClick={copy}>
              <Copy className="h-3.5 w-3.5" />
              {copied ? t("common.copied") : t("common.copyLink")}
            </Button>
            <ShareLinkButton
              url={url}
              title={t("joinQr.shareTitle", { name })}
              text={t("joinQr.shareText", { name })}
              size="sm"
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
                  <Button variant="outline" onClick={copy}>
                    <Copy className="h-4 w-4" /> {t("joinQr.copyJoinLink")}
                  </Button>
                  <ShareLinkButton
                    url={url}
                    title={t("joinQr.shareTitle", { name })}
                    text={t("joinQr.shareText", { name })}
                    variant="secondary"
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
          <Button
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(url);
              toast.success(t("joinQr.joinLinkCopied"));
            }}
          >
            <Copy className="h-4 w-4" /> {t("common.copyLink")}
          </Button>
          <ShareLinkButton
            url={url}
            title={t("joinQr.shareTitle", { name })}
            text={t("joinQr.shareText", { name })}
          />
          <Button asChild variant="secondary">
            <Link to={`/join/${slug}`}>{t("joinQr.openJoinPage")}</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
