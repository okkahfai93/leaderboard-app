import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  Crown,
  Plus,
  RotateCcw,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthProvider";
import { EventStatusPill } from "@/features/events/EventCard";
import { Avatar } from "@/features/profile/Avatar";
import { PageHeader } from "@/components/PageHeader";
import { StatChip } from "@/components/StatChip";
import { TitleLegend } from "@/components/TitleChip";
import { EmptyState, ErrorState, FullPageSpinner, Spinner } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  assignEventTitle,
  awardAttendance,
  createEventTitle,
  invalidateSeason,
  revokeAward,
  useEventAwards,
  useEventDetail,
} from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { STAT_KEYS, TITLES_PER_EVENT_MAX, TITLE_POINTS_PER_EVENT_MAX, canAddTitle } from "@/lib/scoring";
import { useAdventureMode } from "@/lib/useAdventureMode";
import type { AttendeeRow, EventAwardRow } from "@/types/domain";
import type { StatCode, Title } from "@/types/db";

type RevokeTarget = {
  awardId: string;
  name: string;
  kind: "title" | "points";
} | null;

export function ParticipantsPage() {
  const { eventId } = useParams();
  const { session } = useAuth();
  const adventure = useAdventureMode();
  const { data: detail, error, isLoading, mutate: refreshDetail } = useEventDetail(eventId, true);
  const { data: awards, mutate: refreshAwards } = useEventAwards(eventId);
  const [revoking, setRevoking] = useState<RevokeTarget>(null);

  async function refreshAll() {
    await Promise.all([refreshDetail(), refreshAwards()]);
    if (detail) invalidateSeason(detail.event.season_id);
  }

  if (isLoading) return <FullPageSpinner label="Loading participants" />;
  if (error) return <ErrorState message={error.message} onRetry={() => void refreshDetail()} />;
  if (!detail) return <EmptyState title="Event not found" />;

  const { event, attendees, titles } = detail;
  const activeAwards = (awards ?? []).filter((row) => !row.award.revoked_at && row.award.source !== "auto");
  const revokedAwards = (awards ?? []).filter((row) => row.award.revoked_at && row.award.source !== "auto");
  const goingCount = attendees.filter((row) => row.participant.rsvp_status === "going").length;
  const joinedCount = attendees.filter((row) => row.participant.attendance_status === "attended").length;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link to="/organizer/events">
          <ArrowLeft className="h-4 w-4" /> Events
        </Link>
      </Button>

      <PageHeader
        eyebrow={`${event.primary_stat ? "Custom stats" : "General"} · ${formatDateTime(event.starts_at)}`}
        title="Participants"
        description="Members join themselves and earn the base 10 points. Correct mistakes with revoke/restore and optionally assign up to two titles worth 1–3 points each."
        actions={
          <Badge variant={event.status === "completed" ? "muted" : "success"}>{event.status}</Badge>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="muted">{goingCount} going</Badge>
        <Badge variant="success">{joinedCount} joined</Badge>
        <Badge variant="outline">Base 10 · titles 1–3 · max 2 / +6</Badge>
      </div>

      {adventure && <TitleLegend />}

      <div className="grid gap-3">
        {attendees.length === 0 && (
          <EmptyState
            title="No participants yet"
            description="Share the RSVP link before the event and the join link once it starts. Joining awards points immediately."
            icon={<Users className="h-6 w-6" />}
          />
        )}
        {attendees.map((row) => (
          <ParticipantCard
            key={row.participant.id}
            row={row}
            titles={titles}
            awards={awards ?? []}
            isSelf={row.profile.id === session?.user.id}
            onRefresh={refreshAll}
            onRevoke={setRevoking}
          />
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Awards from this event</CardTitle>
            <Badge variant="muted">{activeAwards.length} active</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {activeAwards.length === 0 ? (
            <p className="text-sm text-muted-foreground">No awards recorded yet.</p>
          ) : (
            activeAwards.map((row) => (
              <div key={row.award.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {row.profile?.display_name ?? "Unknown member"}
                    {row.title ? ` · ${row.title.name}` : ""}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {row.award.source === "attendance" ? "Participation" : "Title"} · {row.award.points} pts ·{" "}
                    {formatDateTime(row.award.created_at)}
                  </p>
                </div>
                <span className="font-mono text-sm text-amber-200">+{row.award.points}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setRevoking({
                      awardId: row.award.id,
                      name: row.profile?.display_name ?? "this member",
                      kind: row.award.source === "attendance" ? "points" : "title",
                    })
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" /> {row.award.source === "attendance" ? "Remove points" : "Remove title"}
                </Button>
              </div>
            ))
          )}

          {revokedAwards.length > 0 && (
            <>
              <Separator className="my-3" />
              <p className="eyebrow">Revoked history</p>
              {revokedAwards.map((row) => (
                <div key={row.award.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs text-muted-foreground">
                  <span className="truncate">
                    {row.profile?.display_name ?? "Unknown"} ·{" "}
                    {row.award.source === "attendance" ? "Participation" : "Title"} · {row.award.points} pts
                  </span>
                  <span className="shrink-0 italic">{row.award.revoked_reason ?? "revoked"}</span>
                </div>
              ))}
            </>
          )}
        </CardContent>
      </Card>

      <RevokeDialog target={revoking} onClose={() => setRevoking(null)} onRevoked={refreshAll} />
    </div>
  );
}

function ParticipantCard({
  row,
  titles,
  awards,
  isSelf,
  onRefresh,
  onRevoke,
}: {
  row: AttendeeRow;
  titles: Title[];
  awards: EventAwardRow[];
  isSelf: boolean;
  onRefresh: () => Promise<void>;
  onRevoke: (target: RevokeTarget) => void;
}) {
  const adventure = useAdventureMode();
  const [addOpen, setAddOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const memberAwards = awards.filter((award) => award.profile?.id === row.profile.id);
  const attendanceAward = memberAwards.find(
    (award) => award.award.source === "attendance" && !award.award.revoked_at,
  );
  const revokedAttendance = memberAwards.find(
    (award) => award.award.source === "attendance" && award.award.revoked_at,
  );
  const activeTitles = memberAwards.filter(
    (award) => award.award.source === "title" && !award.award.revoked_at,
  );
  const joined = Boolean(attendanceAward);

  async function restore() {
    setBusy(true);
    try {
      await awardAttendance({
        eventId: row.participant.event_id,
        profileId: row.profile.id,
        titleId: null,
      });
      await onRefresh();
      toast.success("Participation restored", { description: `${row.profile.display_name} · +10 points` });
    } catch (cause) {
      toast.error("Could not restore points", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-white/10 bg-white/[0.03]">
            {adventure ? (
              <Avatar seed={row.character?.avatar_seed} stage={row.character?.stage} stats={row.character?.stat_totals} />
            ) : (
              <div className="grid h-full w-full place-items-center text-xs font-semibold text-muted-foreground">
                {(row.profile.display_name || "?").slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold">{row.profile.display_name || "Unnamed member"}</p>
              {isSelf && <Badge variant="muted">You</Badge>}
              <EventStatusPill status={row.participant.attendance_status} />
              {row.participant.rsvp_status === "going" && !joined && <Badge variant="muted">Going · not joined</Badge>}
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {adventure
                ? row.character
                  ? `Level ${row.character.level} · ${row.character.positive_points} pts · ${row.character.stage}`
                  : "No character yet"
                : row.character
                  ? `${row.character.positive_points} pts`
                  : "No points yet"}
              {attendanceAward ? " · participation active" : revokedAttendance ? " · participation removed" : ""}
              {attendanceAward ? ` · joined ${formatDateTime(attendanceAward.award.created_at)}` : ""}
            </p>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-white/5 bg-white/[0.02] p-3">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Titles</p>
            <span className="text-[11px] text-muted-foreground">
              {activeTitles.length}/{TITLES_PER_EVENT_MAX} ·{" "}
              {activeTitles.reduce((sum, award) => sum + award.award.points, 0)}/{TITLE_POINTS_PER_EVENT_MAX} pts
            </span>
          </div>
          {activeTitles.length === 0 ? (
            <p className="text-xs text-muted-foreground">No titles assigned.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {activeTitles.map((award) => (
                <span
                  key={award.award.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-400/[0.07] px-2.5 py-1 text-xs text-amber-100"
                >
                  <Crown className="h-3.5 w-3.5" />
                  {award.title?.name ?? "Title"} · +{award.award.points}
                  {award.title?.stat_mode === "all"
                    ? " ALL"
                    : award.title?.stat_code
                      ? ` ${award.title.stat_code.toUpperCase()}`
                      : ""}
                  <button
                    type="button"
                    className="ml-1 text-amber-200/70 hover:text-red-300"
                    onClick={() =>
                      onRevoke({
                        awardId: award.award.id,
                        name: row.profile.display_name || "this member",
                        kind: "title",
                      })
                    }
                    aria-label={`Remove ${award.title?.name ?? "title"}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!joined || isSelf}
            onClick={() => setAddOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Add title
          </Button>
          {attendanceAward ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                onRevoke({
                  awardId: attendanceAward.award.id,
                  name: row.profile.display_name || "this member",
                  kind: "points",
                })
              }
            >
              <RotateCcw className="h-3.5 w-3.5" /> Remove points
            </Button>
          ) : revokedAttendance ? (
            <Button size="sm" variant="gold" disabled={busy} onClick={() => void restore()}>
              {busy ? <Spinner /> : <UserPlus className="h-3.5 w-3.5" />} Restore points
            </Button>
          ) : null}
        </div>

        {isSelf && (
          <p className="text-right text-[11px] text-amber-300/90">
            Organizers cannot assign a bonus title to themselves.
          </p>
        )}

        <AddTitleDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          eventId={row.participant.event_id}
          profileId={row.profile.id}
          memberName={row.profile.display_name || "this member"}
          titles={titles}
          activeTitles={activeTitles.map((award) => ({
            id: award.title?.id ?? award.award.id,
            bonus_points: award.award.points,
          }))}
          onDone={onRefresh}
        />
      </CardContent>
    </Card>
  );
}

function AddTitleDialog({
  open,
  onOpenChange,
  eventId,
  profileId,
  memberName,
  titles,
  activeTitles,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string;
  profileId: string;
  memberName: string;
  titles: Title[];
  activeTitles: Array<{ id: string; bonus_points: number }>;
  onDone: () => Promise<void>;
}) {
  const [mode, setMode] = useState<string>("existing");
  const [titleId, setTitleId] = useState<string>("");
  const [name, setName] = useState("");
  const [points, setPoints] = useState("2");
  const [stat, setStat] = useState<StatCode>("cha");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remainingSlots = Math.max(0, TITLES_PER_EVENT_MAX - activeTitles.length);
  const remainingPoints = Math.max(
    0,
    TITLE_POINTS_PER_EVENT_MAX - activeTitles.reduce((sum, title) => sum + title.bonus_points, 0),
  );
  const selected = titles.find((title) => title.id === titleId) ?? null;
  const selectedPoints = mode === "custom" ? Number(points) : (selected?.bonus_points ?? 0);
  const candidate = { bonus_points: Number.isFinite(selectedPoints) ? selectedPoints : 0 };
  const canAssign =
    remainingSlots > 0 && canAddTitle(activeTitles, candidate) && (mode === "custom" || Boolean(selected));

  async function submit() {
    setError(null);
    if (!canAssign) {
      setError("This member has no remaining title slot or points budget, or the title is invalid.");
      return;
    }
    setSaving(true);
    try {
      let resolvedTitleId = titleId;
      if (mode === "custom") {
        if (!name.trim()) throw new Error("Give the title a name.");
        const created = await createEventTitle(eventId, name.trim(), Number(points), stat);
        resolvedTitleId = created.id;
      }
      if (!resolvedTitleId) throw new Error("Choose a title.");
      await assignEventTitle(eventId, profileId, resolvedTitleId);
      await onDone();
      onOpenChange(false);
      toast.success("Title assigned", {
        description: `${memberName} · +${selectedPoints} points${
          mode === "custom"
            ? ` ${stat.toUpperCase()}`
            : selected?.stat_mode === "all"
              ? " ALL"
              : selected?.stat_code
                ? ` ${selected.stat_code.toUpperCase()}`
                : ""
        }`,
      });
      setName("");
      setTitleId("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not assign the title.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Award className="h-4 w-4 text-cyan-300" /> Add a title
          </DialogTitle>
          <DialogDescription>
            {memberName} has {remainingSlots} title slot{remainingSlots === 1 ? "" : "s"} and{" "}
            {remainingPoints} point{remainingPoints === 1 ? "" : "s"} left for this event.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Title source</Label>
            <Select value={mode} onValueChange={setMode}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="existing">Choose an existing title</SelectItem>
                <SelectItem value="custom">Create a custom title</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {mode === "existing" ? (
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Select value={titleId} onValueChange={setTitleId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a title" />
                </SelectTrigger>
                <SelectContent>
                  {titles.map((title) => (
                    <SelectItem key={title.id} value={title.id}>
                      {title.name} · +{title.bonus_points}
                      {title.stat_mode === "all" ? " ALL" : title.stat_code ? ` ${title.stat_code.toUpperCase()}` : ""}
                      {title.kind === "event" ? " · event" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="new-title-name">Title name</Label>
                <Input
                  id="new-title-name"
                  value={name}
                  maxLength={60}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Best newcomer"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-title-points">Points (1–3)</Label>
                  <Input
                    id="new-title-points"
                    type="number"
                    min={1}
                    max={3}
                    value={points}
                    onChange={(event) => setPoints(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Stat</Label>
                  <Select value={stat} onValueChange={(value) => setStat(value as StatCode)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STAT_KEYS.map((code) => (
                        <SelectItem key={code} value={code}>
                          <span className="flex items-center gap-2">
                            <StatChip stat={code} /> {code.toUpperCase()}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </>
          )}

          {error && <p className="text-sm text-red-300">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="gold" onClick={() => void submit()} disabled={saving || !canAssign}>
            {saving ? <Spinner /> : <Award className="h-4 w-4" />} {saving ? "Assigning" : "Assign title"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RevokeDialog({
  target,
  onClose,
  onRevoked,
}: {
  target: RevokeTarget;
  onClose: () => void;
  onRevoked: () => Promise<void>;
}) {
  const [reason, setReason] = useState("Correction");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const adventure = useAdventureMode();

  async function submit() {
    if (!target) return;
    setError(null);
    if (reason.trim().length < 3) return setError("Give a reason of at least 3 characters.");
    setBusy(true);
    try {
      await revokeAward(target.awardId, reason.trim());
      await onRevoked();
      onClose();
      toast.success(target.kind === "points" ? "Participation removed" : "Title removed", {
        description: adventure
          ? "Points, stats, level, and stage were recomputed from the ledger."
          : "Points were recomputed from the ledger.",
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not revoke the award.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-red-300" />{" "}
            {target?.kind === "points" ? "Remove participation" : "Remove title"}
          </DialogTitle>
          <DialogDescription>
            {target?.kind === "points"
              ? `This removes ${target?.name}'s base points and all titles for this event. They cannot rejoin; use Restore points to reverse the correction.`
              : `This removes ${target?.name}'s title award and recomputes the character.`}{" "}
            Rows are never deleted; the revoked record stays in the audit trail.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="revoke-reason">Reason</Label>
          <Textarea
            id="revoke-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={300}
          />
          {error && <p className="text-sm text-red-300">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="destructive" onClick={() => void submit()} disabled={busy}>
            {busy ? <Spinner /> : <RotateCcw className="h-4 w-4" />}
            {busy ? "Removing" : target?.kind === "points" ? "Remove participation" : "Remove title"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
