import { useState } from "react";
import { Turnstile } from "@marsidev/react-turnstile";
import { Mail, UserRound } from "lucide-react";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";
import { GuestJoinForm } from "@/features/auth/GuestJoinForm";
import { MagicLinkForm } from "@/features/auth/MagicLinkForm";
import { Button } from "@/components/ui/button";
import { useCaptcha } from "@/features/auth/useCaptcha";
import { config } from "@/lib/config";
import { cn } from "@/lib/utils";

type AuthOrder = "guest-first" | "google-first";

export function AuthPanel({
  order = "guest-first",
  showGuest = true,
  guestCollapsed = false,
  guestSubmitLabel = "Join with my name",
  guestTriggerLabel = "Join with a name",
  googleLabel = "Continue with Google",
  emailSubmitLabel = "Send magic link",
  showDisplayName = false,
  postAuthRedirect,
  onGuestAuthenticated,
  emailCollapsed = false,
  className,
}: {
  order?: AuthOrder;
  showGuest?: boolean;
  guestCollapsed?: boolean;
  guestSubmitLabel?: string;
  guestTriggerLabel?: string;
  googleLabel?: string;
  emailSubmitLabel?: string;
  showDisplayName?: boolean;
  postAuthRedirect?: string;
  onGuestAuthenticated?: () => void | Promise<void>;
  emailCollapsed?: boolean;
  className?: string;
}) {
  const [guestOpen, setGuestOpen] = useState(!guestCollapsed);
  const [emailOpen, setEmailOpen] = useState(!emailCollapsed);
  const captcha = useCaptcha();
  const googleVariant = order === "google-first" ? "gold" : "outline";
  const showCaptcha = captcha.required && (guestOpen || emailOpen);

  const google = (
    <GoogleSignInButton
      label={googleLabel}
      variant={googleVariant}
      postAuthRedirect={postAuthRedirect}
    />
  );

  const guest = showGuest ? (
    guestOpen ? (
      <GuestJoinForm
        submitLabel={guestSubmitLabel}
        onAuthenticated={onGuestAuthenticated}
        captcha={captcha.controls}
      />
    ) : (
      <Button
        type="button"
        variant="outline"
        className="w-full"
        aria-expanded={guestOpen}
        onClick={() => setGuestOpen(true)}
      >
        <UserRound className="h-4 w-4" />
        {guestTriggerLabel}
      </Button>
    )
  ) : null;

  const email = emailOpen ? (
    <MagicLinkForm
      submitLabel={emailSubmitLabel}
      showDisplayName={showDisplayName}
      postAuthRedirect={postAuthRedirect}
      captcha={captcha.controls}
      compact
    />
  ) : (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="w-full"
      aria-expanded={emailOpen}
      onClick={() => setEmailOpen(true)}
    >
      <Mail className="h-3.5 w-3.5" />
      Use email instead
    </Button>
  );

  return (
    <div className={cn("space-y-4", className)}>
      {order === "guest-first" ? (
        <>
          {guest}
          <Divider />
          {google}
        </>
      ) : (
        <>
          {google}
          <Divider />
          {guest}
        </>
      )}
      {email}
      {showCaptcha && (
        <div className="flex justify-center">
          <Turnstile
            ref={captcha.ref}
            siteKey={config.turnstileSiteKey}
            options={{ theme: "dark" }}
            onSuccess={captcha.setToken}
            onExpire={captcha.clear}
            onError={captcha.clear}
          />
        </div>
      )}
    </div>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
      <span className="h-px flex-1 bg-white/10" />
      or
      <span className="h-px flex-1 bg-white/10" />
    </div>
  );
}
