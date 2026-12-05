import { Toaster as SonnerToaster } from "sonner";
import { useTheme } from "@/features/theme/theme-context";

export function Toaster() {
  const { theme } = useTheme();
  return (
    <SonnerToaster
      theme={theme}
      position="top-center"
      richColors
      closeButton
      duration={3000}
      toastOptions={{
        classNames: {
          toast: "border-border bg-card text-foreground",
          description: "text-muted-foreground",
        },
      }}
    />
  );
}
