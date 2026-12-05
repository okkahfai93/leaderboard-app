import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import i18n from "@/i18n";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled UI error", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="grid min-h-screen place-items-center px-4">
          <div className="surface max-w-md space-y-3 p-6 text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-red-700 dark:text-red-300" />
            <h1 className="font-display text-xl font-semibold">{i18n.t("errorBoundary.title")}</h1>
            <p className="text-sm text-muted-foreground">{this.state.error.message}</p>
            <Button onClick={() => window.location.reload()} variant="outline">
              {i18n.t("errorBoundary.reload")}
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
