import { useTranslation } from "react-i18next";
import type { Title } from "@/types/db";
import { localizedTitleName, titleKindLabel } from "@/i18n/catalog";
import { TITLE_KIND_META, TITLE_KINDS } from "@/lib/titles";
import { cn } from "@/lib/utils";

export function TitleChip({
  title,
  showKind = false,
  className,
}: {
  title: Pick<Title, "code" | "name" | "kind" | "bonus_points" | "is_cosmetic">;
  showKind?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const meta = TITLE_KIND_META[title.kind];
  const Icon = meta.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        meta.tone,
        className,
      )}
      title={showKind ? titleKindLabel(title.kind) : undefined}
    >
      <Icon className="h-3.5 w-3.5" />
      {localizedTitleName(title)}
      {title.bonus_points > 0 ? (
        <span className="font-mono text-[11px] opacity-80">+{title.bonus_points}</span>
      ) : (
        <span className="text-[10px] uppercase tracking-wide opacity-60">{t("titleChip.cosmetic")}</span>
      )}
    </span>
  );
}

export function TitleLegend({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={cn("flex flex-wrap gap-2 text-xs", className)}>
      {TITLE_KINDS.map((kind) => {
        const meta = TITLE_KIND_META[kind];
        const Icon = meta.icon;
        return (
          <span
            key={kind}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1",
              meta.tone,
            )}
          >
            <Icon className="h-3.5 w-3.5" /> {t(meta.legendKey)}
          </span>
        );
      })}
    </div>
  );
}
