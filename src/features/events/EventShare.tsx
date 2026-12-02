import { useMemo, useState, type ReactNode } from "react";
import { Copy, Lock, QrCode, Share2 } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { eventHasStarted, eventShareUrl, eventStartLabel, type EventShareMode } from "@/lib/event-share";

function ShareLink({
  mode,
  url,
  copied,
  onCopy,
  children,
}: {
  mode: EventShareMode;
  url: string;
  copied: EventShareMode | null;
  onCopy: (mode: EventShareMode, url: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className="space-y-3">
      {children}
      <div className="mx-auto rounded-2xl bg-white p-4">
        <QRCodeSVG value={url} size={220} bgColor="#ffffff" fgColor="#0b1020" level="M" />
      </div>
      <p className="break-all rounded-lg bg-white/[0.04] px-3 py-2 font-mono text-xs text-muted-foreground">
        {url}
      </p>
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="outline" onClick={() => onCopy(mode, url)}>
          <Copy className="h-4 w-4" /> {copied === mode ? "Copied" : "Copy link"}
        </Button>
        <Button variant="secondary" onClick={() => window.open(url, "_blank", "noopener")}>
          <QrCode className="h-4 w-4" /> Open page
        </Button>
      </div>
    </div>
  );
}

export function EventShare({
  eventId,
  title,
  startsAt,
  label = "Share event",
}: {
  eventId: string;
  title: string;
  startsAt: string;
  label?: string;
}) {
  const rsvpUrl = useMemo(() => eventShareUrl(eventId, "rsvp"), [eventId]);
  const joinUrl = useMemo(() => eventShareUrl(eventId, "join"), [eventId]);
  const [copied, setCopied] = useState<EventShareMode | null>(null);
  const joinUnlocked = eventHasStarted(startsAt);
  const start = eventStartLabel(startsAt);

  async function copy(mode: EventShareMode, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(mode);
      toast.success(mode === "rsvp" ? "RSVP link copied" : "Join link copied");
      window.setTimeout(() => setCopied(null), 1500);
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
          <DialogTitle>Share {title}</DialogTitle>
          <DialogDescription>
            RSVP and join are separate links. Share the RSVP QR before the event and the join QR
            once it starts.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue={joinUnlocked ? "join" : "rsvp"}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="rsvp">RSVP</TabsTrigger>
            <TabsTrigger value="join">Join</TabsTrigger>
          </TabsList>
          <TabsContent value="rsvp" className="pt-3">
            <ShareLink mode="rsvp" url={rsvpUrl} copied={copied} onCopy={(mode, url) => void copy(mode, url)}>
              <p className="text-sm text-muted-foreground">
                RSVP is a headcount only. Anyone with this link can say going or can&apos;t go; it
                never adds points.
              </p>
            </ShareLink>
          </TabsContent>
          <TabsContent value="join" className="pt-3">
            {joinUnlocked ? (
              <ShareLink mode="join" url={joinUrl} copied={copied} onCopy={(mode, url) => void copy(mode, url)}>
                <p className="text-sm text-muted-foreground">
                  Joining awards the base 10 points. Share this link after the event starts.
                </p>
              </ShareLink>
            ) : (
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-5 text-center">
                <Lock className="mx-auto h-7 w-7 text-muted-foreground" />
                <p className="font-display text-base font-semibold">Join sharing unlocks at start</p>
                <p className="text-sm text-muted-foreground">
                  The join link and QR become available on {start}. Use the RSVP link for
                  headcounts until then.
                </p>
                <Button variant="outline" onClick={() => void copy("rsvp", rsvpUrl)}>
                  <Copy className="h-4 w-4" /> Copy RSVP link instead
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
