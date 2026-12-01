import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Copy, QrCode, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function joinUrl(slug: string): string {
  if (typeof window === "undefined") return `/join/${slug}`;
  return `${window.location.origin}/join/${slug}`;
}

export function JoinQrCard({ slug, name }: { slug: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const url = useMemo(() => joinUrl(slug), [slug]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Join link copied");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy the link");
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="flex flex-col items-center gap-4 p-5 text-center sm:flex-row sm:text-left">
        <div className="rounded-2xl bg-white p-3">
          <QRCodeSVG value={url} size={116} bgColor="#ffffff" fgColor="#0b1020" level="M" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="eyebrow">Public join QR</p>
          <p className="font-display text-base font-semibold tracking-wide">{name}</p>
          <p className="break-all rounded-lg bg-white/[0.04] px-2 py-1.5 font-mono text-[11px] text-muted-foreground">
            {url}
          </p>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button size="sm" variant="outline" onClick={copy}>
              <Copy className="h-3.5 w-3.5" />
              {copied ? "Copied" : "Copy link"}
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm" variant="secondary">
                  <QrCode className="h-3.5 w-3.5" />
                  Enlarge
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-sm text-center">
                <DialogHeader>
                  <DialogTitle>Scan to join</DialogTitle>
                  <DialogDescription>
                    Point a phone camera at this code. The page defaults to name-only guest join,
                    with an optional email magic link for members.
                  </DialogDescription>
                </DialogHeader>
                <div className="mx-auto rounded-2xl bg-white p-4">
                  <QRCodeSVG value={url} size={240} bgColor="#ffffff" fgColor="#0b1020" level="M" />
                </div>
                <Button variant="outline" onClick={copy}>
                  <Share2 className="h-4 w-4" /> Copy join link
                </Button>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function JoinQrButton({ slug, name }: { slug: string; name: string }) {
  const url = useMemo(() => joinUrl(slug), [slug]);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <QrCode className="h-4 w-4" /> Share join QR
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Public join QR · {name}</DialogTitle>
          <DialogDescription>
            Print this or share the link. People can join as a guest with just a name, or request an
            email magic link. It never embeds a secret or guest token.
          </DialogDescription>
        </DialogHeader>
        <div className="mx-auto rounded-2xl bg-white p-4">
          <QRCodeSVG value={url} size={240} bgColor="#ffffff" fgColor="#0b1020" level="M" />
        </div>
        <p className="break-all rounded-lg bg-white/[0.04] px-3 py-2 font-mono text-xs text-muted-foreground">
          {url}
        </p>
        <div className="flex justify-between gap-2">
          <Button
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(url);
              toast.success("Join link copied");
            }}
          >
            <Copy className="h-4 w-4" /> Copy link
          </Button>
          <Button asChild variant="secondary">
            <Link to={`/join/${slug}`}>Open join page</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
