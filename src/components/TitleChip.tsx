import { useTranslation } from "react-i18next";
import type { Title } from "@/types/db";
import { localizedTitleName } from "@/i18n/catalog";
import { TITLE_TYPE_META, TITLE_TYPES, titleTypeOf } from "@/lib/titles";
import { cn } from "@/lib/utils";

export function TitleChip({
  title,
  className,
}: {
  title: Pick<Title, "code" | "name" | "kind" | "bonus_points">;
  className?: string;
}) {
  const { t } = useTranslation();
  const meta = TITLE_TYPE_META[titleTypeOf(title.kind)];
  const Icon = meta.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        meta.tone,
        className,
      )}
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
      {TITLE_TYPES.map((type) => {
        const meta = TITLE_TYPE_META[type];
        const Icon = meta.icon;
        return (
          <span
            key={type}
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
