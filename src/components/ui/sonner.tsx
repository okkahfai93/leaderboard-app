import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      theme="dark"
      position="top-center"
      richColors
      closeButton
      duration={3000}
      toastOptions={{
        classNames: {
          toast: "border-white/10 bg-card text-foreground",
          description: "text-muted-foreground",
        },
      }}
    />
  );
}
