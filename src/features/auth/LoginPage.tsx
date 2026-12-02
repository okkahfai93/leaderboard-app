import { Navigate, useLocation, Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";
import { MagicLinkForm } from "@/features/auth/MagicLinkForm";
import { Logo } from "@/components/Logo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FullPageSpinner } from "@/components/States";
import { useSettings } from "@/lib/api";
import { config } from "@/lib/config";

export function LoginPage() {
  const { session, loading } = useAuth();
  const { data: settings } = useSettings();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/leaderboard";

  if (loading) return <FullPageSpinner label="Checking your session" />;
  if (session) return <Navigate to={from} replace />;

  return (
    <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-5xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="hidden space-y-8 lg:block">
        <Logo />
        <div className="space-y-4">
          <p className="eyebrow">One week · one community · one character</p>
          <h1 className="text-balance font-display text-4xl font-semibold leading-tight tracking-wide">
            Show up. Grow your character. <span className="gradient-text">Leave with a story.</span>
          </h1>
          <p className="max-w-md text-muted-foreground">
            {settings?.name ?? "Community Quest"} turns a short season of events into a light
            adventure. Points are the race. Stats are your character. Adventure Mode is optional.
          </p>
        </div>
        <div className="grid max-w-md gap-3">
          {[
            ["Seasonal and fair", "Points and levels reset with the new season. Nothing carries a competitive advantage."],
            ["Role titles matter", "Volunteer, judge, organizer, and MVP awards add a capped bonus and visible recognition."],
            ["Your choice of display", "Adventure Mode shows stats and a growing avatar. Standard Mode keeps the same race."],
          ].map(([title, body]) => (
            <div key={title} className="surface-muted flex gap-3 p-3.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-muted-foreground">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Card className="mx-auto w-full max-w-md">
        <CardContent className="space-y-6 pt-6">
          <div className="space-y-1.5">
            <p className="eyebrow">Member sign in</p>
            <h2 className="font-display text-2xl font-semibold">Enter the quest</h2>
            <p className="text-sm text-muted-foreground">
              Continue with Google, or use the email you joined with. Guest profiles joined by name
              stay on the device they were created on.
            </p>
          </div>
          <GoogleSignInButton />
          <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            <span className="h-px flex-1 bg-white/10" />
            or use email
            <span className="h-px flex-1 bg-white/10" />
          </div>
          <MagicLinkForm />
          <div className="flex items-center justify-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            No passwords. Google or email magic link; guests enter from the QR join page with a name.
          </div>
          <Button asChild variant="ghost" size="sm" className="w-full">
            <Link to={`/join/${settings?.slug ?? config.communitySlug}`}>
              <ArrowLeft className="h-3.5 w-3.5" /> Back to the join page
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
