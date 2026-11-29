# RESA Governed AI Capability Architecture

Status: architecture baseline / implementation plan  
Owner of governance: JETAB TECH Engine Room  
Product surfaces: Ask RESA, RESA AI, RESA AI Beaut and role-specific portal workflows

## 1. Product direction

RESA should provide one governed intelligence platform exposed through two user-facing identities:

- **Ask RESA** is the school-facing assistant for public visitors and authenticated parents, students, teachers, staff and administrators.
- **RESA AI** is the broader task-capable intelligence that can plan and execute permitted work through narrowly defined school tools. It is not a separate authority or an unrestricted agent.

Both identities use the same policy, identity, capability registry, approval, audit and cost-control services. The interface and available tools are adapted to the verified user, role, school membership, route and current policy.

The objective is to progress beyond question answering into useful, measurable assistance: tutoring, drill creation, document understanding, drafting, workflow preparation, communication, reports, website design, research and approved actions.

## 2. Non-negotiable authority model

JETAB TECH Engine Room is the governing control plane. The AI is a subordinate service.

- The Engine Room owner controls global AI availability, capability registration, provider policy, system budgets, global emergency stop and governance changes.
- RESA school administrators control school-level workflows only within their existing school permissions. They do not gain JETAB system-owner powers.
- Teachers, parents, students and public visitors receive capabilities appropriate to their verified identity and context.
- A user request, prompt, uploaded document, web page or tool result can never grant permissions.
- The model cannot edit its own policies, change its role, enable disabled tools, modify Engine Room settings, create privileged accounts or approve its own high-impact action.
- A missing or failed policy check is a deny, not an allow.

## 3. Shared architecture

All assistant surfaces should call one server-side orchestration boundary. The browser must never receive service-role credentials, provider secrets or unrestricted database access.

Recommended request flow:

1. Authenticate the caller where authentication is required.
2. Resolve verified user identity, active school membership, role, school scope and route context server-side.
3. Resolve the Engine Room global state and per-capability policy.
4. Build an allowlisted tool catalogue for that user and request.
5. Ask the model to answer, plan or propose tool calls.
6. Validate every proposed tool call against schema, identity, capability, scope, risk and policy.
7. Execute only the specific server-side action that passed validation.
8. For approval-required actions, create a pending proposal and wait for a separate authorised human approval.
9. Record request, decision, tool execution, approval and outcome in an append-only audit trail.
10. Return a truthful result, including partial failures and actions that still need approval.

No generic SQL tool, unrestricted Supabase client, shell, arbitrary HTTP tool or direct browser-side mutation should be exposed to the model.

## 4. Capability catalogue

Capabilities should be independently registered and governed. Initial catalogue:

| Capability key | Purpose | Default mode |
|---|---|---|
| `ai_public_school_help` | Public school information and FAQs | Read-only |
| `ai_public_customer_care` | Prepare/route visitor enquiries | Draft / human handoff |
| `ai_member_portal_help` | Explain portal workflows | Read-only |
| `ai_learning_tutor` | Explain curriculum topics | Read-only |
| `ai_learning_drills` | Prepare practice questions from permitted lesson material | Draft |
| `ai_learning_feedback` | Explain a learner's submitted answer within authorised context | Read-only |
| `ai_document_assist` | Summarise and extract from permitted files | Read-only |
| `ai_message_drafts` | Draft parent, staff and class messages | Draft |
| `ai_message_send` | Send messages to permitted recipients | Approval-required initially |
| `ai_announcement_drafts` | Prepare notices and announcements | Draft |
| `ai_announcement_publish` | Publish official notices | Approval-required |
| `ai_admissions_assist` | Explain admissions and prepare application workflow | Draft |
| `ai_admission_decisions` | Approve/reject admission or issue official numbers | Human-only / approval-required |
| `ai_attendance_assist` | Explain and review permitted attendance data | Read-only |
| `ai_attendance_changes` | Create or amend attendance records | Approval-required |
| `ai_results_assist` | Explain permitted published results and prepare analysis | Read-only / draft |
| `ai_results_publish` | Publish or alter official results | Human-only / approval-required |
| `ai_website_drafts` | Prepare pages, layouts, image sliders and design changes | Draft |
| `ai_website_publish` | Publish website changes | Approval-required |
| `ai_reports_drafts` | Prepare authorised school reports | Draft |
| `ai_research` | Research and summarise allowed public sources | Read-only |
| `ai_workflow_planning` | Break down tasks and prepare checklists | Draft |
| `ai_finance_assist` | Explain verified fee/payment information | Read-only |
| `ai_finance_actions` | Initiate or reconcile financial actions | Disabled until separately reviewed |

The catalogue is a target design, not a statement that these capabilities are already implemented.

## 5. Identity and scope rules

- Public visitors: public website content, general education, public enquiry intake and human handoff only. No private records.
- Parents: only children linked to their verified parent account and only data exposed by existing parent permissions.
- Students: only their own records and current authorised class/lesson materials.
- Teachers: only assigned classes, subjects, learners and teaching workflows.
- School administrators: only school-level operations already granted to their administrator account.
- JETAB Engine Room owner: system governance and global capability controls through the separate private Engine Room.
- Role combinations must be resolved from verified membership rows and existing account relationships, not user-supplied chat claims or editable profile metadata.

Every tool must enforce its own authorization at execution time. Hiding a button or prompt instruction is not authorization.

## 6. Action risk and approval model

- **Level 0 — Answer:** no external side effect.
- **Level 1 — Read:** retrieve only data the caller is already allowed to read.
- **Level 2 — Draft:** create a private draft or proposed action; no publication or external send.
- **Level 3 — Approval-required:** prepare an action, show exact target and changes, then require a separate confirmation from an authorised human.
- **Level 4 — Human-only:** AI may explain or prepare supporting material but cannot execute the decision.

At launch, sending messages, publishing announcements/pages, changing attendance, editing official learner records, admission decisions, results publication, financial actions, permission changes and deletion must not be automatic. High-impact actions require an explicit confirmation screen that identifies the exact operation and target. Approval must be checked server-side and bound to the exact pending action; a generic prior approval is insufficient.

## 7. Engine Room controls

The private Engine Room should eventually expose:

- Global AI master switch and emergency stop.
- Independent Ask RESA and RESA AI surface switches.
- Capability enable/disable controls and role matrix.
- Per-capability action mode and approval policy.
- Allowed data scopes and tool allowlists.
- Provider allowlist, model selection, local fallback and external-provider switch.
- Per-user, per-role and school usage limits.
- Configurable request, token and spending ceilings with hard-stop behaviour.
- Rate limits, file-size limits and retention controls.
- Health, latency, error, fallback and tool-execution status.
- Audit search and pending approvals.
- Versioned policy changes, actor identity, timestamps and rollback.
- A read-only preview/simulation mode for policy changes.

Existing `nexus_module_controls` and the JETAB Engine Room are the preferred starting point. AI-specific settings should be additive and must not silently alter existing module states. The current Engine Room's `registry_only` state must not be represented as enforced until the backend actually checks it.

## 8. Cost and provider policy

- Local FAQ, templates, deterministic drill generation and other local utilities should remain available without a paid model.
- External inference must be disabled unless explicitly enabled by the Engine Room owner.
- Provider secrets remain server-side.
- Every paid request must be subject to a configured hard budget and usage ceiling; no silent fallback to another paid provider.
- If a budget, provider or rate limit is reached, return a clear local-mode response or explain that the requested advanced operation is unavailable.
- Never promise that advanced generative AI is free when it depends on a metered provider.

## 9. Data protection and safety

- Do not expose passwords, access tokens, payment credentials, private contact details or unrelated student records to model context.
- Retrieve the minimum data needed for a specific operation.
- Treat uploaded files, retrieved pages, messages and model output as untrusted.
- Validate structured outputs with strict schemas and size limits.
- Use existing RLS and server-side membership checks; never weaken them to make AI tools work.
- Log identifiers and outcomes, not unnecessary copies of sensitive prompts or full records.
- Define retention, deletion and incident-response rules before enabling broad document memory.
- Safeguarding, emergencies, discipline, health and welfare issues must route to trained human staff and established school policy.

## 10. Phased implementation and acceptance

### Phase A — Governance foundation
- Inventory current Ask RESA, AI Beaut, AI practice and Engine Room controls.
- Define capability registry, policy resolution, deny-by-default behaviour and audit events.
- Keep existing assistant behaviour as fallback.
- Acceptance: all capability requests are denied when global AI or the specific capability is disabled; no current module state changes.

### Phase B — Unified Ask RESA / RESA AI orchestration
- Route both assistant surfaces through the same policy-aware server boundary.
- Add verified role-aware tool catalogues.
- Add safe public enquiry handoff and member portal guidance.
- Acceptance: public callers cannot access member data; roles receive only their permitted tool list.

### Phase C — Low-risk task tools
- Add tutoring, lesson-based drills, document summaries, draft messages, website drafts and report drafts.
- Preserve existing CBT scoring, lesson and enrolment workflows.
- Acceptance: outputs are reviewable drafts; no unintended publication or record mutation.

### Phase D — Approval-gated actions
- Add specific typed tools for approved communications and school workflows.
- Implement pending-action review, exact-target confirmation and server-side approval verification.
- Acceptance: unapproved, stale, replayed, mismatched or unauthorised approvals cannot execute.

### Phase E — Controlled automation
- Permit only explicitly allowlisted, low-risk, reversible tasks under configured limits.
- Add monitoring, policy simulation, emergency stop drills and operational runbooks.
- Acceptance: stop switch blocks new actions immediately; audit trail explains every action and decision.

Each phase requires TypeScript checks, production build, Edge Function tests, database security review, role-based acceptance tests and production smoke tests before release. A passing build alone is not proof of correct permissions or successful user workflows.

## 11. Non-goals

- No unrestricted autonomous administrator.
- No AI self-modification or self-approval.
- No generic database, shell or arbitrary network access for the model.
- No automatic financial transfers, admission decisions or official result publication.
- No public visitor access to private portal records.
- No surprise paid provider or automatic paid-provider fallback.
- No destructive replacement of current RESA assistant, AI practice, CBT or portal workflows.

## 12. Current baseline and implementation note

The current `resa-ai-assistant` Edge Function provides FAQ fallback and optional external conversational inference. Its system prompt explicitly says it has no tools and cannot access or change private records. The current AI Beaut companion prepares a limited set of local website drafts and calls that assistant for questions. AI practice has a separate membership check and module-control check.

This architecture should be implemented incrementally around those existing components. Do not claim that action-capable AI is live until the server-side policy boundary, typed tools, approval flow and role-based tests have actually been delivered and verified.
