# RESA Edge Function source reconciliation — 29 November 2026

## Scope
Read-only comparison of the 24 active Supabase Edge Functions in project `mhwwzzxwpsqwhxrsuwaa` against the RESA repository, followed by source-only corrections. No production function was redeployed by this change.

## Findings and corrections
- All 24 production Edge Functions were reported `ACTIVE`.
- The root `supabase/functions` tree was missing the deployed parent invitation function and both deployed Paystack checkout/webhook sources. The two Paystack sources existed only in the workspace copy under `artifacts/school-platform`.
- The deployed demo seed and cleanup functions had stricter verified Nexus-owner plus active-RESA-admin checks than their root repository copies. The live versions also preserve `legacy_test_*` records during cleanup. The repository copies are updated to the deployed safeguards; no cleanup operation was run.
- The deployed parent invitation function is now tracked in the root function directory.
- The Paystack checkout and webhook sources are copied unchanged from the workspace copy into the root function directory.
- The CI workflow now typechecks all 24 deployed functions rather than a selected subset.
- `supabase/config.toml` now explicitly records the deployed JWT verification setting for every function, including the unauthenticated webhook and owner-governed public endpoints. This prevents a future CLI deployment from silently changing the gateway's JWT verification defaults.

## Known remaining source/deployment differences
- `resa-invite-staff`: the repository includes `staff_category: "academic"` for the teacher-invitation flow; the currently deployed v5 function does not. The UI labels this action “Invite a Teacher”. Deployment is deferred until the expanded CI checks pass.
- `resa-student-cbt`: the repository includes clearer no-enrolment/no-published-exam guidance; deployed v6 returns the shorter empty-exams response. Deployment is deferred until the expanded CI checks pass.
- The root and workspace migration directories still require the separate, documented migration-history reconciliation. Do not replay or rewrite production migration history as part of this work.

## Validation and release gates
- The updated workflow must pass TypeScript, production build, all-function Deno type-checking and the existing governance/notification tests.
- The Auth redirect allowlist must be verified in Supabase Auth settings before canonical invitation/reset links are deployed.
- No live payment gateway was enabled; no payment credentials or student/parent/staff records were changed.
