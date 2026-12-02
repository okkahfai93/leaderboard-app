import { Link, useParams } from "react-router-dom";
import { CalendarDays, UserPlus } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";
import { GuestJoinForm } from "@/features/auth/GuestJoinForm";
import { MagicLinkForm } from "@/features/auth/MagicLinkForm";
import { Logo } from "@/components/Logo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FullPageSpinner } from "@/components/States";
import { useSettings } from "@/lib/api";

export function JoinPage() {
  const { slug } = useParams();
  const { session } = useAuth();
  const { data: settings, error, isLoading } = useSettings();
  const adventure = settings?.adventure_mode_default ?? false;

  if (isLoading) return <FullPageSpinner label="Loading the community" />;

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
              Ask the organizer to share the current QR.
            </p>
            <Button asChild variant="gold">
              <Link to={`/join/${settings.slug}`}>Open the current join page</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (session) {
    return (
      <div className="mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4">
        <Card className="w-full text-center">
          <CardContent className="space-y-4 pt-6">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-emerald-300/20 bg-emerald-400/10 text-emerald-300">
              <UserPlus className="h-7 w-7" />
            </span>
            <div>
              <h1 className="font-display text-xl font-semibold">You are already in</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {adventure
                  ? `Your character is waiting in ${settings.name}.`
                  : `Your profile is ready in ${settings.name}.`}
              </p>
            </div>
            <Button asChild variant="gold" className="w-full">
              <Link to="/leaderboard">Open the leaderboard</Link>
            </Button>
            <Button asChild variant="ghost" className="w-full">
              <Link to="/me">{adventure ? "Go to my character" : "Go to my profile"}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-5xl items-center gap-8 px-4 py-10 lg:grid-cols-[1fr_0.9fr]">
      <div className="space-y-6">
        <Logo />
        <div className="space-y-4">
          <p className="eyebrow">You have been invited</p>
          <h1 className="text-balance font-display text-4xl font-semibold leading-tight tracking-wide">
            Join <span className="gradient-text">{settings.name}</span>
          </h1>
          <p className="max-w-md text-muted-foreground">
            {adventure
              ? "A 12-week community season starts you at Level 1. Join events, earn points, and watch a character take shape. Adventure Mode is a display choice, never a scoring advantage."
              : "Join the community, join events, earn points, and climb the leaderboard. Adventure Mode is optional and never changes scoring."}
          </p>
        </div>
        <div className="grid max-w-md gap-3 sm:grid-cols-2">
          <div className="surface-muted flex gap-3 p-3.5">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <p className="text-sm font-semibold">Join the season</p>
              <p className="text-xs text-muted-foreground">About one event a week for 12 weeks. No waitlists or plus-ones.</p>
            </div>
          </div>
          <div className="surface-muted flex gap-3 p-3.5">
            <UserPlus className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <p className="text-sm font-semibold">Name, Google, or email</p>
              <p className="text-xs text-muted-foreground">
                Join with just a name, or use Google or an email magic link for other devices.
              </p>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {adventure
            ? "Your points and level reset when this season retires. Your account keeps the story card."
            : "Points and rank are tracked for the current season."}
        </p>
      </div>

      <Card className="mx-auto w-full max-w-md">
        <CardContent className="space-y-5 pt-6">
          <div className="space-y-1.5">
            <p className="eyebrow">Join {settings.name}</p>
            <h2 className="font-display text-2xl font-semibold">
              {adventure ? "Make your character" : "Make your profile"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Guest join takes a name only. Google or email keeps the profile portable.
            </p>
          </div>
          <Tabs defaultValue="guest">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="guest">Name only</TabsTrigger>
              <TabsTrigger value="google">Google</TabsTrigger>
              <TabsTrigger value="email">Email</TabsTrigger>
            </TabsList>
            <TabsContent value="guest" className="space-y-4">
              <GuestJoinForm submitLabel="Join with my name" />
            </TabsContent>
            <TabsContent value="google" className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Use your Google account so the same {adventure ? "character" : "profile"} follows you
                to another device.
              </p>
              <GoogleSignInButton label="Join with Google" />
            </TabsContent>
            <TabsContent value="email" className="space-y-4">
              <MagicLinkForm submitLabel="Join and send link" />
            </TabsContent>
          </Tabs>
          <p className="text-center text-xs text-muted-foreground">
            Already a member?{" "}
            <Link to="/login" className="text-amber-300 underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
