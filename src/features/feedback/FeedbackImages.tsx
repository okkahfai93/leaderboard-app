import { useTranslation } from "react-i18next";
import { ImageOff } from "lucide-react";
import { useFeedbackImageUrls } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";

export function FeedbackImages({
  paths,
  compact = false,
}: {
  paths: string[];
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const { data, error, isLoading } = useFeedbackImageUrls(paths);

  if (paths.length === 0) return null;
  if (error) {
    return (
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ImageOff className="h-3.5 w-3.5" /> {t("feedback.imagesUnavailable")}
      </p>
    );
  }

  return (
    <div className={compact ? "grid grid-cols-4 gap-1.5" : "grid grid-cols-3 gap-2 sm:grid-cols-4"}>
      {paths.map((path, index) => {
        const url = data?.[path];
        if (!url && isLoading) {
          return <Skeleton key={path} className="aspect-square rounded-lg" />;
        }
        if (!url) {
          return (
            <div
              key={path}
              className="grid aspect-square place-items-center rounded-lg border border-border/70 bg-muted/40"
              title={t("feedback.imagesUnavailable")}
            >
              <ImageOff className="h-4 w-4 text-muted-foreground" />
            </div>
          );
        }
        return (
          <a
            key={path}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="group block overflow-hidden rounded-lg border border-border/70 bg-muted/40"
          >
            <img
              src={url}
              alt={t("feedback.imageAlt", { index: index + 1 })}
              className="aspect-square w-full object-cover transition-transform group-hover:scale-[1.02]"
              loading="lazy"
            />
          </a>
        );
      })}
    </div>
  );
}
