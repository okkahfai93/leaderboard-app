import { useEffect, useState } from "react";
import { Info, Save, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { ErrorState, FullPageSpinner } from "@/components/States";
import { StatChip } from "@/components/StatChip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateEventType, useEventTypes } from "@/lib/api";
import { STAT_KEYS, STAT_META, computeStatDelta } from "@/lib/scoring";
import type { EventType, StatCode } from "@/types/db";

export function MappingsPage() {
  const { data: types, error, isLoading, mutate } = useEventTypes();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Stat profiles"
        title="Event-type mappings"
        description="A primary stat is required. The secondary is optional and defaults to a 30% share. Role titles use their own profile, not the event profile."
      />

      <Card className="border-amber-300/15 bg-amber-400/[0.03]">
        <CardContent className="flex items-start gap-3 p-4 text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div className="space-y-1 text-muted-foreground">
            <p>
              <span className="font-mono text-foreground">stat_delta = points × 0.25 × (share / 100)</span>
            </p>
            <p>
              With the default 30% secondary share, 10 points gives{" "}
              <span className="text-foreground">+1.75 primary</span> and{" "}
              <span className="text-foreground">+0.75 secondary</span>.
            </p>
            <p>Event type is a fallback, not a straitjacket. Pick the type that best fits the activity.</p>
          </div>
        </CardContent>
      </Card>

      {error && <ErrorState message={error.message} onRetry={() => void mutate()} />}
      {isLoading && !types && <FullPageSpinner label="Loading mappings" />}

      <div className="grid gap-3">
        {types?.map((type) => (
          <MappingRow key={type.id} type={type} onSaved={() => void mutate()} />
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Role title profiles</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-3">
          <RoleProfile label="Volunteer" primary="cha" secondary="int" bonus={15} />
          <RoleProfile label="Judge" primary="int" secondary="cha" bonus={25} />
          <RoleProfile label="Organizer" primary="int" secondary="cha" bonus={25} />
        </CardContent>
      </Card>
    </div>
  );
}

function MappingRow({ type, onSaved }: { type: EventType; onSaved: () => void }) {
  const [primary, setPrimary] = useState<StatCode>(type.primary_stat);
  const [secondary, setSecondary] = useState<StatCode | "none">(type.secondary_stat ?? "none");
  const [share, setShare] = useState(String(type.secondary_share));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPrimary(type.primary_stat);
    setSecondary(type.secondary_stat ?? "none");
    setShare(String(type.secondary_share));
  }, [type]);

  const shareNumber = Number(share);
  const dirty =
    primary !== type.primary_stat ||
    (secondary === "none" ? null : secondary) !== type.secondary_stat ||
    (secondary !== "none" && shareNumber !== type.secondary_share);

  const preview = computeStatDelta(10, {
    primary,
    secondary: secondary === "none" ? null : secondary,
    secondary_share: secondary === "none" ? 0 : shareNumber,
  });

  async function save() {
    setSaving(true);
    try {
      if (secondary !== "none" && secondary === primary) {
        throw new Error("The secondary stat must be different from the primary.");
      }
      if (secondary !== "none" && (Number.isNaN(shareNumber) || shareNumber < 0 || shareNumber > 100)) {
        throw new Error("Secondary share must be between 0 and 100.");
      }
      await updateEventType(type.id, {
        primaryStat: primary,
        secondaryStat: secondary === "none" ? null : secondary,
        secondaryShare: secondary === "none" ? type.secondary_share : shareNumber,
      });
      onSaved();
      toast.success(`${type.name} mapping saved`);
    } catch (cause) {
      toast.error("Could not save mapping", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardContent className="grid gap-4 p-4 sm:grid-cols-[1.1fr_1fr_1fr_0.8fr_auto] sm:items-end">
        <div>
          <p className="flex items-center gap-2 font-display text-base font-semibold">
            <SlidersHorizontal className="h-4 w-4 text-amber-300" />
            {type.name}
          </p>
          <p className="text-[11px] text-muted-foreground">{type.code}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <StatChip stat={primary} showName />
            {secondary !== "none" && <StatChip stat={secondary} showName />}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Primary</Label>
          <Select value={primary} onValueChange={(value) => setPrimary(value as StatCode)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STAT_KEYS.map((stat) => (
                <SelectItem key={stat} value={stat}>
                  {STAT_META[stat].name} ({STAT_META[stat].short})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Secondary</Label>
          <Select value={secondary} onValueChange={(value) => setSecondary(value as StatCode | "none")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {STAT_KEYS.filter((stat) => stat !== primary).map((stat) => (
                <SelectItem key={stat} value={stat}>
                  {STAT_META[stat].name} ({STAT_META[stat].short})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Secondary share</Label>
          <div className="relative">
            <Input
              type="number"
              min={0}
              max={100}
              value={share}
              disabled={secondary === "none"}
              onChange={(event) => setShare(event.target.value)}
              className="pr-7"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
          </div>
        </div>

        <Button onClick={() => void save()} disabled={!dirty || saving} variant={dirty ? "gold" : "outline"}>
          <Save className="h-4 w-4" /> {saving ? "Saving" : "Save"}
        </Button>

        <div className="sm:col-span-5">
          <p className="text-xs text-muted-foreground">
            Preview at 10 points:{" "}
            {Object.entries(preview).length === 0 ? (
              <span>no stat growth</span>
            ) : (
              Object.entries(preview).map(([stat, value]) => (
                <span key={stat} className="mr-2 font-mono text-foreground">
                  {stat.toUpperCase()} +{Number(value).toFixed(2)}
                </span>
              ))
            )}
            {secondary === "none" && <Badge variant="muted" className="ml-2">Primary gets 100%</Badge>}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function RoleProfile({
  label,
  primary,
  secondary,
  bonus,
}: {
  label: string;
  primary: StatCode;
  secondary: StatCode;
  bonus: number;
}) {
  return (
    <div className="surface-muted flex items-center justify-between gap-2 p-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-[11px] text-muted-foreground">
          {STAT_META[primary].short} / {STAT_META[secondary].short} · +{bonus} points
        </p>
      </div>
      <div className="flex gap-1">
        <StatChip stat={primary} />
        <StatChip stat={secondary} />
      </div>
    </div>
  );
}
