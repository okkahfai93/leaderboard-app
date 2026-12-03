import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { currentLanguage, setAppLanguage, type AppLanguage } from "@/i18n";
import { cn } from "@/lib/utils";

const LANGUAGE_OPTIONS: Array<{ value: AppLanguage; labelKey: "language.english" | "language.chinese" }> = [
  { value: "en", labelKey: "language.english" },
  { value: "zh-CN", labelKey: "language.chinese" },
];

export function LanguageSwitcher({ className }: { className?: string }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const currentLabel = t(language === "zh-CN" ? "language.chinese" : "language.english");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={t("language.label")}
          className={cn("gap-1.5 text-muted-foreground hover:text-foreground", className)}
        >
          <Languages className="h-4 w-4" />
          <span className="hidden sm:inline">{currentLabel}</span>
          <span className="sm:hidden">{language === "zh-CN" ? "中" : "EN"}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel className="normal-case tracking-normal text-muted-foreground">
          {t("language.label")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LANGUAGE_OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onSelect={() => setAppLanguage(option.value)}
            className={cn(language === option.value && "bg-white/[0.06] font-medium text-foreground")}
          >
            {t(option.labelKey)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
