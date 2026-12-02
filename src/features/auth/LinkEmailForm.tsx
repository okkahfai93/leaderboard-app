import { useState, type FormEvent } from "react";
import { MailCheck, ShieldCheck } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/States";
import { authCallbackUrl } from "@/lib/config";
import { supabase } from "@/lib/supabase";

export function LinkEmailForm({ embedded = false }: { embedded?: boolean }) {
  const { session } = useAuth();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!session?.user.is_anonymous) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser(
        { email: trimmed },
        { emailRedirectTo: authCallbackUrl() },
      );
      if (updateError) throw updateError;
      setSentTo(trimmed);
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Could not send the confirmation link.";
      const lower = message.toLowerCase();
      setError(
        lower.includes("already") || lower.includes("exists")
          ? "That email already belongs to another account. Sign in with it instead; this guest session stays on this device."
          : message,
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (sentTo) {
    const sentBody = (
      <>
        <div className="grid place-items-center text-center">
          <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
            <MailCheck className="h-6 w-6" />
          </span>
          <h3 className="font-display text-lg font-semibold">Confirm your email</h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            We sent a confirmation link to{" "}
            <span className="font-medium text-foreground">{sentTo}</span>. Open it in the same
            browser on this device to secure this character. Until you confirm, the guest session
            stays on this device.
          </p>
        </div>
        <Button variant="ghost" className="w-full" onClick={() => setSentTo(null)}>
          Use a different email
        </Button>
      </>
    );

    if (embedded) return <div className="space-y-4">{sentBody}</div>;

    return (
      <Card id="save-progress" className="border-emerald-400/20 bg-emerald-400/[0.04]">
        <CardContent className="space-y-4 pt-6">{sentBody}</CardContent>
      </Card>
    );
  }

  const formBody = (
    <>
      {!embedded && (
        <p className="text-sm text-muted-foreground">
          You joined as a guest on this device. Add an email to keep your character, points, and
          titles if you change device or clear your browser.
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="link-email">Email</Label>
          <Input
            id="link-email"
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

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Email not linked</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" variant="gold" className="w-full" disabled={submitting}>
          {submitting ? <Spinner /> : <MailCheck className="h-4 w-4" />}
          {submitting ? "Sending confirmation" : "Send confirmation link"}
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">
        We will send a confirmation link. Open it in the same browser to prove you own the email.
      </p>
    </>
  );

  if (embedded) return <div className="space-y-3">{formBody}</div>;

  return (
    <Card id="save-progress" className="border-amber-300/20 bg-amber-400/[0.04]">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="h-4 w-4 text-amber-300" /> Save your progress
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">{formBody}</CardContent>
    </Card>
  );
}
