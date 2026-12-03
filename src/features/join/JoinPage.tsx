import { Link, Navigate, useParams } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";
import { AuthPage } from "@/features/auth/AuthPage";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppVersion } from "@/components/AppVersion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FullPageSpinner } from "@/components/States";
import { useSettings } from "@/lib/api";

export function JoinPage() {
  const { slug } = useParams();
  const { session, loading } = useAuth();
  const { data: settings, error, isLoading } = useSettings();

  if (loading || isLoading) {
    return <FullPageSpinner label="Loading the community" />;
  }

  if (error || !settings) {
    return (
      <div className="mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4">
        <Card className="w-full">
          <CardContent className="space-y-4 pt-6">
            <Alert variant="destructive">
              <AlertTitle>Join link unavailable</AlertTitle>
              <AlertDescription>
                The community settings could not be loaded. Ask the organizer for a fresh join link.
              </AlertDescription>
            </Alert>
            <Button asChild variant="outline" className="w-full">
              <Link to="/login">Go to sign in</Link>
            </Button>
          </CardContent>
        </Card>
        <AppVersion className="mt-2 block text-center" />
      </div>
    );
  }

  if (slug && settings.slug !== slug) {
    return (
      <div className="mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4">
        <Card className="w-full text-center">
          <CardContent className="space-y-3 pt-6">
            <h1 className="font-display text-xl font-semibold">This join link is not active</h1>
            <p className="text-sm text-muted-foreground">
              The current community slug is <code className="text-foreground">{settings.slug}</code>.
              Ask the organizer for the current QR.
            </p>
            <Button asChild variant="gold">
              <Link to={`/join/${settings.slug}`}>Open the current join page</Link>
            </Button>
          </CardContent>
        </Card>
        <AppVersion className="mt-2 block text-center" />
      </div>
    );
  }

  if (session) return <Navigate to="/" replace />;

  return (
    <AuthPage
      mode="join"
      communityName={settings.name}
      communitySlug={settings.slug}
    />
  );
}
