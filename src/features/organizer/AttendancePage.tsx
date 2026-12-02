import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Crown,
  Plus,
  RotateCcw,
  UserX,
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
  awardAttendance,
  createEventTitle,
  invalidateSeason,
  markAttendance,
  revokeAward,
  useEventAwards,
  useEventDetail,
} from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useAdventureMode } from "@/lib/useAdventureMode";
import type { AttendeeRow } from "@/types/domain";
import type { Title } from "@/types/db";

export function AttendancePage() {
  const { eventId } = useParams();
  const { session } = useAuth();
  const adventure = useAdventureMode();
  const {
    data: detail,
    error,
    isLoading,
    mutate: refreshDetail,
  } = useEventDetail(eventId, true);
  const {
    data: awards,
    mutate: refreshAwards,
  } = useEventAwards(eventId);
  const [createOpen, setCreateOpen] = useState(false);
  const [revoking, setRevoking] = useState<{ awardId: string; name: string } | null>(null);

  async function refreshAll() {
    await Promise.all([refreshDetail(), refreshAwards()]);
    if (detail) invalidateSeason(detail.event.season_id);
  }

  if (isLoading) return <FullPageSpinner label="Loading attendance roster" />;
  if (error) return <ErrorState message={error.message} onRetry={() => void refreshDetail()} />;
  if (!detail) return <EmptyState title="Event not found" />;

  const { event, event_type: type, attendees, titles } = detail;
  const activeAwards = (awards ?? []).filter(
    (row) => !row.award.revoked_at && row.award.source !== "auto",
  );
  const revokedAwards = (awards ?? []).filter(
    (row) => row.award.revoked_at && row.award.source !== "auto",
  );

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link to="/organizer/events">
          <ArrowLeft className="h-4 w-4" /> Events
        </Link>
      </Button>

      <PageHeader
        eyebrow={`${event.event_type_id ? type.name : "Event"} · ${formatDateTime(event.starts_at)}`}
        title="Attendance roster"
        description={
          adventure
            ? "Mark attendance, optionally attach one title, and award. One attendance award and one title award are created per member; duplicate submissions update rather than double-award."
            : "Mark attendance or no-show and award points. Duplicate submissions update rather than double-award."
        }
        actions={
          adventure ? (
            <Button variant="outline" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Custom title
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {adventure && (
          <>
            <StatChip stat={type.primary_stat} showName />
            {type.secondary_stat && <StatChip stat={type.secondary_stat} showName />}
          </>
        )}
        <Badge variant="muted">{adventure ? "Base 10 · cap 40 · one title" : "Base 10 points"}</Badge>
        <Badge variant={event.status === "completed" ? "muted" : "success"}>{event.status}</Badge>
      </div>

      {adventure && <TitleLegend />}

      <div className="grid gap-3">
        {attendees.length === 0 && (
          <EmptyState
            title="No RSVPs yet"
            description="Share the join QR and ask members to RSVP. Attendance can only be recorded for members who have a participant row; use their profile from the roster once they RSVP."
            icon={<Users className="h-6 w-6" />}
          />
        )}
        {attendees.map((row) => (
          <AttendeeCard
            key={row.participant.id}
            row={row}
            titles={titles}
            activeAward={activeAwards.find((award) => award.profile?.id === row.profile.id && award.award.source === "attendance")}
            isSelf={row.profile.id === session?.user.id}
            onRefresh={refreshAll}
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
                    {adventure && row.title ? ` · ${row.title.name}` : ""}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {adventure
                      ? `${row.award.source} · ${row.award.points} pts · ${formatDateTime(row.award.created_at)}`
                      : `${row.award.source === "attendance" ? "Attendance" : "Points award"} · ${row.award.points} pts · ${formatDateTime(row.award.created_at)}`}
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
                    })
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Revoke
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
                    {adventure ? row.award.source : row.award.source === "attendance" ? "Attendance" : "Points award"} ·{" "}
                    {row.award.points} pts
                  </span>
                  <span className="shrink-0 italic">{row.award.revoked_reason ?? "revoked"}</span>
                </div>
              ))}
            </>
          )}
        </CardContent>
      </Card>

      {adventure && (
        <CreateTitleDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          eventId={event.id}
          onCreated={refreshAll}
        />
      )}

      <RevokeDialog
        target={revoking}
        onClose={() => setRevoking(null)}
        onRevoked={refreshAll}
      />
    </div>
  );
}

function AttendeeCard({
  row,
  titles,
  activeAward,
  isSelf,
  onRefresh,
}: {
  row: AttendeeRow;
  titles: Title[];
  activeAward: { award: { id: string; points: number } } | undefined;
  isSelf: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [titleId, setTitleId] = useState<string>(row.participant.title_id ?? "none");
  const [busy, setBusy] = useState<"award" | "no_show" | null>(null);
  const adventure = useAdventureMode();

  useEffect(() => {
    setTitleId(row.participant.title_id ?? "none");
  }, [row.participant.title_id]);

  const attended = row.participant.attendance_status === "attended";
  const selectedTitle = titleId === "none" ? null : titles.find((title) => title.id === titleId) ?? null;
  const total = 10 + (selectedTitle?.bonus_points ?? 0);
  const overCap = total > 40;

  async function award() {
    setBusy("award");
    try {
      await awardAttendance({
        eventId: row.participant.event_id,
        profileId: row.profile.id,
        titleId: selectedTitle?.id ?? null,
      });
      await onRefresh();
      toast.success(attended ? "Attendance award updated" : "Attendance awarded", {
        description: `${row.profile.display_name} · +${total} points${adventure && selectedTitle ? ` · ${selectedTitle.name}` : ""}`,
      });
    } catch (cause) {
      toast.error("Could not award attendance", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  async function noShow() {
    setBusy("no_show");
    try {
      await markAttendance(row.participant.event_id, row.profile.id, "no_show");
      await onRefresh();
      toast.success("Marked as no-show", { description: `${row.profile.display_name} · 0 points` });
    } catch (cause) {
      toast.error("Could not mark no-show", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(null);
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
              {row.participant.rsvp_status === "going" && !attended && <Badge variant="success">Going</Badge>}
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {adventure
                ? row.character
                  ? `Level ${row.character.level} · ${row.character.positive_points} pts · ${row.character.stage}`
                  : "No character yet"
                : row.character
                  ? `${row.character.positive_points} pts`
                  : "No points yet"}
              {activeAward ? ` · award active (+${activeAward.award.points})` : ""}
            </p>
          </div>
        </div>

        <div className={adventure ? "grid gap-2 sm:grid-cols-[1fr_auto_auto] sm:items-end" : "flex flex-wrap justify-end gap-2"}>
          {adventure && (
            <div className="space-y-1.5">
              <Label className="text-xs">Optional title (one per event)</Label>
              <Select
                value={titleId}
                onValueChange={setTitleId}
                disabled={isSelf}
              >
                <SelectTrigger>
                  <SelectValue placeholder="No title" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No title · +0</SelectItem>
                  {titles.map((title) => (
                    <SelectItem key={title.id} value={title.id}>
                      {title.name} · +{title.bonus_points}
                      {title.kind === "event" ? " · event" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isSelf && (
                <p className="text-[11px] text-amber-300/90">Organizers can attend without a title; self-awarded bonuses are blocked.</p>
              )}
            </div>
          )}

          <Button
            variant={overCap ? "destructive" : "gold"}
            disabled={busy !== null || overCap}
            onClick={() => void award()}
            className="sm:mb-0"
          >
            {busy === "award" ? <Spinner /> : <CheckCircle2 className="h-4 w-4" />}
            {attended ? "Update award" : "Award attendance"}
          </Button>

          {!attended && (
            <Button variant="outline" disabled={busy !== null} onClick={() => void noShow()}>
              {busy === "no_show" ? <Spinner /> : <UserX className="h-4 w-4" />}
              No-show
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Award total: <span className={overCap ? "text-red-300" : "text-foreground"}>{total} points</span>
            {adventure
              ? selectedTitle
                ? ` · ${selectedTitle.name} uses its ${selectedTitle.stat_mode} profile`
                : " · event profile"
              : ""}
          </span>
          {overCap && <span className="text-red-300">Exceeds the 40-point event cap</span>}
        </div>
      </CardContent>
    </Card>
  );
}

function CreateTitleDialog({
  open,
  onOpenChange,
  eventId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string;
  onCreated: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [bonus, setBonus] = useState("10");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const points = Number(bonus);
    if (!name.trim()) return setError("Give the title a name.");
    if (Number.isNaN(points) || points < 0 || points > 30) return setError("Bonus must be between 0 and 30.");
    setSaving(true);
    try {
      await createEventTitle(eventId, name.trim(), points);
      await onCreated();
      setName("");
      setBonus("10");
      onOpenChange(false);
      toast.success("Event title created", { description: "It inherits this event's stat profile." });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the title.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-cyan-300" /> Event-exclusive title
          </DialogTitle>
          <DialogDescription>
            Scoped to this event, bonus 0–30, inherits the event stat profile. It is not a free-form
            stat bonus and cannot be assigned to yourself.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="title-name">Title name</Label>
            <Input
              id="title-name"
              value={name}
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
              placeholder="Best newcomer"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="title-bonus">Bonus points (0–30)</Label>
            <Input
              id="title-bonus"
              type="number"
              min={0}
              max={30}
              value={bonus}
              onChange={(event) => setBonus(event.target.value)}
            />
            <p className="text-[11px] text-muted-foreground">
              Base 10 + title bonus cannot exceed 40 points. A 0-bonus title is cosmetic.
            </p>
          </div>
          {error && <p className="text-sm text-red-300">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="gold" onClick={() => void submit()} disabled={saving}>
            <Award className="h-4 w-4" /> {saving ? "Creating" : "Create title"}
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
  target: { awardId: string; name: string } | null;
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
      toast.success("Award revoked", {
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
            <RotateCcw className="h-4 w-4 text-red-300" /> Revoke award
          </DialogTitle>
          <DialogDescription>
            This reverses {target?.name}'s award and recomputes{" "}
            {adventure ? "the character" : "points"} from active ledger rows. Rows are never
            deleted; the revoked record stays in the audit trail.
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
            {busy ? "Revoking" : "Revoke award"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
