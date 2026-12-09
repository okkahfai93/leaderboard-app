import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarDays, Check, CheckCircle2, MapPin, Plus, Sparkles, Users, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthProvider";
import { AuthPanel } from "@/features/auth/AuthPanel";
import { Logo } from "@/components/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AppVersion } from "@/components/AppVersion";
import { StatChip } from "@/components/StatChip";
import { EmptyState, ErrorState, FullPageSpinner, Spinner } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { invalidateAll, joinEvent, rsvpEvent, usePublicEvent, useSettings } from "@/lib/api";
import { formatRange } from "@/lib/format";
import { STAT_KEYS, computeStatDelta, eventStatProfile } from "@/lib/scoring";
import { homeCtaLabel, homeLabel, homePath } from "@/lib/modeHome";
import { celebrateProgression } from "@/lib/progressionCelebration";
import { celebrateAchievement } from "@/stores/achievementCelebration";
import { usePageView } from "@/lib/analytics";
import type { RsvpStatus } from "@/types/db";

export function PublicEventPage() {
  const { t } = useTranslation();
  const { eventId, mode: rawMode } = useParams();
  const { session, profile, loading: authLoading } = useAuth();
  const { data: settings } = useSettings();
  const { data, error, isLoading, mutate: refresh } = usePublicEvent(eventId, !authLoading);
  const [params, setParams] = useSearchParams();
  const [busy, setBusy] = useState<"join" | RsvpStatus | null>(null);
  const autoJoinRef = useRef(false);
  const autoRsvpRef = useRef(false);
  const adventure = profile ? profile.adventure_mode : (settings?.adventure_mode_default ?? false);
  const isRsvpMode = rawMode === "rsvp";

  usePageView(
    "event_viewed",
    {
      surface: "public_event",
      status: data?.status === "completed" ? "completed" : "published",
    },
    {
      key: data?.id ?? eventId ?? "public-event",
      eventId: data?.id ?? eventId ?? null,
      enabled: Boolean(session && data?.id),
    },
  );

  const viewer = data?.viewer ?? null;
  const joined = viewer?.attendance_status === "attended" && !viewer?.attendance_award?.revoked_at;
  const revoked = Boolean(viewer?.attendance_award?.revoked_at);
  const rsvpClosed = data ? !data.rsvp_open : false;
  const joinClosed = data ? !data.joinable : false;
  const notStarted = Boolean(data && data.rsvp_open && !data.joinable);

  async function joinNow(showToast = true) {
    if (!eventId) return;
    if (data && (!data.joinable || new Date(data.starts_at).getTime() > Date.now())) return;
    setBusy("join");
    try {
      const result = await joinEvent(eventId);
      if (result.revoked) {
        toast.error(t("events.pointsRemovedByOrganizer"));
      } else if (result.already_joined) {
        if (showToast) toast.info(t("events.alreadyJoined"));
      } else {
        celebrateAchievement({
          kind: "join",
          eventTitle: data?.title ?? t("events.thisEvent"),
          points: result.points,
          levelUp: result.level_up,
          level: result.character.level,
        });
        celebrateProgression(result.progression_celebration);
      }
      await Promise.all([refresh(), invalidateAll()]);
    } catch (cause) {
      toast.error(t("events.joinFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  async function saveRsvp(status: RsvpStatus) {
    if (!eventId) return;
    setBusy(status);
    try {
      await rsvpEvent(eventId, status);
      toast.success(
        status === "going" ? t("events.rsvpSavedGoing") : t("events.rsvpSavedCantGo"),
      );
      await refresh();
    } catch (cause) {
      toast.error(t("events.rsvpSaveFailed"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    autoJoinRef.current = false;
    autoRsvpRef.current = false;
  }, [eventId]);

  useEffect(() => {
    if (!session || !data || !eventId || isRsvpMode) return;
    if (data.id !== eventId) return;
    const requested = rawMode === "join" || params.get("join") === "1";
    if (!requested || autoJoinRef.current) return;
    autoJoinRef.current = true;
    if (params.get("join") === "1") {
      const next = new URLSearchParams(params);
      next.delete("join");
      setParams(next, { replace: true });
    }
    if (joinClosed || joined || revoked) return;
    void joinNow(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, data, eventId, rawMode, joined, revoked, joinClosed, isRsvpMode]);

  useEffect(() => {
    if (!session || !data || !eventId || !isRsvpMode) return;
    if (data.id !== eventId) return;
    const requested = params.get("rsvp");
    if (requested !== "going" && requested !== "not_going") return;
    if (autoRsvpRef.current) return;
    autoRsvpRef.current = true;
    const next = new URLSearchParams(params);
    next.delete("rsvp");
    setParams(next, { replace: true });
    if (rsvpClosed || joined || revoked) return;
    void saveRsvp(requested);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, data, eventId, joined, revoked, rsvpClosed, isRsvpMode]);

  if (authLoading || isLoading) {
    return (
      <div className="relative">
        <div className="absolute right-4 top-4 z-10 flex items-center gap-1">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
        <FullPageSpinner label={t("events.loadingEvent")} />
      </div>
    );
  }
  if (error) return <ErrorState message={error.message} onRetry={() => void refresh()} />;
  if (!data) {
    return (
      <div className="relative mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4">
        <div className="absolute right-0 top-4 z-10 flex items-center gap-1">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
        <EmptyState title={t("events.notFound")} description={t("events.removed")} />
      </div>
    );
  }

  const statProfile = eventStatProfile(data);
  const statPreview = computeStatDelta(10, statProfile);
  const joinRedirect = `/e/${eventId}/join?join=1`;
  const rsvpRedirect = `/e/${eventId}/rsvp?rsvp=going`;

  return (
    <div className="mx-auto min-h-screen max-w-5xl space-y-6 px-4 py-10">
      <div className="flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
          <Link to={homePath(adventure)} className="text-sm text-muted-foreground underline-offset-4 hover:underline">
            {homeLabel(adventure)}
          </Link>
        </div>
      </div>

      <div className="space-y-2">
        <p className="eyebrow">{data.community.name}</p>
        <h1 className="font-display text-3xl font-semibold tracking-wide">{data.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          {!data.primary_stat && <Badge variant="outline">{t("events.general")}</Badge>}
          {rawMode === "rsvp" && <Badge variant="outline">{t("events.rsvpBadge")}</Badge>}
          {rawMode === "join" && <Badge variant="outline">{t("events.joinBadge")}</Badge>}
          <Badge variant={rsvpClosed ? "muted" : "success"}>
            {rsvpClosed
              ? t("events.closed")
              : notStarted && !isRsvpMode
                ? t("events.notStartedYet")
                : t("events.open")}
          </Badge>
          <Badge variant="muted">
            <Users className="mr-1 h-3 w-3" />{" "}
            {t("events.joinedGoingCount", {
              joined: data.joined_count,
              going: data.going_count,
            })}
          </Badge>
          {data.viewer?.rsvp_status && (
            <Badge variant="muted">
              {t("events.rsvpStatus", {
                status:
                  data.viewer.rsvp_status === "going" ? t("events.going") : t("events.cantGo"),
              })}
            </Badge>
          )}
        </div>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4" /> {formatRange(data.starts_at, data.ends_at)}
          </span>
          {data.location && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> {data.location}
            </span>
          )}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
        <Card>
          <CardContent className="space-y-4 p-5 sm:p-6">
            {data.description && <p className="text-sm leading-relaxed text-muted-foreground">{data.description}</p>}
            <div className="rounded-xl border border-amber-400/30 bg-amber-400/[0.05] p-4">
              <p className="font-display text-lg font-semibold text-amber-800 dark:text-amber-100">
                {isRsvpMode ? t("events.rsvpHeadcount") : t("events.joinEventPoints")}
              </p>
              <p className="mt-1 text-sm text-amber-800/80 dark:text-amber-100/80">
                {isRsvpMode
                  ? t("events.rsvpHeadcountBody")
                  : t("events.joinDetailBody")}
              </p>
            </div>

            {adventure && (
              <div>
                <p className="eyebrow mb-2">{t("events.statGrowthPreview")}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(data.primary_stat
                    ? ([data.primary_stat, data.secondary_stat].filter(Boolean) as string[])
                    : STAT_KEYS
                  ).map((stat) => (
                    <div key={stat} className="surface-muted flex items-center justify-between p-3">
                      <StatChip stat={stat as (typeof STAT_KEYS)[number]} showName />
                      <span className="font-mono text-sm text-amber-700 dark:text-amber-200">
                        +{(statPreview[stat as (typeof STAT_KEYS)[number]] ?? 0).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {data.primary_stat
                    ? data.secondary_stat
                      ? t("events.primarySecondary")
                      : t("events.primaryOnly")
                    : t("events.generalSplit")}
                </p>
              </div>
            )}

            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-amber-600/80 dark:text-amber-300/80" />
              {t("events.rsvpOnlyNote")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-5 sm:p-5">
            {joined ? (
              <div className="space-y-3 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-700 dark:text-emerald-300" />
                <h2 className="font-display text-xl font-semibold">{t("events.youJoined")}</h2>
                <p className="text-sm text-muted-foreground">
                  {t("events.yourBasePoints")}
                </p>
                <Button asChild variant="gold" className="w-full">
                  <Link to={`/events/${data.id}`}>{t("events.openEvent")}</Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link to={homePath(adventure)}>{homeCtaLabel(adventure)}</Link>
                </Button>
              </div>
            ) : revoked ? (
              <div className="space-y-3 text-center">
                <X className="mx-auto h-9 w-9 text-red-700 dark:text-red-300" />
                <h2 className="font-display text-lg font-semibold">{t("events.pointsRemoved")}</h2>
                <p className="text-sm text-muted-foreground">
                  {t("events.revokedBody")}
                  {data.viewer?.attendance_award?.revoked_reason
                    ? ` ${t("events.reason", {
                        reason: data.viewer.attendance_award.revoked_reason,
                      })}`
                    : ""}
                </p>
                <Button disabled className="w-full">
                  {isRsvpMode ? t("events.rsvpUnavailable") : t("events.joiningDisabled")}
                </Button>
              </div>
            ) : isRsvpMode && rsvpClosed ? (
              <div className="space-y-3 text-center">
                <h2 className="font-display text-lg font-semibold">{t("events.rsvpClosed")}</h2>
                <p className="text-sm text-muted-foreground">{t("events.rsvpNoLonger")}</p>
              </div>
            ) : !isRsvpMode && notStarted ? (
              <div className="space-y-3 text-center">
                <h2 className="font-display text-lg font-semibold">{t("events.notStartedYet")}</h2>
                <p className="text-sm text-muted-foreground">{t("events.joinOpensAtStart")}</p>
              </div>
            ) : !isRsvpMode && joinClosed ? (
              <div className="space-y-3 text-center">
                <h2 className="font-display text-lg font-semibold">{t("events.eventIsClosed")}</h2>
                <p className="text-sm text-muted-foreground">{t("events.joinNoLonger")}</p>
              </div>
            ) : isRsvpMode ? (
              session ? (
                <div className="space-y-3">
                  <h2 className="font-display text-lg font-semibold">{t("events.rsvpDetailTitle")}</h2>
                  <p className="text-sm text-muted-foreground">{t("events.headcountNoPoints")}</p>
                  <div className="grid gap-2">
                    <Button
                      variant={data.viewer?.rsvp_status === "going" ? "secondary" : "outline"}
                      disabled={busy !== null}
                      onClick={() => void saveRsvp("going")}
                    >
                      {busy === "going" ? <Spinner /> : <Check className="h-4 w-4" />}
                      {t("events.going")}
                    </Button>
                    <Button
                      variant={data.viewer?.rsvp_status === "not_going" ? "secondary" : "outline"}
                      disabled={busy !== null}
                      onClick={() => void saveRsvp("not_going")}
                    >
                      {busy === "not_going" ? <Spinner /> : <X className="h-4 w-4" />}
                      {t("events.cantGo")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-semibold">{t("events.rsvpDetailTitle")}</h2>
                    <p className="text-sm text-muted-foreground">{t("events.headcountNoPoints")}</p>
                  </div>
                  <AuthPanel
                    order="google-first"
                    guestCollapsed
                    emailCollapsed
                    showDisplayName
                    googleLabel={t("events.rsvpWithGoogle")}
                    guestTriggerLabel={t("events.rsvpWithName")}
                    guestSubmitLabel={t("events.rsvpGoing")}
                    emailSubmitLabel={t("events.rsvpSendLink")}
                    postAuthRedirect={rsvpRedirect}
                    onGuestAuthenticated={() => saveRsvp("going")}
                  />
                </div>
              )
            ) : session ? (
              <div className="space-y-3">
                <h2 className="font-display text-lg font-semibold">{t("events.joinThisEvent")}</h2>
                <p className="text-sm text-muted-foreground">
                  {t("events.joinRecords")}
                </p>
                <Button
                  variant="gold"
                  className="w-full"
                  disabled={busy !== null}
                  onClick={() => void joinNow()}
                >
                  {busy === "join" ? <Spinner /> : <Plus className="h-4 w-4" />}
                  {busy === "join" ? t("events.joining") : t("events.joinEventPoints")}
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-semibold">{t("events.joinEarnPoints")}</h2>
                  <p className="text-sm text-muted-foreground">{t("events.joinAwards")}</p>
                </div>
                <AuthPanel
                  order="google-first"
                  guestCollapsed
                  emailCollapsed
                  showDisplayName
                  googleLabel={t("events.joinWithGoogle")}
                  guestSubmitLabel={t("events.joinEventPlus10")}
                  emailSubmitLabel={t("events.joinAndSendLink")}
                  postAuthRedirect={joinRedirect}
                  onGuestAuthenticated={
                    rawMode === "join" ? undefined : () => joinNow(false)
                  }
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <AppVersion className="block text-center" />
    </div>
  );
}
