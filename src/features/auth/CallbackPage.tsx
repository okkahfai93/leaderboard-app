import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  clearPostAuthRedirect,
  hasPostAuthRedirect,
  readPostAuthRedirect,
} from "@/features/auth/postAuthRedirect";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppVersion } from "@/components/AppVersion";
import { FullPageSpinner } from "@/components/States";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { homePath } from "@/lib/modeHome";

export function CallbackPage() {
  const { session, profile, loading, error } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [timedOut, setTimedOut] = useState(false);
  const [postAuthRedirect] = useState(readPostAuthRedirect);
  const [hadPostAuthRedirect] = useState(hasPostAuthRedirect);
  const errorDescription = params.get("error_description") ?? params.get("error");
  const sessionProviders = session?.user.app_metadata.providers ?? [];
  const linkIncomplete = Boolean(
    hadPostAuthRedirect &&
      session?.user.is_anonymous &&
      !sessionProviders.includes("google"),
  );
  const hasError = Boolean(errorDescription || timedOut || linkIncomplete);

  useEffect(() => {
    if (!session || hasError) return undefined;
    if (!profile && !error) return undefined;
    const destination = postAuthRedirect ?? homePath(profile?.adventure_mode ?? false);
    clearPostAuthRedirect();
    const timer = window.setTimeout(() => navigate(destination, { replace: true }), 350);
    return () => window.clearTimeout(timer);
  }, [session, hasError, postAuthRedirect, navigate, profile, error]);

  useEffect(() => {
    if (session || errorDescription) return undefined;
    const timer = window.setTimeout(() => setTimedOut(true), 8000);
    return () => window.clearTimeout(timer);
  }, [session, errorDescription]);

  useEffect(() => {
    if (hasError) clearPostAuthRedirect();
  }, [hasError]);

  if (loading) return <FullPageSpinner label="Completing sign in" />;

  if (hasError) {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-4">
        <Card className="w-full">
          <CardContent className="space-y-4 pt-6">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Sign-in problem</AlertTitle>
              <AlertDescription>
                {errorDescription ??
                  (linkIncomplete
                    ? "Google was not linked. Your guest session and character are unchanged. Try again and choose a Google account that is not already linked to another member."
                    : "The link may have expired, already been used, or the provider cancelled the sign-in. Try Google or request a fresh email link.")}
              </AlertDescription>
            </Alert>
            {hadPostAuthRedirect ? (
              <Button asChild variant="gold" className="w-full">
                <Link to="/me">{profile?.adventure_mode ? "Back to my character" : "Back to my profile"}</Link>
              </Button>
            ) : (
              <Button asChild variant="gold" className="w-full">
                <Link to="/login">Back to sign in</Link>
              </Button>
            )}
          </CardContent>
        </Card>
        <AppVersion className="mt-2 block text-center" />
      </div>
    );
  }

  if (session) {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-4">
        <Card className="w-full text-center">
          <CardContent className="space-y-3 pt-6">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-300" />
            <h1 className="font-display text-xl font-semibold">You are in</h1>
            <p className="text-sm text-muted-foreground">Opening your season...</p>
          </CardContent>
        </Card>
        <AppVersion className="mt-2 block text-center" />
      </div>
    );
  }

  return <FullPageSpinner label="Completing sign in" />;
}
