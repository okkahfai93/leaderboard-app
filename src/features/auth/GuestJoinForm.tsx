import { useState, type FormEvent } from "react";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Spinner } from "@/components/States";
import type { CaptchaControls } from "@/features/auth/useCaptcha";
import { supabase } from "@/lib/supabase";

export function GuestJoinForm({
  submitLabel = "Join as guest",
  onAuthenticated,
  captcha,
}: {
  submitLabel?: string;
  onAuthenticated?: () => void | Promise<void>;
  captcha: CaptchaControls;
}) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { required: captchaRequired, token: captchaToken, reset: resetCaptcha } = captcha;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter the name the organizer should see.");
      return;
    }
    if (captchaRequired && !captchaToken) {
      setError("Complete the bot check before joining.");
      return;
    }

    setSubmitting(true);
    try {
      const { error: authError } = await supabase.auth.signInAnonymously({
        options: {
          captchaToken: captchaToken ?? undefined,
          data: { display_name: trimmed.slice(0, 60) },
        },
      });
      if (authError) throw authError;
      if (onAuthenticated) await onAuthenticated();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not create a guest profile.";
      setError(
        message.toLowerCase().includes("anonymous sign-ins are disabled")
          ? "Guest join is not enabled for this community yet. Use the email option or ask the organizer."
          : message,
      );
    } finally {
      setSubmitting(false);
      resetCaptcha();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="guest-name">Your name</Label>
        <Input
          id="guest-name"
          name="name"
          placeholder="Name the organizer will recognize"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          autoComplete="nickname"
          required
        />
        <p className="text-xs text-muted-foreground">
          No email needed. This guest session is saved on this device.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Guest join failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" variant="gold" className="w-full" disabled={submitting}>
        {submitting ? <Spinner /> : <UserRound className="h-4 w-4" />}
        {submitting ? "Creating guest profile" : submitLabel}
      </Button>
    </form>
  );
}
