import { useMemo, useState } from "react";
import { Copy, QrCode, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function eventUrl(eventId: string): string {
  if (typeof window === "undefined") return `/e/${eventId}`;
  return `${window.location.origin}/e/${eventId}`;
}

export function EventShare({
  eventId,
  title,
  label = "Share event",
}: {
  eventId: string;
  title: string;
  label?: string;
}) {
  const url = useMemo(() => eventUrl(eventId), [eventId]);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Event link copied");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy the link");
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Share2 className="h-4 w-4" /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Share this event</DialogTitle>
          <DialogDescription>
            Anyone with the link can see {title} and join with a name, Google, or email. Joining
            awards the base 10 points.
          </DialogDescription>
        </DialogHeader>
        <div className="mx-auto rounded-2xl bg-white p-4">
          <QRCodeSVG value={url} size={240} bgColor="#ffffff" fgColor="#0b1020" level="M" />
        </div>
        <p className="break-all rounded-lg bg-white/[0.04] px-3 py-2 font-mono text-xs text-muted-foreground">
          {url}
        </p>
        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="outline" onClick={() => void copy()}>
            <Copy className="h-4 w-4" /> {copied ? "Copied" : "Copy link"}
          </Button>
          <Button variant="secondary" onClick={() => window.open(url, "_blank", "noopener")}>
            <QrCode className="h-4 w-4" /> Open page
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
