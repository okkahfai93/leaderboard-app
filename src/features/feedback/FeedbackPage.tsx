import { useState } from "react";
import { MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitAppFeedback } from "@/lib/api";

const MAX_MESSAGE_LENGTH = 2000;

export function FeedbackPage() {
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const trimmed = message.trim();
  const overLimit = message.length > MAX_MESSAGE_LENGTH;
  const canSubmit = trimmed.length > 0 && !overLimit && !saving;

  async function submit() {
    if (!canSubmit) return;
    setSaving(true);
    try {
      const pagePath = window.location.pathname.slice(0, 300);
      await submitAppFeedback({ message: trimmed, pagePath });
      toast.success("Feedback sent", {
        description: "Thanks. Admins can now read your message.",
      });
      setMessage("");
    } catch (cause) {
      toast.error("Could not send feedback", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Feedback"
        title="Send feedback"
        description="Tell us what is working or what needs fixing. Submissions are read only by admins."
      />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4 text-amber-300" /> Your message
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Label htmlFor="feedback-message">What would you like the organizers to know?</Label>
          <Textarea
            id="feedback-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Ideas, bugs, or anything that would make the app better."
            rows={6}
            disabled={saving}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Admins can see your display name, account email, and the page you sent this from.
            </p>
            <p
              className={
                overLimit
                  ? "shrink-0 font-mono text-xs text-red-300"
                  : "shrink-0 font-mono text-xs text-muted-foreground"
              }
            >
              {message.length} / {MAX_MESSAGE_LENGTH}
            </p>
          </div>
          <Button onClick={() => void submit()} disabled={!canSubmit} variant="gold">
            <Send className="h-4 w-4" /> {saving ? "Sending" : "Send feedback"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
