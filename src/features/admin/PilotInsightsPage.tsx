import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { BarChart3, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentSeason, usePilotInsights, useSeasons } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PilotInsights } from "@/types/domain";

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 font-display text-2xl font-semibold">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function Panel({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  );
}

function ModeBar({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground">
          {count} · {pct}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-amber-500/80 dark:bg-amber-300/80"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="surface-muted rounded-xl p-3">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-lg font-semibold">{value}</p>
    </div>
  );
}

export function PilotInsightsPage() {
  const { t, i18n } = useTranslation();
  const { data: currentSeason } = useCurrentSeason();
  const { data: seasons } = useSeasons();
  const season = currentSeason ?? seasons?.[0] ?? null;
  const { data, error, isLoading, isValidating, mutate } = usePilotInsights(season?.id);

  const number = (value: number) => new Intl.NumberFormat(i18n.language).format(value);
  const percent = (value: number) => `${value}%`;

  if (!season) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-6 w-6" />}
        title={t("insights.noSeasonTitle")}
        description={t("insights.noSeasonBody")}
      />
    );
  }

  if (isLoading && !data) return <LoadingBlock rows={4} />;
  if (error && !data) return <ErrorState message={error.message} onRetry={() => void mutate()} />;
  if (!data || !data.season) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-6 w-6" />}
        title={t("insights.noSeasonTitle")}
        description={t("insights.noSeasonBody")}
      />
    );
  }

  const insights: PilotInsights = data;
  const seasonInfo = insights.season!;
  const modeTotal = insights.modes.standard + insights.modes.adventure;
  const readRate =
    insights.notifications.delivered > 0
      ? Math.round((insights.notifications.read / insights.notifications.delivered) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("insights.eyebrow")}
        title={t("insights.title")}
        description={t("insights.description")}
        actions={
          <Button variant="outline" size="sm" onClick={() => void mutate()} disabled={isValidating}>
            <RefreshCw className={cn("h-4 w-4", isValidating && "animate-spin")} />
            {t("insights.refresh")}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Badge variant={seasonInfo.status === "active" ? "success" : "muted"}>
          {seasonInfo.status === "active" ? t("common.active") : t("common.completed")}
        </Badge>
        <span>{t("insights.seasonSummary", { label: seasonInfo.label, name: seasonInfo.name })}</span>
        <span>
          {t("insights.seasonDates", {
            start: formatDate(seasonInfo.starts_at),
            end: formatDate(seasonInfo.ends_at),
          })}
        </span>
        <span>{t("insights.generated", { date: formatDateTime(insights.generated_at) })}</span>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">{t("insights.scorecard")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label={t("insights.members")} value={number(insights.totals.profiles)} />
          <StatCard
            label={t("insights.participants")}
            value={number(insights.totals.participants)}
            hint={t("insights.staffNote")}
          />
          <StatCard
            label={t("insights.participationRate")}
            value={percent(insights.totals.participation_rate)}
          />
          <StatCard
            label={t("insights.latestWeeklyActive")}
            value={number(insights.latest_weekly_active?.active_members ?? 0)}
            hint={insights.latest_weekly_active?.partial ? t("insights.partialWeek") : undefined}
          />
          <StatCard
            label={t("insights.d7")}
            value={percent(insights.retention.d7.rate)}
            hint={t("insights.eligible", {
              returned: number(insights.retention.d7.returned),
              eligible: number(insights.retention.d7.eligible),
            })}
          />
          <StatCard
            label={t("insights.d14")}
            value={percent(insights.retention.d14.rate)}
            hint={t("insights.eligible", {
              returned: number(insights.retention.d14.returned),
              eligible: number(insights.retention.d14.eligible),
            })}
          />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t("insights.modeSplit")}>
          <div className="space-y-4">
            <ModeBar
              label={t("insights.standard")}
              count={insights.modes.standard}
              total={modeTotal}
            />
            <ModeBar
              label={t("insights.adventure")}
              count={insights.modes.adventure}
              total={modeTotal}
            />
            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                label={t("insights.toggledToAdventure")}
                value={number(insights.modes.toggled_to_adventure)}
              />
              <MiniStat
                label={t("insights.toggledToStandard")}
                value={number(insights.modes.toggled_to_standard)}
              />
            </div>
            <p className="text-xs text-muted-foreground">{t("insights.modeCurrentNote")}</p>
          </div>
        </Panel>

        <Panel title={t("insights.notificationsTitle")}>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <MiniStat label={t("insights.delivered")} value={number(insights.notifications.delivered)} />
              <MiniStat label={t("insights.read")} value={number(insights.notifications.read)} />
              <MiniStat label={t("insights.clicked")} value={number(insights.notifications.clicked)} />
            </div>
            <p className="text-xs text-muted-foreground">
              {t("insights.readRate")}: {percent(readRate)}
            </p>
            {insights.notifications.by_kind.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("insights.noNotifications")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="py-1 pr-3 font-medium">{t("insights.topKinds")}</th>
                      <th className="py-1 pr-3 font-medium">{t("insights.delivered")}</th>
                      <th className="py-1 pr-3 font-medium">{t("insights.read")}</th>
                      <th className="py-1 font-medium">{t("insights.clicked")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {insights.notifications.by_kind.map((row) => (
                      <tr key={row.kind} className="border-t border-border/60">
                        <td className="py-1.5 pr-3">{row.kind}</td>
                        <td className="py-1.5 pr-3">{number(row.delivered)}</td>
                        <td className="py-1.5 pr-3">{number(row.read)}</td>
                        <td className="py-1.5">{number(row.clicked)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Panel>
      </div>

      <Panel title={t("insights.weeklyTitle")}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="py-2 pr-3 font-medium">{t("insights.week")}</th>
                <th className="py-2 pr-3 font-medium">{t("insights.activeMembers")}</th>
                <th className="py-2 pr-3 font-medium">{t("insights.joinedMembers")}</th>
                <th className="py-2 font-medium">{t("insights.appOpens")}</th>
              </tr>
            </thead>
            <tbody>
              {insights.weekly.map((row) => (
                <tr key={row.week_start} className="border-t border-border/60">
                  <td className="py-2 pr-3">{formatDate(`${row.week_start}T00:00:00`)}</td>
                  <td className="py-2 pr-3">{number(row.active_members)}</td>
                  <td className="py-2 pr-3">{number(row.joined_members)}</td>
                  <td className="py-2">{number(row.app_opens)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t("insights.retentionTitle")}>
          {insights.retention.cohorts.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("insights.noRetention")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3 font-medium">{t("insights.cohortWeek")}</th>
                    <th className="py-2 pr-3 font-medium">{t("insights.cohortSize")}</th>
                    <th className="py-2 pr-3 font-medium">{t("insights.week1")}</th>
                    <th className="py-2 pr-3 font-medium">{t("insights.week2")}</th>
                    <th className="py-2 font-medium">{t("insights.week4")}</th>
                  </tr>
                </thead>
                <tbody>
                  {insights.retention.cohorts.map((row) => (
                    <tr key={row.cohort_week} className="border-t border-border/60">
                      <td className="py-2 pr-3">{formatDate(`${row.cohort_week}T00:00:00`)}</td>
                      <td className="py-2 pr-3">{number(row.cohort_size)}</td>
                      <td className="py-2 pr-3">{number(row.week_1)}</td>
                      <td className="py-2 pr-3">{number(row.week_2)}</td>
                      <td className="py-2">{number(row.week_4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title={t("insights.progressionTitle")}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <MiniStat
              label={t("insights.titlesAwarded")}
              value={number(insights.progression.titles_awarded)}
            />
            <MiniStat
              label={t("insights.titlesRead")}
              value={number(insights.progression.titles_read)}
            />
            <MiniStat label={t("insights.levelUps")} value={number(insights.progression.level_ups)} />
            <MiniStat label={t("insights.stageUps")} value={number(insights.progression.stage_ups)} />
            <MiniStat
              label={t("insights.celebrationsAcknowledged")}
              value={number(insights.progression.celebrations_acknowledged)}
            />
          </div>
        </Panel>
      </div>

      <Panel title={t("insights.eventFunnelTitle")}>
        {insights.event_rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("insights.noEvents")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">{t("insights.event")}</th>
                  <th className="py-2 pr-3 font-medium">{t("insights.viewed")}</th>
                  <th className="py-2 pr-3 font-medium">{t("insights.rsvp")}</th>
                  <th className="py-2 pr-3 font-medium">{t("insights.joined")}</th>
                  <th className="py-2 font-medium">{t("insights.status")}</th>
                </tr>
              </thead>
              <tbody>
                {insights.event_rows.map((row) => (
                  <tr key={row.event_id} className="border-t border-border/60">
                    <td className="py-2 pr-3">
                      <span className="block font-medium">{row.title}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(row.starts_at)}</span>
                    </td>
                    <td className="py-2 pr-3">{number(row.viewed)}</td>
                    <td className="py-2 pr-3">{number(row.rsvp)}</td>
                    <td className="py-2 pr-3">{number(row.joined)}</td>
                    <td className="py-2">
                      <Badge variant={row.status === "completed" ? "muted" : "success"}>
                        {row.status === "completed" ? t("common.completed") : t("common.active")}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={t("insights.featuresTitle")}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <MiniStat
            label={t("insights.leaderboardViews")}
            value={number(insights.features.leaderboard_views)}
          />
          <MiniStat
            label={t("insights.whatsNewViews")}
            value={number(insights.features.whats_new_views)}
          />
          <MiniStat
            label={t("insights.whatsNewViewers")}
            value={number(insights.features.whats_new_viewers)}
          />
          <MiniStat
            label={t("insights.retiredCardViews")}
            value={number(insights.features.retired_card_views)}
          />
        </div>
        <div className="mt-4 space-y-2">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {t("insights.shareChannels")}
          </p>
          {insights.shares.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("insights.noShares")}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {insights.shares.map((row) => (
                <Badge key={row.channel} variant="outline">
                  {row.channel} · {number(row.count)}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </Panel>

      <div className="rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">{t("insights.privacyTitle")}</p>
        <p className="mt-1">{t("insights.privacyBody")}</p>
      </div>
    </div>
  );
}
