# RESA AI Parent & Customer Care — implementation notes

## Scope of this release slice

This additive release connects an eligible, administrator-enabled student-absence alert to the existing RESA Chat Customer Care channel. The parent receives the existing in-app attendance notification and, when all gates below pass, an administrator-authored message in a dedicated attendance-support conversation. The parent can reply using the existing two-way chat experience; the reply is visible to the assigned school administrator through the same conversation.

## Independent gates

Automatic routing requires all of the following:

1. School setting `notify_parents_on_student_absence = true`.
2. RESA Chat enabled for the school.
3. RESA Chat and the separate Customer Care enabled switch are on, and the Customer Care channel is allowed by the school's communication policy.
4. JETAB Engine Room RESA AI module enabled.
5. Engine Room capabilities `parent_customer_care` and `attendance_parent_follow_up` both enabled.
6. A verified active parent portal account, active parent membership, active portal link and active parent-to-student portal-access relationship for the exact learner and guardian.
7. An active school administrator account to own the conversation.

If any gate fails, no chat conversation or chat message is created. Existing attendance notification behaviour remains unchanged.

## Safety and operational boundaries

- The message says the learner has not yet been recorded present; it does not assert a confirmed absence.
- Only the exact linked parent account is addressed. No phone number, email or third-party channel is used.
- The trigger creates a conversation with the existing `admin_support` / `attendance` classification on behalf of the verified parent, addressed to the administrator assigned to the attendance duty. It reuses the existing attendance-support thread where one exists.
- Parent replies use existing RESA Chat membership, channel-policy and RLS enforcement. A transparent automated receipt confirms the message reached the school's inbox; it does not make an attendance decision.
- The AI does not change attendance, excuse an absence, make safeguarding decisions or modify student records.
- No external AI provider, SMS, WhatsApp or paid service is enabled by this migration.
- This is a governed communications bridge, not a claim that AI-generated autonomous replies or an off-platform messaging provider are live.

## Acceptance tests required before enabling the gates

1. Linked active parent + enabled gates: exactly one attendance support conversation and one outbound message.
2. Duplicate notification event: existing notification uniqueness prevents duplicate delivery; no second conversation should be created for the same guardian/admin pair.
3. Unlinked, inactive, disabled or revoked parent account: no conversation and no disclosure to another guardian.
4. Customer Care disabled, chat disabled, school absence alerts disabled, AI module disabled or either capability disabled: no chat message.
5. Parent reply: only conversation participants and authorised school administrators can read it; unauthorised parent accounts cannot.
6. Parent reply remains a message only. Attendance status is unchanged until authorised staff review it.
7. Test Android foreground/background notifications and real parent/admin accounts before enabling automatic routing for the school.

## Activation

Keep the two Engine Room capabilities off until the school has completed the acceptance tests and the proprietor/admin has explicitly enabled the existing school absence-alert setting and Customer Care channel. The migration does not change school settings or turn on any communication channel.
