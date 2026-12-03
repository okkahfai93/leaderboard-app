import { useTranslation } from "react-i18next";
import { MessageSquare, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/States";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAdminAppFeedback } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

export function AdminFeedbackPage() {
  const { t } = useTranslation();
  const { data, error, isLoading, mutate } = useAdminAppFeedback();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("feedback.adminEyebrow")}
        title={t("feedback.adminTitle")}
        description={t("feedback.adminDescription")}
        actions={
          <Button variant="outline" onClick={() => void mutate()} disabled={isLoading}>
            <RefreshCw className="h-4 w-4" /> {t("feedback.refresh")}
          </Button>
        }
      />

      {isLoading && !data && <LoadingBlock rows={4} />}
      {error && !data && <ErrorState message={error.message} onRetry={() => void mutate()} />}

      {data && data.length === 0 && (
        <EmptyState
          title={t("feedback.emptyTitle")}
          description={t("feedback.emptyBody")}
          icon={<MessageSquare className="h-6 w-6" />}
        />
      )}

      {data && data.length > 0 && (
        <div className="space-y-3">
          {data.map((entry) => (
            <Card key={entry.id}>
              <CardContent className="space-y-2 p-4 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">{entry.submitter_name}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(entry.created_at)}</p>
                </div>
                <p className="text-xs text-muted-foreground">
                  {entry.submitter_email ?? t("feedback.guestNoEmail")}
                </p>
                <p className="whitespace-pre-wrap break-words text-sm">{entry.message}</p>
                {entry.page_path && (
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {entry.page_path}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
