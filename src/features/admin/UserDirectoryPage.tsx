import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, RefreshCw, Search, Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, FullPageSpinner, Spinner } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/features/auth/AuthProvider";
import { useAdminUserDirectory } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type {
  AdminUserDirectoryParams,
  AdminUserDirectorySort,
  AdminUserIdentityFilter,
  AppRole,
} from "@/types/db";

const PAGE_SIZE = 25;

const roleLabelKeys: Record<AppRole, "adminUsers.role.member" | "adminUsers.role.organizer" | "adminUsers.role.admin"> = {
  member: "adminUsers.role.member",
  organizer: "adminUsers.role.organizer",
  admin: "adminUsers.role.admin",
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return `${parts[0]![0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="truncate font-medium text-foreground">{value}</p>
    </div>
  );
}

export function UserDirectoryPage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const currentUserId = session?.user.id;
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState<"all" | AppRole>("all");
  const [identity, setIdentity] = useState<AdminUserIdentityFilter>("all");
  const [sort, setSort] = useState<AdminUserDirectorySort>("name");
  const [page, setPage] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, role, identity, sort]);

  const params: AdminUserDirectoryParams = {
    search: debouncedSearch || undefined,
    role: role === "all" ? null : role,
    identity,
    sort,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  };
  const { data, error, isLoading, mutate } = useAdminUserDirectory(params);

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const from = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const to = Math.min((page + 1) * PAGE_SIZE, total);

  const roleOptions: Array<{ value: "all" | AppRole; label: string }> = [
    { value: "all", label: t("adminUsers.roleAll") },
    { value: "member", label: t("adminUsers.role.member") },
    { value: "organizer", label: t("adminUsers.role.organizer") },
    { value: "admin", label: t("adminUsers.role.admin") },
  ];
  const identityOptions: Array<{ value: AdminUserIdentityFilter; label: string }> = [
    { value: "all", label: t("adminUsers.identityAll") },
    { value: "guest", label: t("adminUsers.identity.guest") },
    { value: "permanent", label: t("adminUsers.identity.permanent") },
  ];
  const sortOptions: Array<{ value: AdminUserDirectorySort; label: string }> = [
    { value: "name", label: t("adminUsers.sort.name") },
    { value: "joined", label: t("adminUsers.sort.joined") },
    { value: "points", label: t("adminUsers.sort.points") },
    { value: "last_seen", label: t("adminUsers.sort.lastSeen") },
  ];

  if (isLoading && !data) {
    return <FullPageSpinner label={t("adminUsers.loading")} />;
  }
  if (error) {
    return <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => void mutate()} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("adminUsers.eyebrow")}
        title={t("adminUsers.title")}
        description={t("adminUsers.description")}
        actions={
          <Button variant="outline" size="sm" onClick={() => void mutate()} disabled={isLoading}>
            <RefreshCw className="h-4 w-4" />
            {t("adminUsers.refresh")}
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5 md:col-span-2 xl:col-span-1">
              <Label htmlFor="admin-user-search">{t("adminUsers.searchLabel")}</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="admin-user-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("adminUsers.searchPlaceholder")}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-user-role">{t("adminUsers.roleLabel")}</Label>
              <Select value={role} onValueChange={(value) => setRole(value as "all" | AppRole)}>
                <SelectTrigger id="admin-user-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roleOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-user-identity">{t("adminUsers.identityLabel")}</Label>
              <Select
                value={identity}
                onValueChange={(value) => setIdentity(value as AdminUserIdentityFilter)}
              >
                <SelectTrigger id="admin-user-identity">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {identityOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-user-sort">{t("adminUsers.sortLabel")}</Label>
              <Select value={sort} onValueChange={(value) => setSort(value as AdminUserDirectorySort)}>
                <SelectTrigger id="admin-user-sort">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sortOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              <span>{t("adminUsers.resultCount", { count: total })}</span>
              {rows[0]?.current_season_label && (
                <span>
                  {t("adminUsers.currentSeasonTitle")}: {rows[0].current_season_label}
                </span>
              )}
            </div>
            {isLoading && (
              <span className="flex items-center gap-2">
                <Spinner />
                {t("common.loading")}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title={t("adminUsers.emptyTitle")}
          description={t("adminUsers.emptyBody")}
        />
      ) : (
        <div className="grid gap-2">
          {rows.map((row) => {
            const isSelf = row.id === currentUserId;
            const points = row.positive_points == null ? "—" : String(row.positive_points);
            const rank = row.season_rank == null ? "—" : t("adminUsers.rankValue", { rank: row.season_rank });
            const lastSeen = row.last_sign_in_at ? formatDate(row.last_sign_in_at) : t("adminUsers.never");
            return (
              <Link
                key={row.id}
                to={`/organizer/admin/users/${row.id}`}
                className="surface group flex flex-col gap-3 p-4 transition-colors hover:border-amber-500/40 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border bg-muted/50 font-display text-sm font-semibold uppercase text-muted-foreground">
                    {initials(row.display_name)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium">
                        {row.display_name || t("common.unnamedMember")}
                      </span>
                      <Badge
                        variant={
                          row.role === "admin" ? "default" : row.role === "organizer" ? "success" : "muted"
                        }
                      >
                        {t(roleLabelKeys[row.role])}
                      </Badge>
                      {isSelf && <Badge variant="outline">{t("adminUsers.you")}</Badge>}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {row.email ?? t("adminUsers.guestNoEmail")}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant="muted">
                        {row.is_anonymous ? t("adminUsers.identity.guest") : t("adminUsers.identity.permanent")}
                      </Badge>
                      {row.joined_as_guest && (
                        <Badge variant="outline">{t("adminUsers.joinedAsGuest")}</Badge>
                      )}
                      {row.providers.length > 0 && (
                        <span className="text-[11px] text-muted-foreground">{row.providers.join(" · ")}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="grid shrink-0 grid-cols-2 gap-3 text-xs sm:w-[360px] sm:grid-cols-4">
                  <Metric label={t("adminUsers.points")} value={points} />
                  <Metric label={t("adminUsers.rank")} value={rank} />
                  <Metric label={t("adminUsers.joined")} value={formatDate(row.profile_created_at)} />
                  <Metric label={t("adminUsers.lastSignIn")} value={lastSeen} />
                </div>
                <ChevronRight className="hidden h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground sm:block" />
              </Link>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {total === 0
            ? t("adminUsers.resultCount", { count: 0 })
            : t("adminUsers.showing", { from, to, total })}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage((current) => Math.max(0, current - 1))}
          >
            {t("adminUsers.previous")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={total === 0 || (page + 1) * PAGE_SIZE >= total}
            onClick={() => setPage((current) => current + 1)}
          >
            {t("adminUsers.next")}
          </Button>
        </div>
      </div>
    </div>
  );
}
