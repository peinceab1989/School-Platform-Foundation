# RESA Supabase migration inventory — 29 November 2026

## Snapshot

- Supabase project: `mhwwzzxwpsqwhxrsuwaa` (London / West Europe)
- Main commit inspected: `18979ea5e2b42f4546a2b5c932c34b4c282b34af`
- Applied migration registry rows: **201**
- Root deployment migration files (`supabase/migrations`): **124**
- Workspace-copy migration files (`artifacts/school-platform/supabase/migrations`): **54**
- Exact version matches in root: **93**
- Exact version matches in workspace copy: **12**
- Exact version matches across either directory: **105**
- Applied versions with no exact-version source file in either directory: **96**
- Repository migration files whose exact version is not in the live registry: **73** (31 root; 42 workspace)

These are exact migration-version comparisons. A version mismatch does **not** prove the SQL content is absent: a migration may have been renamed, applied manually, or retained in another artifact. Conversely, a matching name suffix is not proof that the SQL contents are equivalent. Do not replay, delete, rename or rewrite production migration history based only on these counts.

## Applied migration versions with no exact source match

- `20261024051415` — `add_secure_teacher_suspension`
- `20261024051428` — `restrict_teacher_suspension_rpc`
- `20261025075623` — `add_unsuspend_school_teacher`
- `20261027061113` — `restrict_student_result_visibility`
- `20261027173328` — `secure_school_message_contact_lookup`
- `20261027175644` — `pin_resa_test_function_search_path`
- `20261027210107` — `restrict_unpublished_announcements`
- `20261027211829` — `secure_school_message_delivery`
- `20261029031544` — `add_form_teacher_assignments_and_attendance_access`
- `20261029031734` — `support_people_linked_form_teachers`
- `20261029063220` — `teacher_assigned_results_access`
- `20261029064246` — `teacher_assigned_results_access`
- `20261029064930` — `resa_teaching_materials_library`
- `20261029065309` — `resa_student_published_material_file_access`
- `20261029065420` — `resa_scope_student_materials_to_enrolled_class`
- `20261029065454` — `resa_require_admin_to_publish_materials`
- `20261029065819` — `resa_dashboard_chat_with_admin_control`
- `20261029070018` — `resa_fix_chat_conversation_school_scope`
- `20261029070030` — `resa_validate_chat_target_membership`
- `20261029070146` — `resa_allow_direct_chat_with_admin`
- `20261029070300` — `resa_enable_realtime_chat_messages`
- `20261029070644` — `resa_chat_message_notifications`
- `20261029073450` — `student_messaging_access_and_customer_care`
- `20261029074033` — `secure_customer_care_and_message_metadata`
- `20261029074140` — `allow_admin_customer_care_initiation`
- `20261029074359` — `restrict_internal_messaging_access_check`
- `20261029074450` — `harden_message_helper_search_paths`
- `20261029111624` — `enable_resa_drive_video_and_file_uploads`
- `20261029125943` — `add_student_parent_attendance_read_policies`
- `20261029130722` — `admin_customer_care_toggle`
- `20261031080029` — `resa_profile_photos`
- `20261031080143` — `secure_published_assignment_visibility`
- `20261031114150` — `restrict_student_and_people_directory_reads`
- `20261031135213` — `harden_biometric_primary_keys_and_public_rpc`
- `20261031135333` — `reuse_biometric_event_primary_key`
- `20261031173658` — `cbt_exam_term_link`
- `20261031173702` — `cbt_result_transfer_audit`
- `20261031173712` — `cbt_result_transfer_rpc`
- `20261031173720` — `cbt_written_answer_marking_rpc`
- `20261031173955` — `student_subject_result_uuid_default`
- `20261031175815` — `cbt_transfer_grade_alignment`
- `20261031175850` — `protect_transferred_cbt_exam_links`
- `20261102121714` — `refresh_cbt_score_after_theory_marking`
- `20261104081659` — `student_assignment_submission_insert_policy`
- `20261104082207` — `secure_teacher_assignment_grading`
- `20261104095113` — `student_id_card_permissions`
- `20261104095246` — `student_id_card_photo_storage`
- `20261104095633` — `student_card_upload_school_folder`
- `20261104095644` — `student_card_read_photo_policy`
- `20261104095715` — `student_card_upload_school_folder_fix`
- `20261104100918` — `resa_practical_assessment_support`
- `20261104101124` — `link_practical_grades_to_academic_results`
- `20261104102810` — `allow_assigned_teachers_to_read_practical_scores`
- `20261104102843` — `allow_assigned_teachers_to_read_practical_evidence`
- `20261104105006` — `tighten_student_id_card_photo_access`
- `20261105073713` — `restrict_private_resa_drive_metadata`
- `20261105110035` — `allow_announcement_channel_in_school_messages`
- `20261105111436` — `add_admin_managed_resa_chat_groups`
- `20261105111453` — `add_secure_admin_group_creation_rpc`
- `20261105111606` — `allow_parent_members_to_view_chat_status`
- `20261105111743` — `allow_parent_admin_direct_chat`
- `20261105112537` — `resa_chat_media_and_per_user_read_receipts`
- `20261105112549` — `fix_resa_chat_media_storage_policy_scope`
- `20261105112712` — `allow_chat_participants_to_see_receipts`
- `20261105113154` — `fix_resa_chat_media_path_validation`
- `20261108094853` — `atomic_verified_fee_receipts`
- `20261108101629` — `resa_admissions_external_cbt_foundation`
- `20261108104934` — `resa_secure_smart_access_safeguarding`
- `20261108105051` — `resa_drive_free_plan_upload_limit`
- `20261108110543` — `resa_atomic_student_class_enrolments`
- `20261108110734` — `resa_atomic_student_class_enrolments`
- `20261108112802` — `resa_parent_staff_qr_id_cards`
- `20261111104433` — `resa_expand_background_push_events`
- `20261111104645` — `jetab_engine_room_command_centre`
- `20261111104853` — `fix_jetab_engine_room_audit_delete`
- `20261115102316` — `allow_school_visibility_for_resa_drive`
- `20261120092928` — `harden_parent_portal_access_helpers_20261120`
- `20261120093152` — `scope_teacher_student_record_access_20261120`
- `20261120095002` — `idempotent_verified_fee_payments_20261120`
- `20261120095527` — `require_active_membership_for_chat_access_20261120`
- `20261120100006` — `scope_child_collection_and_parent_qr_20261120`
- `20261120100227` — `scope_qr_attendance_operator_20261120`
- `20261120100440` — `parent_policies_use_hardened_helpers_20261120`
- `20261126074322` — `resa_unified_communication_centre_foundation`
- `20261126080209` — `resa_communication_policy_enforcement`
- `20261126080319` — `resa_announcement_channel_policy`
- `20261126080332` — `resa_announcement_role_visibility`
- `20261126080430` — `resa_customer_care_role_policy`
- `20261126080607` — `resa_secure_customer_care_chat_start`
- `20261126080633` — `resa_customer_care_student_access_guard`
- `20261126121006` — `fix_resa_chat_permissions_and_admin_only_customer_care`
- `20261126121055` — `enable_student_private_messaging_to_approved_roles`
- `20261126173659` — `resa_engine_room_protected_module_states`
- `20261128063658` — `resa_passkey_attendance_and_website_cms_20261128070000`
- `20261128122729` — `resa_website_cms_video_seo_pages_20261128131500`
- `20261128122902` — `resa_website_media_upload_policy_path_fix_20261128123000`

## Root migration files whose exact version is not in the live registry

- `20261031000100` — `cbt_results_integration`
- `20261031000200` — `student_subject_result_uuid_default`
- `20261031153000` — `reuse_biometric_event_primary_key`
- `20261031170000` — `cbt_transfer_grade_alignment`
- `20261031171000` — `protect_transferred_cbt_exam_links`
- `20261102090000` — `school_contact_settings`
- `20261102130000` — `refresh_cbt_score_after_theory_marking`
- `20261105073000` — `staff_can_view_own_attendance`
- `20261105080000` — `enable_student_attendance_dashboard_realtime`
- `20261105090000` — `persist_parent_attendance_notification_preferences`
- `20261105100000` — `add_attendance_audit_fk_indexes`
- `20261105110000` — `scope_student_teaching_material_access_to_enrolment`
- `20261105120000` — `index_teaching_material_storage_path`
- `20261105150000` — `index_supabase_advisor_foreign_keys`
- `20261105160000` — `optimize_auth_rls_policy_initplans`
- `20261105170000` — `align_attendance_notifications_with_in_app_delivery`
- `20261110150000` — `resa_expand_background_push_events`
- `20261111104840` — `fix_jetab_engine_room_audit_delete`
- `20261111180000` — `jetab_engine_room_command_centre`
- `20261126132100` — `fix_resa_chat_permissions_and_admin_only_customer_care`
- `20261126132200` — `enable_student_private_messaging_to_approved_roles`
- `20261126190000` — `resa_unified_communication_centre_foundation`
- `20261126200000` — `resa_communication_policy_enforcement`
- `20261126203000` — `resa_announcement_channel_policy`
- `20261126210000` — `resa_announcement_role_visibility`
- `20261126213000` — `resa_customer_care_role_policy`
- `20261126220000` — `resa_secure_customer_care_chat_start`
- `20261126223000` — `resa_customer_care_student_access_guard`
- `20261128070000` — `resa_passkey_identity_attendance`
- `20261128123000` — `resa_website_media_upload_policy_path_fix`
- `20261128131500` — `resa_website_cms_video_seo_pages`

## Workspace-copy migration files whose exact version is not in the live registry

- `20261005000000` — `foundation_access`
- `20261027000000` — `cctv_monitoring`
- `20261027010000` — `staff_print_permissions`
- `20261027020000` — `restrict_unpublished_announcements`
- `20261027030000` — `secure_school_message_delivery`
- `20261029000000` — `results_publication_workflow`
- `20261029010000` — `teacher_assigned_results_access`
- `20261029020000` — `resa_teaching_materials_library`
- `20261029030000` — `resa_dashboard_chat`
- `20261029040000` — `resa_chat_message_notifications`
- `20261029050000` — `student_messaging_access_and_customer_care`
- `20261029060000` — `secure_customer_care_and_message_metadata`
- `20261029070000` — `allow_admin_customer_care_initiation`
- `20261029080000` — `restrict_internal_messaging_access_check`
- `20261029090000` — `harden_message_helper_search_paths`
- `20261029140000` — `admin_customer_care_toggle`
- `20261031090000` — `resa_profile_photos`
- `20261031100000` — `secure_published_assignment_visibility`
- `20261102010000` — `role_targeted_school_notifications`
- `20261104110000` — `student_assignment_submission_insert_policy`
- `20261104113000` — `secure_teacher_assignment_grading`
- `20261104130000` — `student_id_card_permissions`
- `20261104131000` — `student_id_card_photo_storage`
- `20261104133000` — `practical_assessment_support`
- `20261104134000` — `link_practical_grades_to_results`
- `20261104136000` — `allow_assigned_teachers_read_practical_scores`
- `20261104137000` — `allow_assigned_teachers_read_practical_evidence`
- `20261104138000` — `tighten_student_id_card_photo_access`
- `20261108111000` — `resa_atomic_student_class_enrolments`
- `20261108124000` — `resa_parent_staff_qr_id_cards`
- `20261108153000` — `atomic_verified_fee_receipts`
- `20261108170000` — `resa_admissions_external_cbt`
- `20261108220000` — `resa_secure_smart_access_safeguarding`
- `20261108230000` — `resa_drive_free_plan_upload_limit`
- `20261115110000` — `allow_school_visibility_for_resa_drive`
- `20261120100000` — `idempotent_verified_fee_payments`
- `20261120101500` — `require_active_membership_for_chat_access`
- `20261120103000` — `harden_parent_portal_access_helpers`
- `20261120110000` — `scope_teacher_student_record_access`
- `20261120120000` — `scope_child_collection_and_parent_qr`
- `20261120123000` — `scope_qr_attendance_operator`
- `20261120130000` — `parent_policies_use_hardened_helpers`

## Name-only reconciliation signal

After normalizing migration names (case and punctuation ignored):
- Unique names in live registry: **199**
- Unique names in root directory: **115**
- Unique names in workspace copy: **54**
- Live names with a root counterpart: **108**
- Live names with a workspace counterpart: **36**
- Live names with no counterpart in either directory: **55**

Names without a counterpart:
- `addsecureteachersuspension`
- `restrictteachersuspensionrpc`
- `addunsuspendschoolteacher`
- `restrictstudentresultvisibility`
- `secureschoolmessagecontactlookup`
- `pinresatestfunctionsearchpath`
- `addformteacherassignmentsandattendanceaccess`
- `supportpeoplelinkedformteachers`
- `resastudentpublishedmaterialfileaccess`
- `resascopestudentmaterialstoenrolledclass`
- `resarequireadmintopublishmaterials`
- `resadashboardchatwithadmincontrol`
- `resafixchatconversationschoolscope`
- `resavalidatechattargetmembership`
- `resaallowdirectchatwithadmin`
- `resaenablerealtimechatmessages`
- `enableresadrivevideoandfileuploads`
- `addstudentparentattendancereadpolicies`
- `restrictstudentandpeopledirectoryreads`
- `hardenbiometricprimarykeysandpublicrpc`
- `cbtexamtermlink`
- `cbtresulttransferaudit`
- `cbtresulttransferrpc`
- `cbtwrittenanswermarkingrpc`
- `studentcarduploadschoolfolder`
- `studentcardreadphotopolicy`
- `studentcarduploadschoolfolderfix`
- `resapracticalassessmentsupport`
- `linkpracticalgradestoacademicresults`
- `allowassignedteacherstoreadpracticalscores`
- `allowassignedteacherstoreadpracticalevidence`
- `restrictprivateresadrivemetadata`
- `allowannouncementchannelinschoolmessages`
- `addadminmanagedresachatgroups`
- `addsecureadmingroupcreationrpc`
- `allowparentmemberstoviewchatstatus`
- `allowparentadmindirectchat`
- `resachatmediaandperuserreadreceipts`
- `fixresachatmediastoragepolicyscope`
- `allowchatparticipantstoseereceipts`
- `fixresachatmediapathvalidation`
- `resaadmissionsexternalcbtfoundation`
- `hardenparentportalaccesshelpers20261120`
- `scopeteacherstudentrecordaccess20261120`
- `idempotentverifiedfeepayments20261120`
- `requireactivemembershipforchataccess20261120`
- `scopechildcollectionandparentqr20261120`
- `scopeqrattendanceoperator20261120`
- `parentpoliciesusehardenedhelpers20261120`
- `resaengineroomprotectedmodulestates`
- `resapasskeyattendanceandwebsitecms20261128070000`
- `resawebsitecmsvideoseopages20261128131500`
- `resawebsitemediauploadpolicypathfix20261128123000`
- `20261129100800optimizeresarlsauthinitplan`
- `20261129101000requirecurrentsessionteacherstudentaccess`

## Backup and recovery implications

The repository backup exporter excludes managed schemas including `auth`, `storage`, `supabase_migrations`, `vault`, `cron` and `net` from the PostgreSQL dump and handles selected Auth-user and Storage exports separately. That is a deliberate partial export, not a complete turnkey restore. The runbook does not provide evidence of a successful full restore rehearsal.

The missing exact migration sources, incomplete managed-schema export and absence of a verified restore rehearsal mean disaster-recovery readiness is **not yet certified**. Do not claim full handover readiness until the migration history is reconciled and a restore is rehearsed in an isolated project.

## Safe recovery plan

1. Preserve the live database and the current migration registry; do not reset or replay migrations.
2. For each missing version, search repository history, closed PR branches, deployment artifacts and documented manual SQL Editor changes.
3. Where a same-name migration exists under another timestamp, compare the full SQL content and its effects before deciding whether it is the same migration.
4. Recover the exact original SQL where possible. If exact recovery is impossible, create a documented reconstruction from the live schema with an explicit note that it is a reconstruction, not the original migration.
5. Build a clean isolated Supabase project from the reconciled migration set and perform a restore rehearsal, including Auth configuration, Storage bucket policies/objects, required secrets and Edge Function JWT settings.
6. Only after the rehearsal passes should the recovery runbook be marked complete.

No production schema or data was changed by this inventory.
