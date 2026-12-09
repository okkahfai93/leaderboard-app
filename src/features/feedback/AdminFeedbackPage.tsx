import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Archive,
  CheckCircle2,
  MessageSquare,
  QrCode,
  RefreshCw,
  RotateCcw,
  Share2,
  UserRound,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, LoadingBlock, Spinner } from "@/components/States";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { FeedbackImages } from "@/features/feedback/FeedbackImages";
import {
  invalidateAdminFeedback,
  reopenAppFeedback,
  resolveAppFeedback,
  useAdminAppFeedback,
} from "@/lib/api";
import { publicFeedbackUrl } from "@/lib/feedback-share";
import { formatDateTime } from "@/lib/format";
import type { AdminAppFeedbackRow, FeedbackView } from "@/types/db";

const PAGE_SIZE = 25;

function PublicFeedbackShare() {
  const { t } = useTranslation();
  const url = useMemo(() => publicFeedbackUrl(), []);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Share2 className="h-4 w-4" /> {t("feedback.sharePublic")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("feedback.sharePublicTitle")}</DialogTitle>
          <DialogDescription>{t("feedback.sharePublicDescription")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="mx-auto w-fit qr-breathe rounded-2xl bg-white p-4">
            <QRCodeSVG value={url} size={200} bgColor="#ffffff" fgColor="#0b1020" level="M" />
          </div>
          <p className="break-all rounded-lg bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
            {url}
          </p>
          <div className="flex flex-wrap justify-between gap-2">
            <ShareLinkButton
              url={url}
              title={t("feedback.sharePublicTitle")}
              text={t("feedback.sharePublicText")}
              analyticsTarget="feedback"
            />
            <Button variant="secondary" onClick={() => window.open(url, "_blank", "noopener")}>
              <QrCode className="h-4 w-4" /> {t("events.openPage")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ContactLine({ entry }: { entry: AdminAppFeedbackRow }) {
  const { t } = useTranslation();
  const account = entry.submitter_email;
  const contact = entry.contact_email;
  if (!account && !contact) {
    return <p className="text-xs text-muted-foreground">{t("feedback.guestNoEmail")}</p>;
  }
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {account && (
        <span>
          {t("feedback.accountEmail")}:{" "}
          <a className="underline-offset-4 hover:underline" href={`mailto:${account}`}>
            {account}
          </a>
        </span>
      )}
      {contact && (
        <span>
          {t("feedback.contactEmailShort")}:{" "}
          <a className="underline-offset-4 hover:underline" href={`mailto:${contact}`}>
            {contact}
          </a>
        </span>
      )}
    </div>
  );
}

export function AdminFeedbackPage() {
  const { t } = useTranslation();
  const [view, setView] = useState<FeedbackView>("open");
  const [page, setPage] = useState(0);
  const { data, error, isLoading, mutate } = useAdminAppFeedback(view, {
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });
  const [resolveTarget, setResolveTarget] = useState<AdminAppFeedbackRow | null>(null);
  const [resolveNote, setResolveNote] = useState("");
  const [resolving, setResolving] = useState(false);
  const [reopenTarget, setReopenTarget] = useState<AdminAppFeedbackRow | null>(null);
  const [reopening, setReopening] = useState(false);

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const from = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const to = Math.min((page + 1) * PAGE_SIZE, total);
  const lastPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);

  useEffect(() => {
    if (!isLoading && data && page > lastPage) {
      setPage(lastPage);
    }
  }, [data, isLoading, page, lastPage]);

  async function confirmResolve() {
    if (!resolveTarget) return;
    setResolving(true);
    try {
      await resolveAppFeedback(resolveTarget.id, resolveNote);
      toast.success(t("feedback.resolvedToast"));
      setResolveTarget(null);
      setResolveNote("");
      invalidateAdminFeedback();
      await mutate();
    } catch (cause) {
      toast.error(t("feedback.resolveFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setResolving(false);
    }
  }

  async function confirmReopen() {
    if (!reopenTarget) return;
    setReopening(true);
    try {
      await reopenAppFeedback(reopenTarget.id);
      toast.success(t("feedback.restoredToast"));
      setReopenTarget(null);
      invalidateAdminFeedback();
      await mutate();
    } catch (cause) {
      toast.error(t("feedback.restoreFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setReopening(false);
    }
  }

  const emptyTitle = view === "open" ? t("feedback.emptyTitle") : t("feedback.archiveEmptyTitle");
  const emptyBody = view === "open" ? t("feedback.emptyBody") : t("feedback.archiveEmptyBody");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("feedback.adminEyebrow")}
        title={t("feedback.adminTitle")}
        description={t("feedback.adminDescription")}
        actions={
          <div className="flex flex-wrap gap-2">
            <PublicFeedbackShare />
            <Button variant="outline" onClick={() => void mutate()} disabled={isLoading}>
              <RefreshCw className="h-4 w-4" /> {t("feedback.refresh")}
            </Button>
          </div>
        }
      />

      <Tabs
        value={view}
        onValueChange={(next) => {
          setView(next as FeedbackView);
          setPage(0);
        }}
      >
        <TabsList>
          <TabsTrigger value="open">
            <MessageSquare className="mr-1.5 h-3.5 w-3.5" /> {t("feedback.openTab")}
          </TabsTrigger>
          <TabsTrigger value="archive">
            <Archive className="mr-1.5 h-3.5 w-3.5" /> {t("feedback.archiveTab")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value={view} className="mt-4">
          {isLoading && !data && <LoadingBlock rows={4} />}
          {error && !data && <ErrorState message={error.message} onRetry={() => void mutate()} />}

          {data && total === 0 && (
            <EmptyState
              title={emptyTitle}
              description={emptyBody}
              icon={view === "open" ? <MessageSquare className="h-6 w-6" /> : <Archive className="h-6 w-6" />}
            />
          )}

          {data && total > 0 && (
            <div className="space-y-3">
              {rows.map((entry) => (
                <Card key={entry.id}>
                  <CardContent className="space-y-3 p-4 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/organizer/admin/users/${entry.profile_id}`}
                          className="inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
                        >
                          <UserRound className="h-3.5 w-3.5" />
                          {entry.submitter_name}
                        </Link>
                        {entry.resolved_at ? (
                          <Badge variant="muted">
                            <Archive className="mr-1 h-3 w-3" /> {t("feedback.resolvedBadge")}
                          </Badge>
                        ) : (
                          <Badge variant="success">
                            <CheckCircle2 className="mr-1 h-3 w-3" /> {t("feedback.openBadge")}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{formatDateTime(entry.created_at)}</p>
                    </div>

                    <ContactLine entry={entry} />
                    <p className="whitespace-pre-wrap break-words text-sm">{entry.message}</p>
                    {entry.page_path && (
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {entry.page_path}
                      </p>
                    )}
                    <FeedbackImages paths={entry.image_paths} compact />

                    {entry.resolved_at ? (
                      <div className="space-y-2 rounded-xl border border-border/70 bg-muted/30 p-3">
                        <p className="text-xs text-muted-foreground">
                          {t("feedback.resolvedByAt", {
                            name: entry.resolver_name ?? t("feedback.unknownResolver"),
                            date: formatDateTime(entry.resolved_at),
                          })}
                        </p>
                        {entry.resolution_note && (
                          <p className="whitespace-pre-wrap text-sm">{entry.resolution_note}</p>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setReopenTarget(entry)}
                        >
                          <RotateCcw className="h-4 w-4" /> {t("feedback.restore")}
                        </Button>
                      </div>
                    ) : (
                      <div className="flex justify-end">
                        <Button variant="outline" size="sm" onClick={() => setResolveTarget(entry)}>
                          <CheckCircle2 className="h-4 w-4" /> {t("feedback.resolve")}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {data && total > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {t("feedback.showing", { from, to, total })}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                >
                  {t("feedback.previous")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={(page + 1) * PAGE_SIZE >= total}
                  onClick={() => setPage((current) => current + 1)}
                >
                  {t("feedback.next")}
                </Button>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog
        open={Boolean(resolveTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setResolveTarget(null);
            setResolveNote("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("feedback.resolveTitle")}</DialogTitle>
            <DialogDescription>{t("feedback.resolveDescription")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="feedback-resolution-note">{t("feedback.resolutionNote")}</Label>
            <Textarea
              id="feedback-resolution-note"
              value={resolveNote}
              onChange={(event) => setResolveNote(event.target.value)}
              placeholder={t("feedback.resolutionNotePlaceholder")}
              rows={4}
              maxLength={1000}
              disabled={resolving}
            />
            <p className="text-right font-mono text-xs text-muted-foreground">
              {resolveNote.length} / 1000
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setResolveTarget(null);
                setResolveNote("");
              }}
              disabled={resolving}
            >
              {t("common.cancel")}
            </Button>
            <Button onClick={() => void confirmResolve()} disabled={resolving}>
              {resolving ? <Spinner /> : <CheckCircle2 className="h-4 w-4" />}
              {resolving ? t("feedback.resolving") : t("feedback.resolveAction")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(reopenTarget)}
        onOpenChange={(open) => {
          if (!open) setReopenTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("feedback.restoreTitle")}</DialogTitle>
            <DialogDescription>{t("feedback.restoreDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReopenTarget(null)} disabled={reopening}>
              {t("common.cancel")}
            </Button>
            <Button onClick={() => void confirmReopen()} disabled={reopening}>
              {reopening ? <Spinner /> : <RotateCcw className="h-4 w-4" />}
              {reopening ? t("feedback.restoring") : t("feedback.restoreAction")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
