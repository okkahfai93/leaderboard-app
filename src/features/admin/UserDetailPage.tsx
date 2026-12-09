import { type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  History,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Trophy,
  UserRound,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, FullPageSpinner } from "@/components/States";
import { Avatar } from "@/features/profile/Avatar";
import { MemberEditCard } from "@/features/admin/MemberEditCard";
import { MemberDeleteCard } from "@/features/admin/MemberDeleteCard";
import { FeedbackImages } from "@/features/feedback/FeedbackImages";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAdminUserDetail } from "@/lib/api";
import { localizedTitleName, statName, stageName, titleKindLabel } from "@/i18n/catalog";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { STAT_KEYS } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import type {
  AttendanceStatus,
  AwardSource,
  AppRole,
  RsvpStatus,
  SeasonStatus,
} from "@/types/db";

const roleLabelKeys: Record<AppRole, "adminUsers.role.member" | "adminUsers.role.organizer" | "adminUsers.role.admin"> = {
  member: "adminUsers.role.member",
  organizer: "adminUsers.role.organizer",
  admin: "adminUsers.role.admin",
};

const rsvpLabelKeys: Record<RsvpStatus, "adminUsers.rsvpStatus.going" | "adminUsers.rsvpStatus.notGoing"> = {
  going: "adminUsers.rsvpStatus.going",
  not_going: "adminUsers.rsvpStatus.notGoing",
};

const attendanceLabelKeys: Record<
  AttendanceStatus,
  "adminUsers.attendanceStatus.registered" | "adminUsers.attendanceStatus.attended" | "adminUsers.attendanceStatus.noShow"
> = {
  registered: "adminUsers.attendanceStatus.registered",
  attended: "adminUsers.attendanceStatus.attended",
  no_show: "adminUsers.attendanceStatus.noShow",
};

const seasonStatusLabelKeys: Record<SeasonStatus, "adminUsers.seasonStatus.active" | "adminUsers.seasonStatus.completed"> = {
  active: "adminUsers.seasonStatus.active",
  completed: "adminUsers.seasonStatus.completed",
};

const sourceLabelKeys: Record<AwardSource, "adminUsers.source.attendance" | "adminUsers.source.title" | "adminUsers.source.auto"> = {
  attendance: "adminUsers.source.attendance",
  title: "adminUsers.source.title",
  auto: "adminUsers.source.auto",
};

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="truncate font-medium text-foreground">{value}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[170px_1fr] sm:items-start sm:gap-3">
      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm">{value}</dd>
    </div>
  );
}

function SectionCard({
  title,
  icon,
  children,
  className,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function EmptySection({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

export function UserDetailPage() {
  const { t } = useTranslation();
  const { profileId } = useParams<{ profileId: string }>();
  const { data, error, isLoading, mutate } = useAdminUserDetail(profileId);

  if (isLoading && !data) {
    return <FullPageSpinner label={t("adminUsers.loading")} />;
  }
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void mutate()}
      />
    );
  }
  if (!data) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
          <Link to="/organizer/admin/users">
            <ArrowLeft className="h-4 w-4" />
            {t("adminUsers.back")}
          </Link>
        </Button>
        <EmptyState
          icon={<UserRound className="h-6 w-6" />}
          title={t("adminUsers.notFoundTitle")}
          description={t("adminUsers.notFoundBody")}
        />
      </div>
    );
  }

  const { profile, identity, current_season: currentSeason, season_history, titles, event_history, awards, feedback, recent_audit } = data;
  const displayName = profile.display_name || t("common.unnamedMember");
  const season = currentSeason.season;
  const character = currentSeason.character;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
          <Link to="/organizer/admin/users">
            <ArrowLeft className="h-4 w-4" />
            {t("adminUsers.back")}
          </Link>
        </Button>
        <PageHeader
          eyebrow={t("adminUsers.detailEyebrow")}
          title={displayName}
          description={`${t(roleLabelKeys[profile.role])} · ${identity.email ?? t("adminUsers.guestNoEmail")}`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => void mutate()} disabled={isLoading}>
                <RefreshCw className="h-4 w-4" />
                {t("adminUsers.refresh")}
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to={`/profile/${profile.id}`}>
                  {t("adminUsers.openPublicProfile")}
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          }
        />
      </div>

      <MemberEditCard profile={profile} identity={identity} onUpdated={() => void mutate()} />

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title={t("adminUsers.identityTitle")} icon={<ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-300" />}>
          <dl className="space-y-3">
            <DetailRow label={t("adminUsers.emailLabel")} value={identity.email ?? t("adminUsers.guestNoEmail")} />
            <DetailRow
              label={t("common.status")}
              value={
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={identity.is_anonymous ? "muted" : "success"}>
                    {identity.is_anonymous ? t("adminUsers.identity.guest") : t("adminUsers.identity.permanent")}
                  </Badge>
                  {profile.joined_as_guest && (
                    <Badge variant="outline">{t("adminUsers.joinedAsGuest")}</Badge>
                  )}
                </div>
              }
            />
            <DetailRow
              label={t("adminUsers.emailStatus")}
              value={identity.email_confirmed_at ? formatDateTime(identity.email_confirmed_at) : t("adminUsers.emailUnconfirmed")}
            />
            <DetailRow
              label={t("adminUsers.providers")}
              value={
                identity.providers.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {identity.providers.map((provider) => (
                      <Badge key={provider} variant="outline" className="capitalize">
                        {provider}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  t("adminUsers.providersNone")
                )
              }
            />
            <DetailRow
              label={t("adminUsers.accountCreated")}
              value={identity.account_created_at ? formatDateTime(identity.account_created_at) : "—"}
            />
            <DetailRow
              label={t("adminUsers.lastSignIn")}
              value={identity.last_sign_in_at ? formatDateTime(identity.last_sign_in_at) : t("adminUsers.never")}
            />
            <DetailRow label={t("adminUsers.profileCreated")} value={formatDateTime(profile.created_at)} />
            <DetailRow label={t("adminUsers.profileUpdated")} value={formatDateTime(profile.updated_at)} />
          </dl>
        </SectionCard>

        <SectionCard
          title={t("adminUsers.currentSeasonTitle")}
          icon={<CalendarClock className="h-4 w-4 text-amber-600 dark:text-amber-300" />}
        >
          {season ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-display text-lg font-semibold">{season.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {season.label} ·{" "}
                    {t("adminUsers.seasonWindow", {
                      start: formatDate(season.starts_at),
                      end: formatDate(season.ends_at),
                    })}
                  </p>
                </div>
                <Badge variant={season.status === "active" ? "success" : "muted"}>
                  {t(seasonStatusLabelKeys[season.status])}
                </Badge>
              </div>

              {character ? (
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="h-28 w-24 shrink-0 self-center sm:self-start">
                    <Avatar
                      seed={character.avatar_seed}
                      stage={character.stage}
                      stats={character.stat_totals}
                      label={displayName}
                    />
                  </div>
                  <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
                    <Metric label={t("adminUsers.points")} value={formatNumber(character.positive_points)} />
                    <Metric label={t("adminUsers.level")} value={String(character.level)} />
                    <Metric label={t("adminUsers.stage")} value={stageName(character.stage)} />
                    <Metric
                      label={t("adminUsers.rank")}
                      value={
                        currentSeason.rank == null
                          ? "—"
                          : t("adminUsers.rankValue", { rank: currentSeason.rank })
                      }
                    />
                    <Metric label={t("adminUsers.attendedEvents")} value={String(currentSeason.attended_events)} />
                    <Metric
                      label={t("common.status")}
                      value={character.status === "active" ? t("common.active") : t("common.retired")}
                    />
                  </div>
                </div>
              ) : (
                <EmptySection>{t("adminUsers.noCharacter")}</EmptySection>
              )}

              {character && (
                <div>
                  <p className="mb-2 text-[11px] uppercase tracking-wide text-muted-foreground">
                    {t("adminUsers.statTotals")}
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {STAT_KEYS.map((stat) => (
                      <div key={stat} className="rounded-xl border border-border/70 bg-muted/40 px-3 py-2">
                        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                          {statName(stat)}
                        </p>
                        <p className="font-display text-lg font-semibold">
                          {formatNumber(character.stat_totals[stat] ?? 0)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              icon={<CalendarClock className="h-6 w-6" />}
              title={t("adminUsers.noSeasonTitle")}
              description={t("adminUsers.noSeasonBody")}
            />
          )}
        </SectionCard>
      </div>

      <SectionCard title={t("adminUsers.seasonHistoryTitle")} icon={<History className="h-4 w-4 text-amber-600 dark:text-amber-300" />}>
        {season_history.length === 0 ? (
          <EmptySection>{t("adminUsers.seasonHistoryEmpty")}</EmptySection>
        ) : (
          <div className="space-y-2">
            {season_history.map((row) => (
              <div key={row.character_id} className="rounded-xl border border-border/70 bg-muted/30 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{row.season_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.season_label} · {formatDate(row.starts_at)} – {formatDate(row.ends_at)}
                    </p>
                  </div>
                  <Badge variant={row.season_status === "active" ? "success" : "muted"}>
                    {t(seasonStatusLabelKeys[row.season_status])}
                  </Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
                  <Metric label={t("adminUsers.points")} value={formatNumber(row.positive_points)} />
                  <Metric
                    label={t("adminUsers.pointsFinal")}
                    value={row.points_final == null ? "—" : formatNumber(row.points_final)}
                  />
                  <Metric
                    label={t("adminUsers.rankFinal")}
                    value={row.rank_final == null ? "—" : t("adminUsers.rankValue", { rank: row.rank_final })}
                  />
                  <Metric label={t("adminUsers.level")} value={String(row.level)} />
                  <Metric label={t("adminUsers.stage")} value={stageName(row.stage)} />
                  <Metric
                    label={t("adminUsers.retiredAt")}
                    value={row.retired_at ? formatDate(row.retired_at) : "—"}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title={t("adminUsers.titlesTitle")} icon={<Trophy className="h-4 w-4 text-amber-600 dark:text-amber-300" />}>
          {titles.length === 0 ? (
            <EmptySection>{t("adminUsers.titlesEmpty")}</EmptySection>
          ) : (
            <div className="space-y-2">
              {titles.map((row) => (
                <div key={row.profile_title_id} className="rounded-xl border border-border/70 bg-muted/30 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{localizedTitleName(row)}</p>
                      <p className="text-xs text-muted-foreground">
                        {row.season_label}
                        {row.event_id && (
                          <>
                            {" · "}
                            <Link to={`/events/${row.event_id}`} className="underline-offset-4 hover:underline">
                              {row.event_title ?? t("adminUsers.deletedReference")}
                            </Link>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{titleKindLabel(row.kind)}</Badge>
                      <span className="text-xs text-muted-foreground">+{row.bonus_points}</span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {formatDateTime(row.awarded_at)}
                    {row.awarded_by_name ? ` · ${t("adminUsers.awardedBy")}: ${row.awarded_by_name}` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title={t("adminUsers.eventHistoryTitle")} icon={<CalendarClock className="h-4 w-4 text-amber-600 dark:text-amber-300" />}>
          {event_history.length === 0 ? (
            <EmptySection>{t("adminUsers.eventHistoryEmpty")}</EmptySection>
          ) : (
            <div className="space-y-2">
              {event_history.map((row) => (
                <div key={row.event_id} className="rounded-xl border border-border/70 bg-muted/30 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      to={`/events/${row.event_id}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {row.event_title}
                    </Link>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge
                        variant={
                          row.attendance_status === "attended"
                            ? "success"
                            : row.attendance_status === "no_show"
                              ? "destructive"
                              : "muted"
                        }
                      >
                        {t(attendanceLabelKeys[row.attendance_status])}
                      </Badge>
                      {row.rsvp_status && (
                        <Badge variant="outline">{t(rsvpLabelKeys[row.rsvp_status])}</Badge>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {row.season_label} · {formatDateTime(row.starts_at)} · {t("adminUsers.joined")}{" "}
                    {formatDate(row.joined_at)}
                  </p>
                </div>
              ))}
              {event_history.length >= 100 && (
                <p className="text-xs text-muted-foreground">
                  {t("adminUsers.latestEvents", { count: 100 })}
                </p>
              )}
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard title={t("adminUsers.awardsTitle")} icon={<Trophy className="h-4 w-4 text-amber-600 dark:text-amber-300" />}>
        {awards.length === 0 ? (
          <EmptySection>{t("adminUsers.awardsEmpty")}</EmptySection>
        ) : (
          <div className="space-y-2">
            {awards.map((row) => (
              <div
                key={row.award_id}
                className={cn(
                  "rounded-xl border border-border/70 p-3",
                  row.revoked_at ? "bg-destructive/5" : "bg-muted/30",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={row.revoked_at ? "destructive" : "outline"}>
                      {t(sourceLabelKeys[row.source])}
                    </Badge>
                    <span className="font-display text-lg font-semibold">
                      {row.points > 0 ? `+${row.points}` : row.points}
                    </span>
                  </div>
                  {row.revoked_at && <Badge variant="destructive">{t("adminUsers.revoked")}</Badge>}
                </div>
                <p className="mt-1 text-sm">
                  {row.event_id ? (
                    <Link to={`/events/${row.event_id}`} className="underline-offset-4 hover:underline">
                      {row.event_title ?? t("adminUsers.deletedReference")}
                    </Link>
                  ) : (
                    (row.title_name ?? t("adminUsers.deletedReference"))
                  )}
                  {row.title_name && row.event_id && (
                    <span className="text-muted-foreground"> · {row.title_name}</span>
                  )}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDateTime(row.created_at)}
                  {row.awarded_by_name ? ` · ${t("adminUsers.awardedBy")}: ${row.awarded_by_name}` : ""}
                </p>
                {row.revoked_reason && (
                  <p className="mt-1 text-xs text-red-700 dark:text-red-300">
                    {t("adminUsers.revokedReason", { reason: row.revoked_reason })}
                  </p>
                )}
              </div>
            ))}
            {awards.length >= 100 && (
              <p className="text-xs text-muted-foreground">{t("adminUsers.latestAwards", { count: 100 })}</p>
            )}
          </div>
        )}
      </SectionCard>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title={t("adminUsers.feedbackTitle")} icon={<MessageSquare className="h-4 w-4 text-amber-600 dark:text-amber-300" />}>
          {feedback.length === 0 ? (
            <EmptySection>{t("adminUsers.feedbackEmpty")}</EmptySection>
          ) : (
            <div className="space-y-2">
              {feedback.map((row) => (
                <div key={row.id} className="rounded-xl border border-border/70 bg-muted/30 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={row.resolved_at ? "muted" : "success"}>
                      {row.resolved_at ? t("feedback.resolvedBadge") : t("feedback.openBadge")}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(row.created_at)}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm">{row.message}</p>
                  <FeedbackImages paths={row.image_paths} compact />
                  {row.contact_email && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      {t("feedback.contactEmailShort")}:{" "}
                      <a
                        className="underline-offset-4 hover:underline"
                        href={`mailto:${row.contact_email}`}
                      >
                        {row.contact_email}
                      </a>
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    {row.page_path ? `${t("adminUsers.pagePath")}: ${row.page_path}` : ""}
                  </p>
                  {row.resolved_at && (
                    <div className="mt-2 space-y-1 rounded-lg border border-border/60 bg-background/40 p-2">
                      <p className="text-xs text-muted-foreground">
                        {t("feedback.resolvedByAt", {
                          name: row.resolver_name ?? t("feedback.unknownResolver"),
                          date: formatDateTime(row.resolved_at),
                        })}
                      </p>
                      {row.resolution_note && (
                        <p className="whitespace-pre-wrap text-sm">{row.resolution_note}</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {feedback.length >= 50 && (
                <p className="text-xs text-muted-foreground">{t("adminUsers.latestFeedback", { count: 50 })}</p>
              )}
            </div>
          )}
        </SectionCard>

        <SectionCard title={t("adminUsers.auditTitle")} icon={<History className="h-4 w-4 text-amber-600 dark:text-amber-300" />}>
          {recent_audit.length === 0 ? (
            <EmptySection>{t("adminUsers.auditEmpty")}</EmptySection>
          ) : (
            <div className="space-y-2">
              {recent_audit.map((row) => {
                const rowMetadata =
                  row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
                    ? row.metadata
                    : null;
                return (
                  <div key={row.id} className="rounded-xl border border-border/70 bg-muted/30 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">{row.action}</p>
                      <span className="text-xs text-muted-foreground">{formatDateTime(row.created_at)}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t("adminUsers.entity")}: {row.entity_type}
                      {row.entity_id ? ` · ${row.entity_id}` : ""}
                      {row.actor_name ? ` · ${t("adminUsers.actor")}: ${row.actor_name}` : ""}
                    </p>
                    {rowMetadata && Object.keys(rowMetadata).length > 0 && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs text-muted-foreground">
                          {t("adminUsers.auditMetadata")}
                        </summary>
                        <pre className="mt-1 overflow-auto rounded-lg bg-muted/60 p-2 text-[11px]">
                          {JSON.stringify(rowMetadata, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                );
              })}
              {recent_audit.length >= 25 && (
                <p className="text-xs text-muted-foreground">{t("adminUsers.latestAudit", { count: 25 })}</p>
              )}
            </div>
          )}
        </SectionCard>
      </div>

      <MemberDeleteCard profile={profile} identity={identity} />
    </div>
  );
}
