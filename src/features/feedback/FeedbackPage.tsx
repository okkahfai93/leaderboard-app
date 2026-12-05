import { useTranslation } from "react-i18next";
import { MessageSquare } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FeedbackComposer } from "@/features/feedback/FeedbackComposer";

export function FeedbackPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("feedback.eyebrow")}
        title={t("feedback.title")}
        description={t("feedback.description")}
      />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4 text-amber-600 dark:text-amber-300" /> {t("feedback.yourMessage")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <FeedbackComposer mode="member" />
        </CardContent>
      </Card>
    </div>
  );
}
