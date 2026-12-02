import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, Check, ExternalLink, Save, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { JoinQrCard } from "@/features/join/JoinQr";
import { ErrorState, FullPageSpinner } from "@/components/States";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCurrentSeason, useSeasons, useSettings, createSeason, updateCommunitySettings, updateSeason } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

function toLocalInput(value: string): string {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

function fromLocalInput(value: string): string {
  return new Date(value).toISOString();
}

export function SeasonPage() {
  const { data: settings, error: settingsError, isLoading: settingsLoading, mutate: refreshSettings } = useSettings();
  const { data: currentSeason, mutate: refreshCurrent } = useCurrentSeason();
  const { data: seasons, error: seasonsError, isLoading: seasonsLoading, mutate: refreshSeasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [adventureDefault, setAdventureDefault] = useState(false);
  const [label, setLabel] = useState("S1");
  const [seasonName, setSeasonName] = useState("Season One");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (settings) {
      setName(settings.name);
      setSlug(settings.slug);
      setAdventureDefault(settings.adventure_mode_default);
    }
  }, [settings]);

  useEffect(() => {
    if (season) {
      setLabel(season.label);
      setSeasonName(season.name);
      setStartsAt(toLocalInput(season.starts_at));
      setEndsAt(toLocalInput(season.ends_at));
    } else {
      const now = new Date();
      const end = new Date(now.getTime() + 12 * 7 * 24 * 60 * 60 * 1000);
      setStartsAt(toLocalInput(now.toISOString()));
      setEndsAt(toLocalInput(end.toISOString()));
    }
  }, [season]);

  if (settingsLoading || seasonsLoading) return <FullPageSpinner label="Loading season settings" />;
  if (settingsError || seasonsError) {
    return <ErrorState message={(settingsError ?? seasonsError)?.message} onRetry={() => void Promise.all([refreshSettings(), refreshSeasons()])} />;
  }

  const completed = season?.status === "completed";
  const slugValid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

  async function save() {
    if (!settings) return;
    setSaving(true);
    try {
      if (!slugValid) throw new Error("Slug may use lowercase letters, numbers, and single hyphens.");
      if (season && !completed) {
        if (new Date(endsAt) <= new Date(startsAt)) throw new Error("The end date must be after the start date.");
        await Promise.all([
          updateCommunitySettings({ name: name.trim(), slug: slug.trim(), adventureModeDefault: adventureDefault }),
          updateSeason(season.id, {
            label: label.trim(),
            name: seasonName.trim(),
            startsAt: fromLocalInput(startsAt),
            endsAt: fromLocalInput(endsAt),
          }),
        ]);
      } else {
        await updateCommunitySettings({ name: name.trim(), slug: slug.trim(), adventureModeDefault: adventureDefault });
      }
      await Promise.all([refreshSettings(), refreshSeasons(), refreshCurrent()]);
      toast.success("Season settings saved");
    } catch (cause) {
      toast.error("Could not save settings", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  }

  async function create() {
    setCreating(true);
    try {
      if (!slugValid) throw new Error("Slug may use lowercase letters, numbers, and single hyphens.");
      if (new Date(endsAt) <= new Date(startsAt)) throw new Error("The end date must be after the start date.");
      await updateCommunitySettings({ name: name.trim(), slug: slug.trim(), adventureModeDefault: adventureDefault });
      await createSeason({
        label: label.trim() || "S1",
        name: seasonName.trim() || "Season One",
        startsAt: fromLocalInput(startsAt),
        endsAt: fromLocalInput(endsAt),
      });
      await Promise.all([refreshSettings(), refreshSeasons(), refreshCurrent()]);
      toast.success("Season created");
    } catch (cause) {
      toast.error("Could not create the season", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setCreating(false);
    }
  }

  const joinPreview = `${window.location.origin}/join/${slug || "community-quest"}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Season and community"
        title="Season setup"
        description="One implicit community, one active season. These values drive the join URL and the default display mode."
        actions={
          settings && <JoinQrCard slug={settings.slug} name={settings.name} />
        }
      />

      {completed && (
        <Alert variant="warning">
          <CalendarClock className="h-4 w-4" />
          <AlertTitle>This season is retired</AlertTitle>
          <AlertDescription>
            Standings and cards are frozen. New-season creation is intentionally out of scope for
            this release.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Settings2 className="h-4 w-4 text-amber-300" /> Community identity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Community name" htmlFor="community-name">
                <Input id="community-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} />
              </Field>
              <Field label="Join slug" htmlFor="community-slug" hint="Used in /join/<slug>.">
                <Input id="community-slug" value={slug} onChange={(event) => setSlug(event.target.value.toLowerCase())} />
                {!slugValid && <p className="text-xs text-red-300">Lowercase letters, numbers, and single hyphens only.</p>}
              </Field>
            </div>
            <div className="rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-xs">
              <span className="text-muted-foreground">Join URL: </span>
              <span className="break-all font-mono text-foreground">{joinPreview}</span>
            </div>
            <label className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
              <input
                type="checkbox"
                checked={adventureDefault}
                onChange={(event) => setAdventureDefault(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-amber-400"
              />
              <span>
                <span className="block text-sm font-medium">Adventure Mode default for new members</span>
                <span className="block text-xs text-muted-foreground">
                  Off by default, so new members start in Standard Mode. Every member can opt in,
                  and progression computes either way.
                </span>
              </span>
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="h-4 w-4 text-amber-300" /> Season window
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-[90px_1fr] gap-3">
              <Field label="Label" htmlFor="season-label">
                <Input id="season-label" value={label} onChange={(event) => setLabel(event.target.value)} maxLength={12} disabled={completed} />
              </Field>
              <Field label="Season name" htmlFor="season-name">
                <Input id="season-name" value={seasonName} onChange={(event) => setSeasonName(event.target.value)} maxLength={80} disabled={completed} />
              </Field>
            </div>
            <Field label="Starts" htmlFor="season-start">
              <Input id="season-start" type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} disabled={completed} />
            </Field>
            <Field label="Ends" htmlFor="season-end">
              <Input id="season-end" type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} disabled={completed} />
            </Field>
            {season && (
              <p className="text-xs text-muted-foreground">
                Current window: {formatDateTime(season.starts_at)} – {formatDateTime(season.ends_at)}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="gold" onClick={() => void save()} disabled={saving || completed}>
          {saving ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saving ? "Saving" : "Save settings"}
        </Button>
        {!season && (
          <Button variant="outline" onClick={() => void create()} disabled={creating}>
            {creating ? "Creating" : "Create 12-week season"}
          </Button>
        )}
        {season && (
          <Button asChild variant="outline">
            <Link to="/organizer/events">
              Events <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
