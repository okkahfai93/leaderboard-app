import { Database, KeyRound, Terminal } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { AppVersion } from "@/components/AppVersion";

export function SetupPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-12">
      <Logo className="mb-8" />
      <Card>
        <CardHeader>
          <p className="eyebrow">Local setup needed</p>
          <CardTitle className="text-2xl">Connect Supabase to begin</CardTitle>
          <p className="text-sm text-muted-foreground">
            The app is wired for Supabase, but the browser environment is missing the public
            project URL and anon key. No service-role key belongs in the browser.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="surface-muted space-y-3 p-4">
            <div className="flex items-center gap-2 font-semibold">
              <Terminal className="h-4 w-4 text-amber-300" />
              Start the local stack
            </div>
            <pre className="overflow-x-auto rounded-lg bg-black/40 p-3 text-xs text-emerald-200">
              <code>{`supabase start
supabase db reset`}</code>
            </pre>
          </div>
          <div className="surface-muted space-y-3 p-4">
            <div className="flex items-center gap-2 font-semibold">
              <KeyRound className="h-4 w-4 text-amber-300" />
              Copy the public credentials
            </div>
            <pre className="overflow-x-auto rounded-lg bg-black/40 p-3 text-xs text-emerald-200">
              <code>{`cp .env.example .env
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
# from the output of "supabase status"`}</code>
            </pre>
          </div>
          <div className="surface-muted space-y-3 p-4">
            <div className="flex items-center gap-2 font-semibold">
              <Database className="h-4 w-4 text-amber-300" />
              Sign in and set the first admin
            </div>
            <p className="text-sm text-muted-foreground">
              Non-anonymous accounts are organizers. Admins are the emails in{" "}
              <code>community_settings.admin_emails</code>, which is SQL-managed. Run this in the
              Supabase SQL editor after signing in:
            </p>
            <pre className="overflow-x-auto rounded-lg bg-black/40 p-3 text-xs text-emerald-200">
              <code>{`update public.community_settings
set admin_emails = array['owner@example.com'];`}</code>
            </pre>
            <p className="text-sm text-muted-foreground">
              The trigger promotes matching profiles immediately and assigns future sign-ups. An
              empty list means no account is an admin.
            </p>
          </div>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Reload after setup
          </Button>
        </CardContent>
      </Card>
      <AppVersion className="mt-6 block text-center" />
    </div>
  );
}
