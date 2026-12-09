import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type JsonBody = {
  profileId?: unknown;
  email?: unknown;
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

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function isNotFoundError(error: { status?: number; message?: string }): boolean {
  return error.status === 404 || /not found|does not exist/i.test(error.message ?? "");
}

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
      "The member email function is not configured",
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
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!UUID_RE.test(profileId)) {
    return errorResponse("A valid profile id is required", 400, "invalid_profile");
  }
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return errorResponse("Enter a valid email address", 400, "invalid_email");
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
    .select("*")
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

  if (targetProfile.role === "admin" && profileId !== user.id) {
    return errorResponse(
      "Another admin's email cannot be changed here",
      409,
      "admin_protected",
    );
  }

  if (targetProfile.role === "admin") {
    const { data: settings } = await service
      .from("community_settings")
      .select("admin_emails")
      .eq("id", true)
      .maybeSingle();
    const adminEmails: string[] = settings?.admin_emails ?? [];
    const isAdminEmail = adminEmails.some(
      (value) => typeof value === "string" && value.toLowerCase() === email,
    );
    if (!isAdminEmail) {
      const { count } = await service
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin");
      if ((count ?? 0) <= 1) {
        return errorResponse(
          "Cannot remove the last admin",
          409,
          "last_admin",
        );
      }
    }
  }

  const providers = (targetUserData.user.identities ?? []).map(
    (identity) => identity.provider,
  );
  const oauthProvider = providers.find(
    (provider) => provider !== "anonymous" && provider !== "email",
  );
  if (oauthProvider) {
    return errorResponse(
      `This email is managed by ${oauthProvider}. Ask the member to change it with that provider.`,
      409,
      "oauth_managed",
    );
  }

  const oldEmail = targetUserData.user.email ?? null;
  if (oldEmail?.toLowerCase() === email) {
    return jsonResponse({ profile: targetProfile });
  }

  const { error: updateError } = await service.auth.admin.updateUserById(
    profileId,
    { email, email_confirm: true },
  );
  if (updateError) {
    const message = updateError.message ?? "";
    if (/already|registered|exists|duplicate/i.test(message)) {
      return errorResponse(
        "That email already belongs to another account",
        409,
        "email_exists",
      );
    }
    return errorResponse(
      "Could not update the member email",
      502,
      "email_update_failed",
    );
  }

  const { data: profile, error: finalizeError } = await service.rpc(
    "admin_finalize_member_email",
    {
      p_profile_id: profileId,
      p_actor_id: user.id,
      p_old_email: oldEmail,
      p_new_email: email,
    },
  );
  if (finalizeError) {
    return errorResponse(
      "The email was updated, but the member role could not be reconciled. Refresh and try again.",
      502,
      "role_finalize_failed",
    );
  }

  return jsonResponse({ profile });
});
