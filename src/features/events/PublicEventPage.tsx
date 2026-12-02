import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CalendarDays, Check, CheckCircle2, MapPin, Plus, Sparkles, Users, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthProvider";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";
import { GuestJoinForm } from "@/features/auth/GuestJoinForm";
import { MagicLinkForm } from "@/features/auth/MagicLinkForm";
import { Logo } from "@/components/Logo";
import { StatChip } from "@/components/StatChip";
import { EmptyState, ErrorState, FullPageSpinner, Spinner } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { invalidateAll, joinEvent, rsvpEvent, usePublicEvent, useSettings } from "@/lib/api";
import { formatRange } from "@/lib/format";
import { GENERAL_STAT_PROFILE, STAT_KEYS, computeStatDelta } from "@/lib/scoring";
import { celebrateAchievement } from "@/stores/achievementCelebration";
import type { RsvpStatus } from "@/types/db";

export function PublicEventPage() {
  const { eventId, mode: rawMode } = useParams();
  const { session, profile } = useAuth();
  const { data: settings } = useSettings();
  const { data, error, isLoading, mutate: refresh } = usePublicEvent(eventId);
  const [params, setParams] = useSearchParams();
  const [busy, setBusy] = useState<"join" | RsvpStatus | null>(null);
  const autoJoinRef = useRef(false);
  const autoRsvpRef = useRef(false);
  const adventure = profile ? profile.adventure_mode : (settings?.adventure_mode_default ?? false);
  const isRsvpMode = rawMode === "rsvp";

  const viewer = data?.viewer ?? null;
  const joined = viewer?.attendance_status === "attended" && !viewer?.attendance_award?.revoked_at;
  const revoked = Boolean(viewer?.attendance_award?.revoked_at);
  const closed = data ? !data.joinable : false;

  async function joinNow(showToast = true) {
    if (!eventId) return;
    setBusy("join");
    try {
      const result = await joinEvent(eventId);
      if (result.revoked) {
        toast.error("An organizer removed your points for this event");
      } else if (result.already_joined) {
        if (showToast) toast.info("You already joined this event");
      } else {
        celebrateAchievement({
          eventTitle: data?.title ?? "this event",
          points: result.points,
          levelUp: result.level_up,
          level: result.character.level,
        });
      }
      await Promise.all([refresh(), invalidateAll()]);
    } catch (cause) {
      toast.error("Could not join the event", {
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
      toast.success(status === "going" ? "RSVP saved: going" : "RSVP saved: can't go");
      await refresh();
    } catch (cause) {
      toast.error("Could not save RSVP", {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    if (!session || !data || !eventId || isRsvpMode) return;
    if (params.get("join") !== "1") return;
    if (autoJoinRef.current) return;
    if (closed || joined || revoked) {
      const next = new URLSearchParams(params);
      next.delete("join");
      setParams(next, { replace: true });
      return;
    }
    autoJoinRef.current = true;
    const next = new URLSearchParams(params);
    next.delete("join");
    setParams(next, { replace: true });
    void joinNow(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, data, eventId, joined, revoked, closed, isRsvpMode]);

  useEffect(() => {
    if (!session || !data || !eventId || !isRsvpMode) return;
    const requested = params.get("rsvp");
    if (requested !== "going" && requested !== "not_going") return;
    if (autoRsvpRef.current) return;
    autoRsvpRef.current = true;
    const next = new URLSearchParams(params);
    next.delete("rsvp");
    setParams(next, { replace: true });
    if (closed || joined || revoked) return;
    void saveRsvp(requested);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, data, eventId, joined, revoked, closed, isRsvpMode]);

  if (isLoading) return <FullPageSpinner label="Loading event" />;
  if (error) return <ErrorState message={error.message} onRetry={() => void refresh()} />;
  if (!data) {
    return (
      <div className="mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4">
        <EmptyState title="Event not found" description="This event may have been removed." />
      </div>
    );
  }

  const type = data.event_type;
  const statProfile = type
    ? { primary: type.primary_stat, secondary: type.secondary_stat, secondary_share: type.secondary_share }
    : GENERAL_STAT_PROFILE;
  const statPreview = computeStatDelta(10, statProfile);
  const joinRedirect = `/e/${eventId}/join?join=1`;
  const rsvpRedirect = `/e/${eventId}/rsvp?rsvp=going`;

  return (
    <div className="mx-auto min-h-screen max-w-5xl space-y-6 px-4 py-10">
      <div className="flex items-center justify-between">
        <Logo />
        <Link to="/leaderboard" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
          Leaderboard
        </Link>
      </div>

      <div className="space-y-2">
        <p className="eyebrow">{data.community.name}</p>
        <h1 className="font-display text-3xl font-semibold tracking-wide">{data.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{type?.name ?? "General"}</Badge>
          {rawMode === "rsvp" && <Badge variant="outline">RSVP</Badge>}
          {rawMode === "join" && <Badge variant="outline">Join</Badge>}
          <Badge variant={closed ? "muted" : "success"}>{closed ? "Closed" : "Open"}</Badge>
          <Badge variant="muted">
            <Users className="mr-1 h-3 w-3" /> {data.joined_count} joined · {data.going_count} going
          </Badge>
          {data.viewer?.rsvp_status && (
            <Badge variant="muted">
              RSVP: {data.viewer.rsvp_status === "going" ? "Going" : "Can't go"}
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
            <div className="rounded-xl border border-amber-300/20 bg-amber-400/[0.05] p-4">
              <p className="font-display text-lg font-semibold text-amber-100">
                {isRsvpMode ? "RSVP · headcount only" : "Join event · +10 points"}
              </p>
              <p className="mt-1 text-sm text-amber-100/80">
                {isRsvpMode
                  ? "RSVP tells the organizer who is coming. It never changes points; the join link unlocks when the event starts."
                  : "Base participation is 10 points. Organizers may add up to two optional titles worth 1–3 points each."}
              </p>
            </div>

            {adventure && (
              <div>
                <p className="eyebrow mb-2">Stat growth preview</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(type
                    ? ([type.primary_stat, type.secondary_stat].filter(Boolean) as string[])
                    : STAT_KEYS
                  ).map((stat) => (
                    <div key={stat} className="surface-muted flex items-center justify-between p-3">
                      <StatChip stat={stat as (typeof STAT_KEYS)[number]} showName />
                      <span className="font-mono text-sm text-amber-200">
                        +{(statPreview[stat as (typeof STAT_KEYS)[number]] ?? 0).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {type
                    ? type.secondary_stat
                      ? `Primary ${100 - type.secondary_share}% · secondary ${type.secondary_share}%.`
                      : "Primary 100%."
                    : "General events split growth evenly across all four stats."}
                </p>
              </div>
            )}

            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-amber-300/80" />
              RSVP is only a headcount. Joining is what awards points.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-5">
            {joined ? (
              <div className="space-y-3 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-300" />
                <h2 className="font-display text-xl font-semibold">You joined</h2>
                <p className="text-sm text-muted-foreground">
                  Your base 10 points are recorded. Organizer titles may appear later.
                </p>
                <Button asChild variant="gold" className="w-full">
                  <Link to={`/events/${data.id}`}>Open the event</Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link to="/leaderboard">See the leaderboard</Link>
                </Button>
              </div>
            ) : revoked ? (
              <div className="space-y-3 text-center">
                <X className="mx-auto h-9 w-9 text-red-300" />
                <h2 className="font-display text-lg font-semibold">Points removed</h2>
                <p className="text-sm text-muted-foreground">
                  An organizer removed your points for this event.
                  {data.viewer?.attendance_award?.revoked_reason
                    ? ` Reason: ${data.viewer.attendance_award.revoked_reason}`
                    : ""}
                </p>
                <Button disabled className="w-full">
                  {isRsvpMode ? "RSVP unavailable" : "Joining disabled"}
                </Button>
              </div>
            ) : closed ? (
              <div className="space-y-3 text-center">
                <h2 className="font-display text-lg font-semibold">
                  {isRsvpMode ? "RSVP is closed" : "This event is closed"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {isRsvpMode ? "RSVP is no longer available." : "Joining is no longer available."}
                </p>
              </div>
            ) : isRsvpMode ? (
              session ? (
                <div className="space-y-3">
                  <h2 className="font-display text-lg font-semibold">RSVP for this event</h2>
                  <p className="text-sm text-muted-foreground">
                    This records a headcount only. The join link unlocks when the event starts.
                  </p>
                  <div className="grid gap-2">
                    <Button
                      variant={data.viewer?.rsvp_status === "going" ? "secondary" : "outline"}
                      disabled={busy !== null}
                      onClick={() => void saveRsvp("going")}
                    >
                      {busy === "going" ? <Spinner /> : <Check className="h-4 w-4" />}
                      Going
                    </Button>
                    <Button
                      variant={data.viewer?.rsvp_status === "not_going" ? "secondary" : "outline"}
                      disabled={busy !== null}
                      onClick={() => void saveRsvp("not_going")}
                    >
                      {busy === "not_going" ? <Spinner /> : <X className="h-4 w-4" />}
                      Can&apos;t go
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    RSVPs never change points. Only joining the event awards the base 10 points.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-semibold">RSVP for this event</h2>
                    <p className="text-sm text-muted-foreground">
                      Use a name, Google, or an email link. RSVP is a headcount only and never
                      awards points.
                    </p>
                  </div>
                  <Tabs defaultValue="guest">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="guest">Name</TabsTrigger>
                      <TabsTrigger value="google">Google</TabsTrigger>
                      <TabsTrigger value="email">Email</TabsTrigger>
                    </TabsList>
                    <TabsContent value="guest" className="pt-3">
                      <GuestJoinForm
                        submitLabel="RSVP going"
                        onAuthenticated={() => saveRsvp("going")}
                      />
                    </TabsContent>
                    <TabsContent value="google" className="space-y-3 pt-3">
                      <GoogleSignInButton label="RSVP with Google" postAuthRedirect={rsvpRedirect} />
                    </TabsContent>
                    <TabsContent value="email" className="space-y-3 pt-3">
                      <MagicLinkForm submitLabel="RSVP and send link" postAuthRedirect={rsvpRedirect} />
                    </TabsContent>
                  </Tabs>
                </div>
              )
            ) : session ? (
              <div className="space-y-3">
                <h2 className="font-display text-lg font-semibold">Join this event</h2>
                <p className="text-sm text-muted-foreground">
                  One tap records your participation and awards the base points.
                </p>
                <Button
                  variant="gold"
                  className="w-full"
                  disabled={busy !== null}
                  onClick={() => void joinNow()}
                >
                  {busy === "join" ? <Spinner /> : <Plus className="h-4 w-4" />}
                  Join event · +10 points
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-semibold">Join to earn points</h2>
                  <p className="text-sm text-muted-foreground">
                    Use a name, Google, or an email link. Joining awards 10 points immediately.
                  </p>
                </div>
                <Tabs defaultValue="guest">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="guest">Name</TabsTrigger>
                    <TabsTrigger value="google">Google</TabsTrigger>
                    <TabsTrigger value="email">Email</TabsTrigger>
                  </TabsList>
                  <TabsContent value="guest" className="pt-3">
                    <GuestJoinForm
                      submitLabel="Join event · +10"
                      onAuthenticated={() => joinNow(false)}
                    />
                  </TabsContent>
                  <TabsContent value="google" className="space-y-3 pt-3">
                    <GoogleSignInButton label="Join with Google" postAuthRedirect={joinRedirect} />
                  </TabsContent>
                  <TabsContent value="email" className="space-y-3 pt-3">
                    <MagicLinkForm submitLabel="Join and send link" postAuthRedirect={joinRedirect} />
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
