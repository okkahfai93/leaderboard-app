import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import type { StatCode, Title, TitleKind } from "@/types/db";

function catalogValue(key: string, fallback: string): string {
  return i18n.exists(key) ? i18n.t(key as never) : fallback;
}

export function localizedTitleName(title: Pick<Title, "code" | "name">): string {
  return catalogValue(`catalog.titles.${title.code}`, title.name);
}

export function statName(stat: StatCode): string {
  return i18n.t(`catalog.stats.${stat}.name` as never);
}

export function statShort(stat: StatCode): string {
  return i18n.t(`catalog.stats.${stat}.short` as never);
}

export function stageName(stage: string | null | undefined): string {
  const value = stage || "novice";
  return catalogValue(`catalog.stages.${value}`, value.charAt(0).toUpperCase() + value.slice(1));
}

export function titleKindLabel(kind: TitleKind): string {
  const labelKind = kind === "event" ? "common" : kind;
  return i18n.t(`catalog.titleKinds.${labelKind}` as never);
}

export function useCatalogLabels() {
  useTranslation();
  return {
    titleName: localizedTitleName,
    statName,
    statShort,
    stageName,
    titleKindLabel,
  };
}
