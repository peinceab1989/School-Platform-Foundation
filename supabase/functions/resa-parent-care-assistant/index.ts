import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { resolveParentCareReply } from "./faq.ts";
import { canParentUseAutoReply, isWithinHumanAvailabilityWindow } from "./governance.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const SCHOOL_ID = "469a9ed9-8e6c-45b8-a76c-89536adb1d3d";
const PRIMARY_ORIGIN = "https://school-platform-foundation.pages.dev";
const PREVIEW_ORIGIN = /^https:\/\/(?:[a-f0-9]{8,40}|[a-z0-9]+(?:-[a-z0-9]+)*)\.school-platform-foundation\.pages\.dev$/i;

const headers = (origin: string | null) => ({
  ...(origin && (origin === PRIMARY_ORIGIN || PREVIEW_ORIGIN.test(origin))
    ? { "Access-Control-Allow-Origin": origin }
    : {}),
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
  "Content-Type": "application/json",
  "Vary": "Origin",
});

function reply(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." }, origin);
  if (origin && origin !== PRIMARY_ORIGIN && !PREVIEW_ORIGIN.test(origin)) {
    return reply(403, { error: "Origin not allowed." }, origin);
  }
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    return reply(503, { error: "Parent Customer Care automation is not configured." }, origin);
  }

  try {
    const authorization = req.headers.get("Authorization") ?? "";
    if (!authorization.startsWith("Bearer ")) {
      return reply(401, { error: "Sign in to your verified RESA parent account." }, origin);
    }
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    const user = authData?.user;
    if (authError || !user) return reply(401, { error: "Your RESA session is invalid or expired." }, origin);

    const body = await req.json().catch(() => null);
    const conversationId = body?.conversation_id;
    const messageId = body?.message_id;
    if (!isUuid(conversationId) || !isUuid(messageId)) {
      return reply(400, { error: "A valid conversation and message are required." }, origin);
    }

    const service = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Verify active parent membership and a live parent portal link to at least one learner.
    const { data: membership, error: membershipError } = await service
      .from("school_memberships")
      .select("user_id")
      .eq("school_id", SCHOOL_ID).eq("user_id", user.id)
      .eq("role", "parent").eq("status", "active").maybeSingle();
    if (membershipError) throw membershipError;
    if (!membership) return reply(403, { error: "Only an active RESA parent account can use this service." }, origin);

    const { data: parentAccount, error: parentError } = await service
      .from("parent_portal_accounts")
      .select("parent_guardian_id")
      .eq("school_id", SCHOOL_ID).eq("user_id", user.id)
      .eq("is_active", true).maybeSingle();
    if (parentError) throw parentError;
    if (!parentAccount?.parent_guardian_id) {
      return reply(403, { error: "Your parent portal link is not active." }, origin);
    }

    const { data: guardian, error: guardianError } = await service
      .from("parents_guardians")
      .select("id,person_id")
      .eq("school_id", SCHOOL_ID).eq("id", parentAccount.parent_guardian_id)
      .eq("portal_enabled", true).maybeSingle();
    if (guardianError) throw guardianError;
    if (!guardian || !guardian.person_id) return reply(403, { error: "Your verified parent portal access is not active." }, origin);

    const { data: personLink, error: personLinkError } = await service
      .from("people")
      .select("id")
      .eq("id", guardian.person_id).eq("school_id", SCHOOL_ID)
      .eq("user_id", user.id).maybeSingle();
    if (personLinkError) throw personLinkError;
    if (!personLink) return reply(403, { error: "Your parent identity link could not be verified." }, origin);

    const { data: childLink, error: childLinkError } = await service
      .from("parent_student_portal_access")
      .select("id")
      .eq("school_id", SCHOOL_ID).eq("parent_guardian_id", guardian.id)
      .eq("is_active", true).limit(1).maybeSingle();
    if (childLinkError) throw childLinkError;
    if (!childLink) return reply(403, { error: "No active learner link was found for this parent account." }, origin);

    const { data: conversation, error: conversationError } = await service
      .from("resa_chat_conversations")
      .select("id,school_id,conversation_type,customer_care_duty,participant_one,participant_two")
      .eq("id", conversationId).eq("school_id", SCHOOL_ID)
      .eq("conversation_type", "admin_support").maybeSingle();
    if (conversationError) throw conversationError;
    const allowedDuties = ["general", "fees", "admissions", "cbt", "results", "attendance", "technical"];
    if (
      !conversation ||
      !allowedDuties.includes(String(conversation.customer_care_duty || "")) ||
      ![conversation.participant_one, conversation.participant_two].includes(user.id)
    ) {
      return reply(404, { error: "This parent Customer Care conversation is not available to your account." }, origin);
    }

    const adminId = conversation.participant_one === user.id
      ? conversation.participant_two
      : conversation.participant_one;
    if (!adminId || adminId === user.id) {
      return reply(403, { error: "A separate administrator is required for Customer Care automation." }, origin);
    }
    const { data: adminMembership, error: adminError } = await service
      .from("school_memberships")
      .select("user_id")
      .eq("school_id", SCHOOL_ID).eq("user_id", adminId)
      .eq("role", "admin").eq("status", "active").maybeSingle();
    if (adminError) throw adminError;
    if (!adminMembership) return reply(403, { error: "The school administrator for this conversation is no longer active." }, origin);

    const { data: message, error: messageError } = await service
      .from("resa_chat_messages")
      .select("id,body,sender_id,created_at,attachment_path")
      .eq("id", messageId).eq("conversation_id", conversationId)
      .eq("school_id", SCHOOL_ID).maybeSingle();
    if (messageError) throw messageError;
    if (!message || message.sender_id !== user.id) {
      return reply(404, { error: "The parent message could not be verified." }, origin);
    }
    if (message.attachment_path || typeof message.body !== "string" || !message.body.trim()) {
      return reply(200, { status: "skipped", reason: "text_only" }, origin);
    }
    if (message.body.length > 4000) {
      return reply(200, { status: "skipped", reason: "message_too_long" }, origin);
    }
    if (Date.now() - new Date(message.created_at).getTime() > 5 * 60 * 1000) {
      return reply(200, { status: "skipped", reason: "message_too_old" }, origin);
    }

    const { data: chatSettings, error: chatError } = await service
      .from("resa_chat_settings")
      .select("chat_enabled,channel_policy")
      .eq("school_id", SCHOOL_ID).maybeSingle();
    if (chatError) throw chatError;
    const channelPolicy = chatSettings?.channel_policy && typeof chatSettings.channel_policy === "object"
      ? chatSettings.channel_policy as Record<string, unknown>
      : {};
    if (chatSettings?.chat_enabled !== true || channelPolicy.customer_care === false) {
      return reply(200, { status: "skipped", reason: "customer_care_channel_disabled" }, origin);
    }

    // Require both the general RESA AI master controls and the separate, explicit
    // proprietor opt-in for local automated parent replies. No external provider is used.
    const { data: moduleControl, error: controlError } = await service
      .from("nexus_module_controls")
      .select("is_enabled,settings")
      .eq("module_key", "resa_ai_platform").maybeSingle();
    if (controlError) throw controlError;
    if (!canParentUseAutoReply(moduleControl)) {
      return reply(200, { status: "disabled" }, origin);
    }

    // Keep the automated service focused on after-hours coverage. During the
    // published human Customer Care window, the parent message goes to staff.
    const { data: availability, error: availabilityError } = await service
      .from("resa_customer_care_public_availability")
      .select("availability_enabled,availability_days,availability_start,availability_end,timezone")
      .eq("school_id", SCHOOL_ID).maybeSingle();
    if (availabilityError) throw availabilityError;
    if (!availability) return reply(200, { status: "skipped", reason: "human_schedule_unverified" }, origin);
    const humanAvailable = isWithinHumanAvailabilityWindow(availability, new Date(message.created_at));
    if (humanAvailable === null) return reply(200, { status: "skipped", reason: "human_schedule_unverified" }, origin);
    if (humanAvailable) return reply(200, { status: "human_available" }, origin);

    const resolved = resolveParentCareReply(message.body);
    const { data: claimed, error: claimError } = await service.rpc("resa_claim_parent_care_ai_response", {
      p_school_id: SCHOOL_ID,
      p_conversation_id: conversationId,
      p_source_message_id: messageId,
      p_parent_user_id: user.id,
      p_responder_admin_id: adminId,
      p_response_topic: resolved.topic,
    });
    if (claimError) throw claimError;
    if (claimed !== true) return reply(200, { status: "not_processed" }, origin);

    const handoffLabel = resolved.escalated ? "Human follow-up required. " : "";
    const responseBody = "Automated RESA reply: " + handoffLabel + resolved.answer;
    const { data: responseMessage, error: responseError } = await service
      .from("resa_chat_messages")
      .insert({
        conversation_id: conversationId,
        school_id: SCHOOL_ID,
        sender_id: adminId,
        body: responseBody.slice(0, 5000),
      })
      .select("id").single();
    if (responseError || !responseMessage?.id) {
      await service.from("resa_parent_care_ai_responses")
        .update({ status: "failed", completed_at: new Date().toISOString() })
        .eq("source_message_id", messageId);
      if (responseError) throw responseError;
      throw new Error("Automated parent reply was not recorded.");
    }

    const completedAt = new Date().toISOString();
    const { error: auditError } = await service.from("resa_parent_care_ai_responses")
      .update({
        response_message_id: responseMessage.id,
        status: resolved.escalated ? "escalated" : "sent",
        completed_at: completedAt,
      })
      .eq("source_message_id", messageId);
    if (auditError) throw auditError;

    await service.from("resa_chat_conversations")
      .update({ last_message_at: completedAt })
      .eq("id", conversationId).eq("school_id", SCHOOL_ID);

    return reply(200, {
      status: resolved.escalated ? "escalated" : "sent",
      response_message_id: responseMessage.id,
      topic: resolved.topic,
    }, origin);
  } catch (error) {
    console.error("RESA parent care assistant error:", error instanceof Error ? error.message : String(error));
    return reply(500, { error: "RESA automated parent care could not complete this reply. The parent message remains available to school staff." }, origin);
  }
});
