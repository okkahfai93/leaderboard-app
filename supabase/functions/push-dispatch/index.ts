import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { buildPushCopy, buildPushUrl, type PushKind } from "./messages.ts";

type NotificationRow = {
  id: string;
  profile_id: string;
  kind: string;
  season_id: string | null;
  dedupe_key: string;
  payload: unknown;
};

const PUSH_KINDS = new Set<PushKind>(["event_reminder", "season_started", "season_ended"]);

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function env(name: string): string {
  return (Deno.env.get(name) ?? "").trim();
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  const expectedToken = env("PUSH_DISPATCH_TOKEN");
  if (!expectedToken || req.headers.get("x-push-dispatch-token") !== expectedToken) {
    return jsonResponse({ error: "unauthorized" }, 401);
  }

  const appId = env("ONESIGNAL_APP_ID");
  const restKey = env("ONESIGNAL_REST_API_KEY");
  const appOrigin = env("APP_ORIGIN").replace(/\/+$/, "");
  const supabaseUrl = env("SUPABASE_URL");
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY") || env("SUPABASE_SECRET_KEY");

  if (!appId || !restKey || !appOrigin || !supabaseUrl || !serviceKey) {
    return jsonResponse({ error: "misconfigured" }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.rpc("claim_push_batch", { p_limit: 200 });
  if (error) {
    return jsonResponse({ error: "claim_failed", detail: error.message }, 500);
  }

  const rows = (data ?? []) as NotificationRow[];
  if (rows.length === 0) {
    return jsonResponse({ groups: 0, delivered: 0, failed: 0 });
  }

  const groups = new Map<string, NotificationRow[]>();
  for (const row of rows) {
    const payload = (row.payload ?? {}) as Record<string, unknown>;
    const eventId = typeof payload.event_id === "string" ? payload.event_id : "";
    const key = `${row.kind}:${row.season_id ?? ""}:${eventId}`;
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }

  let delivered = 0;
  let failed = 0;

  for (const group of groups.values()) {
    const kind = group[0].kind as PushKind;
    const ids = group.map((row) => row.id);

    if (!PUSH_KINDS.has(kind)) {
      await supabase.rpc("mark_push_failed", { p_ids: ids, p_error: "unsupported_kind" });
      failed += ids.length;
      continue;
    }

    const copy = buildPushCopy(kind, group[0].payload);
    if (!copy) {
      await supabase.rpc("mark_push_failed", { p_ids: ids, p_error: "missing_copy" });
      failed += ids.length;
      continue;
    }

    const externalIds = [...new Set(group.map((row) => row.profile_id))];
    const body = {
      app_id: appId,
      target_channel: "push",
      include_aliases: { external_id: externalIds },
      headings: copy.headings,
      contents: copy.contents,
      url: buildPushUrl(kind, group[0].payload, appOrigin),
      chrome_web_icon: `${appOrigin}/icons/icon-192.png`,
      collapse_id: group[0].dedupe_key,
      ttl: kind === "event_reminder" ? 21600 : 86400,
      priority: kind === "event_reminder" ? 10 : 5,
      data: { kind, notification_count: ids.length },
    };

    let response: Response;
    try {
      response = await fetch("https://api.onesignal.com/notifications", {
        method: "POST",
        headers: {
          Authorization: `Key ${restKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
    } catch (cause) {
      await supabase.rpc("mark_push_failed", {
        p_ids: ids,
        p_error: `network: ${cause instanceof Error ? cause.message : "fetch failed"}`,
      });
      failed += ids.length;
      continue;
    }

    if (response.ok) {
      await supabase.rpc("mark_push_delivered", { p_ids: ids });
      delivered += ids.length;
    } else {
      const detail = await response.text().catch(() => "");
      await supabase.rpc("mark_push_failed", {
        p_ids: ids,
        p_error: `${response.status} ${detail}`.slice(0, 400),
      });
      failed += ids.length;
    }
  }

  return jsonResponse({ groups: groups.size, delivered, failed });
});
