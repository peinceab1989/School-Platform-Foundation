# RESA parent Customer Care automated replies

## Purpose

RESA can provide narrowly scoped, free, local FAQ guidance inside verified parent Customer Care conversations. The feature is designed to improve response continuity outside the published human Customer Care schedule without pretending that a human administrator is online.

This is a deterministic, approved FAQ response service. It is not a generative AI model and does not call an external AI provider.

## Required owner controls

A reply is sent only when all of the following are true:

1. The RESA AI module is enabled in the JETAB TECH Engine Room.
2. The assistant master switch is enabled.
3. The parent role is allowed.
4. The `parent_customer_care` capability is enabled.
5. The separate `parent_customer_care_auto_reply_enabled` proprietor opt-in is enabled. This is the proprietor's explicit pre-approval for this one narrow local FAQ workflow; it does not relax the approval requirement for general message sending.
6. The Customer Care chat channel is enabled.
7. The caller is an active parent member with an active portal account, an enabled guardian record and at least one active parent-to-learner portal link.
8. The caller is a participant in the specified `admin_support` conversation and the other participant is an active administrator.
9. The message is a recent, text-only message sent by that parent.
10. The published human Customer Care schedule is available and the current Lagos-local time is outside that schedule.

All controls default to OFF when absent or unverifiable. No parent communication setting is enabled by a migration.

Attendance-triggered absence conversations are a separate workflow. They additionally require the school-level `notify_parents_on_student_absence` setting and the `attendance_parent_follow_up` Engine Room capability. Both remain disabled unless the proprietor enables them. This automated-reply feature does not change either setting.

## Response limits

The service uses only approved local FAQ text. It does not use an external model, API key, paid inference, SMS or WhatsApp.

It can provide basic guidance about admissions, fees, payment verification, account access, calendar notices and official contact routes. It cannot:

- Read or disclose individual student, parent, teacher, fee, attendance, result or account records
- Excuse an absence or edit attendance
- Confirm a payment, issue a receipt or create an admission number
- Approve admissions, results, discipline, safeguarding or account permissions
- Change school settings, publish content or perform financial operations
- Make promises on behalf of a human administrator

Questions about learner records, attendance, urgent safety, medical concerns, calendar decisions and unknown topics receive a transparent automated acknowledgement and are marked for human follow-up. The original parent message remains visible to the administrator.

## Abuse controls and audit

- The service validates the user JWT and rechecks parent membership and portal linkage server-side.
- The message and conversation must belong to the verified parent.
- A service-only response ledger provides idempotency and audit history.
- A persistent per-parent limit allows at most 10 automated responses in a rolling 10-minute window.
- Client roles have no access to the response ledger or claim function.
- Automated replies are visibly labelled in the conversation; they are never presented as a human administrator's own reply.
- The feature uses only in-app Customer Care messages. Push delivery remains subject to the parent's existing notification preferences and device permissions.

## Human service availability

The configured human Customer Care schedule remains Monday–Friday, 8:00 a.m.–4:00 p.m. Africa/Lagos. Automated FAQ replies run only outside the published human availability window. During human hours, the parent message is left for staff. If the schedule cannot be verified, the automated reply is skipped. Automated replies do not extend or change human staffing hours. Messages outside those hours remain available for the next human follow-up.

## Acceptance required before rollout

The code and database controls can be deployed while disabled. Before enabling real parent replies, the proprietor must:

1. Review and enable the `parent_customer_care` capability.
2. Review and enable the separate local automated-reply switch.
3. Test with a dedicated parent account linked to a test learner and a dedicated administrator account.
4. Confirm an approved FAQ answer, an unknown-topic handoff, an urgent handoff, duplicate suppression, rate limiting and a disabled-control test.
5. Confirm the parent sees the automated label and the administrator sees the same conversation and audit record.
6. Confirm no parent messages are sent when the capability or auto-reply switch is OFF.

Never use a real learner's absence or safeguarding case as the first acceptance test.
