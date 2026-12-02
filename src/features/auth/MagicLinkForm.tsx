import { useRef, useState, type FormEvent } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { MailCheck, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Spinner } from "@/components/States";
import { setPostAuthRedirect } from "@/features/auth/postAuthRedirect";
import { authCallbackUrl, config } from "@/lib/config";
import { supabase } from "@/lib/supabase";

export function MagicLinkForm({
  showDisplayName = true,
  submitLabel = "Send magic link",
  compact = false,
  postAuthRedirect,
}: {
  showDisplayName?: boolean;
  submitLabel?: string;
  compact?: boolean;
  postAuthRedirect?: string;
}) {
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<TurnstileInstance>(null);
  const captchaRequired = config.turnstileSiteKey.length > 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    if (captchaRequired && !captchaToken) {
      setError("Complete the bot check before sending the link.");
      return;
    }

    setSubmitting(true);
    try {
      if (postAuthRedirect) setPostAuthRedirect(postAuthRedirect);
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: {
          emailRedirectTo: authCallbackUrl(),
          captchaToken: captchaToken ?? undefined,
          data: displayName.trim() ? { display_name: displayName.trim() } : undefined,
        },
      });
      if (authError) throw authError;
      setSentTo(trimmed);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send the magic link.");
    } finally {
      setSubmitting(false);
      setCaptchaToken(null);
      captchaRef.current?.reset();
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-4">
        <div className="grid place-items-center rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.07] px-5 py-8 text-center">
          <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
            <MailCheck className="h-6 w-6" />
          </span>
          <h3 className="font-display text-lg font-semibold">Check your inbox</h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            We sent a sign-in link to <span className="font-medium text-foreground">{sentTo}</span>.
            Open it on this device. Check spam if it does not arrive within a minute.
          </p>
        </div>
        <Button variant="ghost" className="w-full" onClick={() => setSentTo(null)}>
          Use a different email
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {showDisplayName && (
        <div className="space-y-2">
          <Label htmlFor="display-name">Display name</Label>
          <Input
            id="display-name"
            name="name"
            placeholder="How should the leaderboard know you?"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={60}
            autoComplete="nickname"
          />
          {!compact && <p className="text-xs text-muted-foreground">Optional. Defaults to your email name.</p>}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
      </div>

      {captchaRequired && (
        <div className="flex justify-center">
          <Turnstile
            ref={captchaRef}
            siteKey={config.turnstileSiteKey}
            options={{ theme: "dark" }}
            onSuccess={setCaptchaToken}
            onExpire={() => setCaptchaToken(null)}
            onError={() => setCaptchaToken(null)}
          />
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Sign-in link not sent</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" variant="gold" className="w-full" disabled={submitting}>
        {submitting ? <Spinner /> : <Send className="h-4 w-4" />}
        {submitting ? "Sending link" : submitLabel}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        No password needed. The link expires shortly and only works for this email.
      </p>
    </form>
  );
}
