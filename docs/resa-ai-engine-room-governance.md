# RESA AI and Ask RESA — JETAB Engine Room governance

## Operating model

Ask RESA is the public-facing and school-facing assistant experience. RESA AI is the shared intelligence capability layer behind it. Both are governed by the JETAB Engine Room module control resa_ai_platform; the Edge Function reads its policy on every request using the server-only Supabase service role.

## Engine Room controls

The registry row public.nexus_module_controls stores settings.ai_governance:

- assistant_enabled: master assistant switch.
- allowed_roles: visitor, parent, student, teacher and admin allow-list.
- capabilities: explicit advisory capabilities exposed to the assistant prompt.
- external_provider_enabled: separate Engine Room opt-in; the server environment flag and provider key must also be present.
- action_execution_enabled: remains false. This prevents implying that an action gateway exists.
- require_human_approval: protected actions that must never be autonomous.

Disabling the module or assistant falls back to the local FAQ. Missing service-role configuration, a missing registry row or a registry read error also fails closed to the local FAQ. Provider use requires both the Engine Room setting and the existing server environment opt-in.

## Current capabilities and limits

The assistant may answer general questions, explain lessons, summarise public information, prepare task plans and draft content. Existing RESA AI Beaut can prepare guided page drafts. These are advisory/draft operations only. The current Ask RESA Edge Function has no privileged action tools and cannot read private learner records or execute school transactions.

The following are deliberately not enabled for autonomous execution: publishing, sending messages, changing permissions, financial operations, modifying or deleting student records, and changing school-wide settings. Each future action must be implemented as a separate server-side tool with explicit role checks, school scoping, input validation, idempotency, audit logging, and a human approval step where required. The Engine Room must be able to disable each tool independently.

## Cost and privacy

External AI is disabled by default in the Engine Room policy. It can run only when the Engine Room setting is enabled, RESA_ENABLE_EXTERNAL_AI_PROVIDER=true is configured, and a provider key exists. Local FAQ fallback remains available without an external provider. Do not pass private student or finance records to a model by default; future record-aware tools must fetch only the minimum authorised data server-side and must not expose it to public visitors.

## Rollout and acceptance

1. Apply the additive migration and deploy the Edge Function together.
2. Verify the resa_ai_platform registry row in the private Engine Room.
3. Verify visitors receive public FAQ assistance while private records remain inaccessible.
4. Verify an Engine Room disable or role removal forces local fallback.
5. Verify external provider stays off until both opt-ins are enabled.
6. Add action tools one at a time with tests and approvals; do not represent the roadmap as already implemented.
