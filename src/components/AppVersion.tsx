import { cn } from "@/lib/utils";
import { config } from "@/lib/config";

export function AppVersion({ className }: { className?: string }) {
  return (
    <span className={cn("text-[11px] text-muted-foreground", className)}>
      v{config.appVersion}
    </span>
  );
}
