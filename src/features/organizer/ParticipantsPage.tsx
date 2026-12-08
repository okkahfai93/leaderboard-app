import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Crown,
  Info,
  Plus,
  RotateCcw,
  Undo2,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthProvider";
import { EventStatusPill } from "@/features/events/EventCard";
import { splitAttendees } from "@/features/events/splitAttendees";
import { Avatar } from "@/features/profile/Avatar";
import { PageHeader } from "@/components/PageHeader";
import { StatChip } from "@/components/StatChip";
import { TitleLegend } from "@/components/TitleChip";
import { EmptyState, ErrorState, FullPageSpinner, Spinner } from "@/components/States";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  assignEventTitle,
  awardAttendance,
  createEventTitle,
  invalidateSeason,
  revokeAward,
  undoEventJoin,
  useEventAwards,
  useEventDetail,
} from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { celebrateProgression } from "@/lib/progressionCelebration";
import { localizedTitleName, statShort } from "@/i18n/catalog";
import {
  STAT_KEYS,
  TITLES_PER_EVENT_MAX,
  TITLE_POINTS_PER_EVENT_MAX,
  canAddTitle,
  stageLabel,
} from "@/lib/scoring";
import { useAdventureMode } from "@/lib/useAdventureMode";
import type { AttendeeRow, EventAwardRow } from "@/types/domain";
import type { StatCode, Title } from "@/types/db";

type RevokeTarget = {
  awardId: string;
  name: string;
  kind: "title" | "points";
} | null;

const CORRECTION_ENABLED = false;

export function ParticipantsPage() {
  const { t } = useTranslation();
  const { eventId } = useParams();
  const { session, isAdmin } = useAuth();
  const adventure = useAdventureMode();
  const access = isAdmin ? "admin" : "organizer";
  const { data: detail, error, isLoading, mutate: refreshDetail } = useEventDetail(eventId, access);
  const { data: awards, mutate: refreshAwards } = useEventAwards(eventId);
  const [revoking, setRevoking] = useState<RevokeTarget>(null);

  async function refreshAll() {
    await Promise.all([refreshDetail(), refreshAwards()]);
    if (detail) invalidateSeason(detail.event.season_id);
  }

  if (isLoading) return <FullPageSpinner label={t("organizer.loadingParticipants")} />;
  if (error) return <ErrorState message={error.message} onRetry={() => void refreshDetail()} />;
  if (!detail) return <EmptyState title={t("events.notFound")} />;
  if (!detail.can_manage) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
          <Link to="/organizer/events">
            <ArrowLeft className="h-4 w-4" /> {t("organizer.participantsBack")}
          </Link>
        </Button>
        <EmptyState
          title={t("organizer.notYourEventTitle")}
          description={t("organizer.notYourEventBody")}
          icon={<Users className="h-6 w-6" />}
        />
      </div>
    );
  }

  const { event, attendees, titles } = detail;
  const { participants, rsvps } = splitAttendees(attendees);
  const activeAwards = (awards ?? []).filter(
    (row) => !row.award.revoked_at && row.award.source !== "auto",
  );
  const revokedAwards = (awards ?? []).filter(
    (row) => row.award.revoked_at && row.award.source !== "auto",
  );
  const goingCount = attendees.filter((row) => row.participant.rsvp_status === "going").length;
  const joinedCount = attendees.filter(
    (row) => row.participant.attendance_status === "attended",
  ).length;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
        <Link to="/organizer/events">
          <ArrowLeft className="h-4 w-4" /> {t("organizer.participantsBack")}
        </Link>
      </Button>

      <PageHeader
        eyebrow={`${event.primary_stat ? t("organizer.customStats") : t("organizer.general")} · ${formatDateTime(event.starts_at)}`}
        title={t("organizer.participantsTitle")}
        description={t("organizer.participantsDescription")}
        actions={
          <Badge variant={event.status === "completed" ? "muted" : "success"}>
            {event.status === "completed" ? t("events.completed") : t("organizer.published")}
          </Badge>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="muted">{t("events.goingCount", { count: goingCount })}</Badge>
        <Badge variant="success">{t("events.joinedCount", { count: joinedCount })}</Badge>
        <Badge variant="outline">{t("organizer.baseBadge")}</Badge>
      </div>

      {!CORRECTION_ENABLED && (
        <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{t("organizer.correctionPaused")}</span>
        </div>
      )}

      {adventure && <TitleLegend />}

      <div className="space-y-6">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {t("organizer.participantsHeading")}
            </h2>
            <Badge variant="muted">{participants.length}</Badge>
          </div>
          {participants.length === 0 ? (
            <EmptyState
              title={t("organizer.noParticipants")}
              description={t("organizer.noParticipantsBody")}
              icon={<Users className="h-6 w-6" />}
            />
          ) : (
            <div className="grid gap-3">
              {participants.map((row) => (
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
          )}
        </section>

        {rsvps.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {t("organizer.rsvpsHeading")}
              </h2>
              <Badge variant="muted">{rsvps.length}</Badge>
            </div>
            <div className="grid gap-3">
              {rsvps.map((row) => (
                <RsvpCard
                  key={row.participant.id}
                  row={row}
                  isSelf={row.profile.id === session?.user.id}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">{t("organizer.awardsFromEvent")}</CardTitle>
            <Badge variant="muted">
              {t("organizer.activeCount", { count: activeAwards.length })}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {activeAwards.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("organizer.noAwardsRecorded")}</p>
          ) : (
            activeAwards.map((row) => (
              <div
                key={row.award.id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-muted/40 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {row.profile?.display_name ?? t("organizer.unknownMember")}
                    {row.title ? ` · ${localizedTitleName(row.title)}` : ""}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {row.award.source === "attendance"
                      ? t("organizer.participation")
                      : t("organizer.titleLabel")}{" "}
                    · {row.award.points} {t("common.pts")} · {formatDateTime(row.award.created_at)}
                  </p>
                </div>
                <span className="font-mono text-sm text-amber-700 dark:text-amber-200">
                  +{row.award.points}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!CORRECTION_ENABLED}
                  title={!CORRECTION_ENABLED ? t("organizer.correctionComingSoon") : undefined}
                  aria-label={
                    !CORRECTION_ENABLED
                      ? t("organizer.correctionComingSoon")
                      : row.award.source === "attendance"
                        ? t("organizer.removePoints")
                        : t("organizer.removeTitle")
                  }
                  className="disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() =>
                    setRevoking({
                      awardId: row.award.id,
                      name: row.profile?.display_name ?? t("organizer.thisMember"),
                      kind: row.award.source === "attendance" ? "points" : "title",
                    })
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" />{" "}
                  {!CORRECTION_ENABLED
                    ? t("organizer.correctionComingSoon")
                    : row.award.source === "attendance"
                      ? t("organizer.removePoints")
                      : t("organizer.removeTitle")}
                </Button>
              </div>
            ))
          )}

          {revokedAwards.length > 0 && (
            <>
              <Separator className="my-3" />
              <p className="eyebrow">{t("organizer.revokedHistory")}</p>
              {revokedAwards.map((row) => (
                <div
                  key={row.award.id}
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs text-muted-foreground"
                >
                  <span className="truncate">
                    {row.profile?.display_name ?? t("organizer.unknown")} ·{" "}
                    {row.award.source === "attendance"
                      ? t("organizer.participation")
                      : t("organizer.titleLabel")}{" "}
                    · {row.award.points} {t("common.pts")}
                  </span>
                  <span className="shrink-0 italic">
                    {row.award.revoked_reason ?? t("organizer.revokedFallback")}
                  </span>
                </div>
              ))}
            </>
          )}
        </CardContent>
      </Card>

      {CORRECTION_ENABLED && (
        <RevokeDialog target={revoking} onClose={() => setRevoking(null)} onRevoked={refreshAll} />
      )}
    </div>
  );
}

function RsvpCard({ row, isSelf }: { row: AttendeeRow; isSelf: boolean }) {
  const { t } = useTranslation();
  const adventure = useAdventureMode();
  const rsvpLabel =
    row.participant.rsvp_status === "going"
      ? t("organizer.rsvpGoing")
      : row.participant.rsvp_status === "not_going"
        ? t("organizer.rsvpNotGoing")
        : t("organizer.rsvpNone");
  const rsvpVariant =
    row.participant.rsvp_status === "going"
      ? "success"
      : row.participant.rsvp_status === "not_going"
        ? "muted"
        : "outline";

  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-border bg-muted/60">
          {adventure ? (
            <Avatar
              seed={row.character?.avatar_seed}
              stage={row.character?.stage}
              stats={row.character?.stat_totals}
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-xs font-semibold text-muted-foreground">
              {(row.profile.display_name || "?").slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold">
              {row.profile.display_name || t("organizer.unnamedMember")}
            </p>
            {isSelf && <Badge variant="muted">{t("common.you")}</Badge>}
            <Badge variant={rsvpVariant}>{rsvpLabel}</Badge>
          </div>
        </div>
        {row.participant.attendance_status === "no_show" && (
          <EventStatusPill status={row.participant.attendance_status} />
        )}
      </CardContent>
    </Card>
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
  const { t } = useTranslation();
  const adventure = useAdventureMode();
  const [addOpen, setAddOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [undoOpen, setUndoOpen] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [undoError, setUndoError] = useState<string | null>(null);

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
  const joined = row.participant.attendance_status === "attended" && Boolean(attendanceAward);
  const canUndoJoin = Boolean(attendanceAward || revokedAttendance);
  const joinedPoints =
    (attendanceAward?.award.points ?? 0) +
    activeTitles.reduce((sum, award) => sum + award.award.points, 0);

  async function undo() {
    setUndoing(true);
    setUndoError(null);
    try {
      const result = await undoEventJoin({
        eventId: row.participant.event_id,
        profileId: row.profile.id,
      });
      setUndoOpen(false);
      if (result.undone) {
        toast.success(t("organizer.undoJoinSuccess"), {
          description: t("organizer.undoJoinSuccessBody", {
            name: row.profile.display_name || t("organizer.thisMember"),
            points: result.removed_points,
          }),
        });
      }
      await onRefresh().catch(() => undefined);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : t("organizer.undoJoinFailed");
      setUndoError(message);
      toast.error(t("organizer.undoJoinFailed"), { description: message });
    } finally {
      setUndoing(false);
    }
  }

  async function restore() {
    setBusy(true);
    try {
      const result = await awardAttendance({
        eventId: row.participant.event_id,
        profileId: row.profile.id,
        titleId: null,
      });
      if (isSelf) celebrateProgression(result.progression_celebration);
      await onRefresh();
      toast.success(t("organizer.participationRestored"), {
        description: `${row.profile.display_name} · +10 ${t("common.points")}`,
      });
    } catch (cause) {
      toast.error(t("organizer.restoreFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-4 sm:p-4">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-border bg-muted/60">
            {adventure ? (
              <Avatar
                seed={row.character?.avatar_seed}
                stage={row.character?.stage}
                stats={row.character?.stat_totals}
              />
            ) : (
              <div className="grid h-full w-full place-items-center text-xs font-semibold text-muted-foreground">
                {(row.profile.display_name || "?").slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold">
                {row.profile.display_name || t("organizer.unnamedMember")}
              </p>
              {isSelf && <Badge variant="muted">{t("common.you")}</Badge>}
              <EventStatusPill status={row.participant.attendance_status} />
              {row.participant.rsvp_status === "going" && !joined && (
                <Badge variant="muted">{t("organizer.goingNotJoined")}</Badge>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {adventure
                ? row.character
                  ? `${t("profile.levelValue", { level: row.character.level })} · ${row.character.positive_points} ${t("common.pts")} · ${stageLabel(row.character.stage)}`
                  : t("organizer.noCharacterYet")
                : row.character
                  ? `${row.character.positive_points} ${t("common.pts")}`
                  : t("organizer.noPointsYet")}
              {attendanceAward
                ? ` · ${t("organizer.participationActive")}`
                : revokedAttendance
                  ? ` · ${t("organizer.participationRemoved")}`
                  : ""}
              {attendanceAward
                ? ` · ${t("organizer.joinedAt", {
                    date: formatDateTime(attendanceAward.award.created_at),
                  })}`
                : ""}
            </p>
          </div>
        </div>

        {joined ? (
          <div className="space-y-2 rounded-xl border border-border/70 bg-muted/40 p-3">
            <div className="flex items-center justify-between">
              <p className="eyebrow">{t("common.titles")}</p>
              <span className="text-[11px] text-muted-foreground">
                {t("organizer.titleSlots", {
                  used: activeTitles.length,
                  max: TITLES_PER_EVENT_MAX,
                  points: activeTitles.reduce((sum, award) => sum + award.award.points, 0),
                  maxPoints: TITLE_POINTS_PER_EVENT_MAX,
                })}
              </span>
            </div>
            {activeTitles.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t("organizer.noTitlesAssigned")}</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {activeTitles.map((award) => (
                  <span
                    key={award.award.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/[0.07] px-2.5 py-1 text-xs text-amber-800 dark:border-amber-300/20 dark:text-amber-100"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    {award.title ? localizedTitleName(award.title) : t("organizer.titleLabel")} · +
                    {award.award.points}
                    {award.title?.stat_mode === "all"
                      ? ` ${t("catalog.allStats")}`
                      : award.title?.stat_code
                        ? ` ${statShort(award.title.stat_code)}`
                        : ""}
                    <button
                      type="button"
                      className="ml-1 text-amber-700/70 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-amber-700/70 dark:text-amber-200/70 dark:hover:text-red-300 dark:disabled:hover:text-amber-200/70"
                      disabled={!CORRECTION_ENABLED}
                      title={!CORRECTION_ENABLED ? t("organizer.correctionComingSoon") : undefined}
                      onClick={() =>
                        onRevoke({
                          awardId: award.award.id,
                          name: row.profile.display_name || t("organizer.thisMember"),
                          kind: "title",
                        })
                      }
                      aria-label={
                        !CORRECTION_ENABLED
                          ? t("organizer.correctionComingSoon")
                          : t("organizer.removeTitleAria", {
                              title: award.title
                                ? localizedTitleName(award.title)
                                : t("organizer.titleLabel"),
                            })
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{t("organizer.titlesRequireJoin")}</p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          {joined && (
            <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> {t("organizer.addTitle")}
            </Button>
          )}
          {canUndoJoin && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setUndoError(null);
                setUndoOpen(true);
              }}
            >
              <Undo2 className="h-3.5 w-3.5" /> {t("organizer.undoJoin")}
            </Button>
          )}
          {revokedAttendance &&
            (CORRECTION_ENABLED ? (
              <Button size="sm" variant="gold" disabled={busy} onClick={() => void restore()}>
                {busy ? <Spinner /> : <UserPlus className="h-3.5 w-3.5" />}{" "}
                {t("organizer.restorePoints")}
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                disabled
                title={t("organizer.correctionComingSoon")}
                aria-label={t("organizer.correctionComingSoon")}
                className="disabled:cursor-not-allowed disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" /> {t("organizer.correctionComingSoon")}
              </Button>
            ))}
          {CORRECTION_ENABLED && attendanceAward && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                onRevoke({
                  awardId: attendanceAward.award.id,
                  name: row.profile.display_name || t("organizer.thisMember"),
                  kind: "points",
                })
              }
            >
              <RotateCcw className="h-3.5 w-3.5" /> {t("organizer.removePoints")}
            </Button>
          )}
        </div>

        {joined && (
          <AddTitleDialog
            open={addOpen}
            onOpenChange={setAddOpen}
            eventId={row.participant.event_id}
            profileId={row.profile.id}
            memberName={row.profile.display_name || t("organizer.thisMember")}
            titles={titles}
            activeTitles={activeTitles.map((award) => ({
              id: award.title?.id ?? award.award.id,
              bonus_points: award.award.points,
            }))}
            onDone={onRefresh}
          />
        )}

        <AlertDialog
          open={undoOpen}
          onOpenChange={(open) => {
            setUndoOpen(open);
            if (!open) setUndoError(null);
          }}
        >
          <AlertDialogContent className="max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <Undo2 className="h-4 w-4 text-red-700 dark:text-red-300" />{" "}
                {t("organizer.undoJoinTitle", {
                  name: row.profile.display_name || t("organizer.thisMember"),
                })}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t("organizer.undoJoinBody", {
                  name: row.profile.display_name || t("organizer.thisMember"),
                  points: joinedPoints,
                })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            {undoError && <p className="text-sm text-red-700 dark:text-red-300">{undoError}</p>}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={undoing}>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                disabled={undoing}
                className="bg-red-500 text-white hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={(event) => {
                  event.preventDefault();
                  void undo();
                }}
              >
                {undoing ? <Spinner /> : <Undo2 className="h-4 w-4" />}{" "}
                {undoing ? t("organizer.undoJoining") : t("organizer.undoJoin")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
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
  const { t } = useTranslation();
  const { session } = useAuth();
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
    remainingSlots > 0 &&
    canAddTitle(activeTitles, candidate) &&
    (mode === "custom" || Boolean(selected));

  async function submit() {
    setError(null);
    if (!canAssign) {
      setError(t("organizer.noTitleBudget"));
      return;
    }
    setSaving(true);
    try {
      let resolvedTitleId = titleId;
      if (mode === "custom") {
        if (!name.trim()) throw new Error(t("organizer.giveTitleName"));
        const created = await createEventTitle(eventId, name.trim(), Number(points), stat);
        resolvedTitleId = created.id;
      }
      if (!resolvedTitleId) throw new Error(t("organizer.chooseTitleError"));
      const result = await assignEventTitle(eventId, profileId, resolvedTitleId);
      if (result.progression_celebration?.profile_id === session?.user.id) {
        celebrateProgression(result.progression_celebration);
      }
      await onDone();
      onOpenChange(false);
      toast.success(t("organizer.titleAssigned"), {
        description: t("organizer.titleAssignedBody", {
          name: memberName,
          points: selectedPoints,
          stat:
            mode === "custom"
              ? ` ${statShort(stat)}`
              : selected?.stat_mode === "all"
                ? ` ${t("catalog.allStats")}`
                : selected?.stat_code
                  ? ` ${statShort(selected.stat_code)}`
                  : "",
        }),
      });
      setName("");
      setTitleId("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("organizer.assignFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-amber-700 dark:text-amber-300" />{" "}
            {t("organizer.addTitleDialog")}
          </DialogTitle>
          <DialogDescription>
            {t("organizer.addTitleBudget", {
              name: memberName,
              slots: remainingSlots,
              points: remainingPoints,
            })}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("organizer.titleSource")}</Label>
            <Select value={mode} onValueChange={setMode}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="existing">{t("organizer.existingTitle")}</SelectItem>
                <SelectItem value="custom">{t("organizer.customTitle")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {mode === "existing" ? (
            <div className="space-y-1.5">
              <Label>{t("organizer.title")}</Label>
              <Select value={titleId} onValueChange={setTitleId}>
                <SelectTrigger>
                  <SelectValue placeholder={t("organizer.chooseTitle")} />
                </SelectTrigger>
                <SelectContent>
                  {titles.map((title) => (
                    <SelectItem key={title.id} value={title.id}>
                      {localizedTitleName(title)} · +{title.bonus_points}
                      {title.stat_mode === "all"
                        ? ` ${t("catalog.allStats")}`
                        : title.stat_code
                          ? ` ${statShort(title.stat_code)}`
                          : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="new-title-name">{t("organizer.titleName")}</Label>
                <Input
                  id="new-title-name"
                  value={name}
                  maxLength={60}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t("organizer.titleNamePlaceholder")}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-title-points">{t("organizer.titlePoints")}</Label>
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
                  <Label>{t("organizer.stat")}</Label>
                  <Select value={stat} onValueChange={(value) => setStat(value as StatCode)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STAT_KEYS.map((code) => (
                        <SelectItem key={code} value={code}>
                          <span className="flex items-center gap-2">
                            <StatChip stat={code} /> {statShort(code)}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </>
          )}

          {error && <p className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="gold" onClick={() => void submit()} disabled={saving || !canAssign}>
            {saving ? <Spinner /> : <Crown className="h-4 w-4" />}{" "}
            {saving ? t("organizer.assigning") : t("organizer.assignTitle")}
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
  const { t } = useTranslation();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const adventure = useAdventureMode();

  useEffect(() => {
    if (target) setReason(t("organizer.correction"));
  }, [target, t]);

  async function submit() {
    if (!target) return;
    setError(null);
    if (reason.trim().length < 3) return setError(t("organizer.reasonTooShort"));
    setBusy(true);
    try {
      await revokeAward(target.awardId, reason.trim());
      await onRevoked();
      onClose();
      toast.success(
        target.kind === "points"
          ? t("organizer.participationRemovedToast")
          : t("organizer.titleRemovedToast"),
        {
          description: adventure
            ? t("organizer.revokePointsBody")
            : t("organizer.revokeStandardBody"),
        },
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("organizer.revokeFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-red-700 dark:text-red-300" />{" "}
            {target?.kind === "points"
              ? t("organizer.removeParticipation")
              : t("organizer.removeTitle")}
          </DialogTitle>
          <DialogDescription>
            {target?.kind === "points"
              ? t("organizer.revokeParticipationBody", { name: target?.name ?? "" })
              : t("organizer.revokeTitleBody", { name: target?.name ?? "" })}{" "}
            {t("organizer.auditNote")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="revoke-reason">{t("organizer.reason")}</Label>
          <Textarea
            id="revoke-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={300}
          />
          {error && <p className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="destructive" onClick={() => void submit()} disabled={busy}>
            {busy ? <Spinner /> : <RotateCcw className="h-4 w-4" />}
            {busy
              ? t("organizer.removing")
              : target?.kind === "points"
                ? t("organizer.removeParticipation")
                : t("organizer.removeTitle")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
