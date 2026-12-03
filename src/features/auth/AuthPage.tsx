import { Link } from "react-router-dom";
import { AuthPanel } from "@/features/auth/AuthPanel";
import { Logo } from "@/components/Logo";
import { AppVersion } from "@/components/AppVersion";
import { Card, CardContent } from "@/components/ui/card";
import { config } from "@/lib/config";

export function AuthPage({
  mode,
  communityName,
  communitySlug,
  from,
}: {
  mode: "login" | "join";
  communityName?: string;
  communitySlug?: string;
  from?: string;
}) {
  const name = communityName || config.communityName;
  const slug = communitySlug || config.communitySlug;
  const isLogin = mode === "login";

  return (
    <div className="grid min-h-[calc(100vh-5rem)] place-items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center">
          <Logo to={isLogin ? "/login" : `/join/${slug}`} />
        </div>
        <Card>
          <CardContent className="space-y-5 p-6">
            <div className="space-y-1 text-center">
              <h1 className="font-display text-2xl font-semibold">
                {isLogin ? "Sign in" : `Join ${name}`}
              </h1>
              <p className="text-sm text-muted-foreground">
                {isLogin ? "Continue with Google or email." : "Use a name, Google, or email."}
              </p>
            </div>

            {isLogin ? (
              <AuthPanel
                order="google-first"
                showGuest={false}
                emailCollapsed={false}
                postAuthRedirect={from}
              />
            ) : (
              <AuthPanel
                order="guest-first"
                guestSubmitLabel="Join with my name"
                showDisplayName
                emailCollapsed
                postAuthRedirect={from}
              />
            )}

            <p className="text-center text-xs text-muted-foreground">
              {isLogin ? (
                <>
                  New here?{" "}
                  <Link to={`/join/${slug}`} className="text-amber-300 underline-offset-4 hover:underline">
                    Join with a name
                  </Link>
                </>
              ) : (
                <>
                  Already a member?{" "}
                  <Link to="/login" className="text-amber-300 underline-offset-4 hover:underline">
                    Sign in
                  </Link>
                </>
              )}
            </p>
          </CardContent>
        </Card>
        <AppVersion className="block text-center" />
      </div>
    </div>
  );
}
