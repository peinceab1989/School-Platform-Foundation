-- JETAB Engine Room governance for the shared RESA AI / Ask RESA platform.
-- Additive registry entry. Existing module settings and school data are preserved.

insert into public.nexus_module_controls (module_key, display_name, is_enabled, settings)
values (
  'resa_ai_platform',
  'RESA AI and Ask RESA governed intelligence',
  true,
  jsonb_build_object(
    'category', 'Artificial Intelligence',
    'surface', 'RESA Public Website and Portal',
    'enforcement_state', 'edge_function_enforced',
    'health_state', 'unknown',
    'ai_governance', jsonb_build_object(
      'assistant_enabled', true,
      'external_provider_enabled', false,
      'allowed_roles', jsonb_build_array('visitor','parent','student','teacher','staff','admin'),
      'capabilities', jsonb_build_array('answer_questions','explain_lessons','summarise_public_information','prepare_task_plans','draft_content','website_draft_assistance','practice_drills_support'),
      'action_execution_enabled', false,
      'require_human_approval', jsonb_build_array('publish_content','send_messages','change_permissions','financial_operations','modify_student_records','delete_records','change_school_settings'),
      'provider_policy', 'Engine Room opt-in AND server environment opt-in are both required',
      'execution_policy', 'Advisory and draft-only until individually authorised server-side tools are implemented'
    )
  )
)
on conflict (module_key) do update
set settings = coalesce(public.nexus_module_controls.settings, '{}'::jsonb) ||
  jsonb_build_object(
    'category', 'Artificial Intelligence',
    'surface', 'RESA Public Website and Portal',
    'enforcement_state', 'edge_function_enforced',
    'ai_governance', coalesce(public.nexus_module_controls.settings->'ai_governance', '{}'::jsonb) ||
      excluded.settings->'ai_governance'
  );

comment on table public.nexus_module_controls is
  'JETAB Engine Room module registry. RESA AI policy is stored under settings.ai_governance and enforced server-side by resa-ai-assistant.';
