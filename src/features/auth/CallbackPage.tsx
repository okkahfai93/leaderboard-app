import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FullPageSpinner } from "@/components/States";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function CallbackPage() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [timedOut, setTimedOut] = useState(false);
  const errorDescription = params.get("error_description") ?? params.get("error");

  useEffect(() => {
    if (session) {
      const timer = window.setTimeout(() => navigate("/leaderboard", { replace: true }), 350);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [session, navigate]);

  useEffect(() => {
    if (session || errorDescription) return undefined;
    const timer = window.setTimeout(() => setTimedOut(true), 8000);
    return () => window.clearTimeout(timer);
  }, [session, errorDescription]);

  if (loading) return <FullPageSpinner label="Completing sign in" />;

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
      </div>
    );
  }

  if (errorDescription || timedOut) {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-4">
        <Card className="w-full">
          <CardContent className="space-y-4 pt-6">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Sign-in problem</AlertTitle>
              <AlertDescription>
                {errorDescription ??
                  "The link may have expired, already been used, or the provider cancelled the sign-in. Try Google or request a fresh email link."}
              </AlertDescription>
            </Alert>
            <Button asChild variant="gold" className="w-full">
              <Link to="/login">Back to sign in</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <FullPageSpinner label="Completing sign in" />;
}
