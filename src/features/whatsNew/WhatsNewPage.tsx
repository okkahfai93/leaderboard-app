import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  LATEST_RELEASE_ID,
  RELEASE_NOTES,
  type ReleaseNoteCategory,
  type ReleaseNotesGroup,
} from "@/content/releaseNotes";
import { currentLanguage } from "@/i18n";
import { formatDate } from "@/lib/format";
import {
  acknowledgeReleaseNotification,
  invalidateNotifications,
} from "@/lib/api";
import { config } from "@/lib/config";
import { usePageView } from "@/lib/analytics";
import { useWhatsNewStore } from "@/stores/whatsNew";
import { cn } from "@/lib/utils";

const CATEGORY_ORDER: ReleaseNoteCategory[] = ["added", "changed", "fixed", "removed"];

const CATEGORY_LABEL_KEYS = {
  added: "whatsNew.new",
  changed: "whatsNew.improved",
  fixed: "whatsNew.fixed",
  removed: "whatsNew.removed",
} as const;

export function WhatsNewPage() {
  const { t } = useTranslation();
  const markSeen = useWhatsNewStore((state) => state.markSeen);
  const language = currentLanguage();
  usePageView("whats_new_viewed", { version: config.appVersion });

  useEffect(() => {
    if (LATEST_RELEASE_ID) markSeen(LATEST_RELEASE_ID);
    void acknowledgeReleaseNotification(config.appVersion)
      .then((count) => {
        if (count > 0) invalidateNotifications();
      })
      .catch(() => undefined);
  }, [markSeen]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("whatsNew.eyebrow")}
        title={t("whatsNew.title")}
        description={t("whatsNew.description")}
      />

      {RELEASE_NOTES.length === 0 ? (
        <EmptyState title={t("whatsNew.empty")} />
      ) : (
        <div className="space-y-4">
          {RELEASE_NOTES.map((group, index) => (
            <ReleaseGroup key={group.id} group={group} isLatest={index === 0} language={language} />
          ))}
        </div>
      )}
    </div>
  );
}

function ReleaseGroup({
  group,
  isLatest,
  language,
}: {
  group: ReleaseNotesGroup;
  isLatest: boolean;
  language: ReturnType<typeof currentLanguage>;
}) {
  const { t } = useTranslation();
  const headingId = `whats-new-${group.id}`;
  const categories = CATEGORY_ORDER.map((category) => ({
    category,
    entries: group.entries.filter((entry) => entry.category === category),
  })).filter(({ entries }) => entries.length > 0);

  return (
    <section aria-labelledby={headingId}>
      <Card
        className={cn(
          isLatest && "border-amber-400/40 bg-amber-400/[0.03] dark:border-amber-300/20",
        )}
      >
        <CardHeader className="gap-1 border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={headingId} className="font-display text-lg font-semibold tracking-wide">
              {group.version
                ? t("whatsNew.version", { version: group.version })
                : t("whatsNew.latest")}
            </h2>
            {isLatest && <Badge>{t("whatsNew.new")}</Badge>}
          </div>
          {group.date && <p className="text-xs text-muted-foreground">{formatDate(group.date)}</p>}
        </CardHeader>
        <CardContent className="space-y-4 p-5 pt-4 sm:p-6 sm:pt-4">
          {categories.map(({ category, entries }) => (
            <section key={category} aria-labelledby={`${headingId}-${category}`}>
              <h3
                id={`${headingId}-${category}`}
                className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                {t(CATEGORY_LABEL_KEYS[category])}
              </h3>
              <ul className="mt-2 space-y-1.5 pl-5 text-sm marker:text-amber-600 dark:marker:text-amber-300">
                {entries.map((entry, entryIndex) => (
                  <li key={`${group.id}-${category}-${entryIndex}`}>
                    {language === "zh-CN" ? (entry.zhCN ?? entry.en) : entry.en}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}
