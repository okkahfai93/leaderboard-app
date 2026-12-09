import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type JsonBody = {
  profileId?: unknown;
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function errorResponse(message: string, status: number, code: string): Response {
  return jsonResponse({ error: message, code }, status);
}

function mapRpcError(message: string): Response {
  if (/Admin access required/i.test(message)) {
    return errorResponse("Admin access required", 403, "forbidden");
  }
  if (/Member not found/i.test(message)) {
    return errorResponse("Member not found", 404, "member_not_found");
  }
  if (/Admin accounts cannot be deleted here/i.test(message)) {
    return errorResponse(
      "Admin accounts cannot be deleted here",
      409,
      "admin_protected",
    );
  }
  if (/Cannot delete your own account/i.test(message)) {
    return errorResponse("Cannot delete your own account", 409, "cannot_delete_self");
  }
  if (/storage|owner|foreign key constraint/i.test(message)) {
    return errorResponse(
      "The member still owns Storage objects. Remove them and try again.",
      409,
      "storage_objects_remain",
    );
  }
  return errorResponse("Could not delete the member", 502, "delete_failed");
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isNotFoundError(error: { status?: number; message?: string }): boolean {
  return error.status === 404 || /not found|does not exist/i.test(error.message ?? "");
}

const STORAGE_BUCKET = "feedback-images";
const LIST_PAGE_SIZE = 1000;
const REMOVE_BATCH_SIZE = 100;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405, "method_not_allowed");
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey =
    Deno.env.get("SUPABASE_ANON_KEY") ??
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
    "";
  const serviceKey =
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
    Deno.env.get("SUPABASE_SECRET_KEY") ??
    "";

  if (!supabaseUrl || !anonKey || !serviceKey) {
    return errorResponse(
      "The member delete function is not configured",
      500,
      "not_configured",
    );
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return errorResponse("Authentication required", 401, "unauthorized");
  }

  let body: JsonBody;
  try {
    body = (await req.json()) as JsonBody;
  } catch {
    return errorResponse("Invalid JSON body", 400, "invalid_body");
  }

  const profileId = typeof body.profileId === "string" ? body.profileId.trim() : "";
  if (!UUID_RE.test(profileId)) {
    return errorResponse("A valid profile id is required", 400, "invalid_profile");
  }

  const caller = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: userError,
  } = await caller.auth.getUser();
  if (userError || !user) {
    return errorResponse("Authentication required", 401, "unauthorized");
  }

  const { data: actorProfile, error: actorError } = await caller
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();
  if (actorError) {
    return errorResponse("Could not verify admin access", 500, "actor_lookup_failed");
  }
  if (actorProfile?.role !== "admin") {
    return errorResponse("Admin access required", 403, "forbidden");
  }

  const service = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: targetUserData, error: targetUserError } =
    await service.auth.admin.getUserById(profileId);
  if (targetUserError) {
    if (isNotFoundError(targetUserError)) {
      return errorResponse("Member not found", 404, "member_not_found");
    }
    return errorResponse(
      "Could not load the member's account",
      502,
      "member_lookup_failed",
    );
  }
  if (!targetUserData?.user) {
    return errorResponse("Member not found", 404, "member_not_found");
  }

  const { data: targetProfile, error: targetProfileError } = await service
    .from("profiles")
    .select("id, role")
    .eq("id", profileId)
    .maybeSingle();
  if (targetProfileError) {
    return errorResponse(
      "Could not load the member's profile",
      502,
      "profile_lookup_failed",
    );
  }
  if (!targetProfile) {
    return errorResponse("Member not found", 404, "member_not_found");
  }

  if (profileId === user.id) {
    return errorResponse("Cannot delete your own account", 409, "cannot_delete_self");
  }
  if (targetProfile.role === "admin") {
    return errorResponse(
      "Admin accounts cannot be deleted here",
      409,
      "admin_protected",
    );
  }

  const paths = new Set<string>();

  const { data: feedbackRows, error: feedbackError } = await service
    .from("app_feedback")
    .select("image_paths")
    .eq("profile_id", profileId);
  if (feedbackError) {
    return errorResponse(
      "Could not read the member's feedback images",
      500,
      "feedback_lookup_failed",
    );
  }
  for (const row of (feedbackRows ?? []) as Array<{ image_paths?: unknown }>) {
    if (!Array.isArray(row.image_paths)) continue;
    for (const path of row.image_paths) {
      if (typeof path === "string" && path.trim()) paths.add(path);
    }
  }

  let offset = 0;
  while (true) {
    const { data: objects, error: listError } = await service.storage
      .from(STORAGE_BUCKET)
      .list(profileId, { limit: LIST_PAGE_SIZE, offset });
    if (listError) {
      return errorResponse(
        "Could not list the member's uploaded images",
        502,
        "storage_list_failed",
      );
    }

    const page = objects ?? [];
    for (const object of page) {
      if (object.name) paths.add(`${profileId}/${object.name}`);
    }
    if (page.length < LIST_PAGE_SIZE) break;
    offset += LIST_PAGE_SIZE;
  }

  const allPaths = [...paths];
  for (let index = 0; index < allPaths.length; index += REMOVE_BATCH_SIZE) {
    const { error: removeError } = await service.storage
      .from(STORAGE_BUCKET)
      .remove(allPaths.slice(index, index + REMOVE_BATCH_SIZE));
    if (removeError) {
      return errorResponse(
        "Could not remove all of the member's uploaded images, so the account was not deleted.",
        502,
        "storage_delete_failed",
      );
    }
  }

  const { data: result, error: deleteError } = await service.rpc(
    "admin_delete_member",
    {
      p_profile_id: profileId,
      p_actor_id: user.id,
    },
  );
  if (deleteError) {
    return mapRpcError(deleteError.message ?? "");
  }

  return jsonResponse({ deleted: true, profileId, result });
});
