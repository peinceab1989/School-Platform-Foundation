export type AiGovernance = {
  assistant_enabled: boolean;
  external_provider_enabled: boolean;
  allowed_roles: string[];
  capabilities: string[];
  action_execution_enabled: boolean;
  require_human_approval: string[];
};

const DEFAULTS: AiGovernance = {
  assistant_enabled: true,
  external_provider_enabled: false,
  allowed_roles: ["visitor", "parent", "student", "teacher", "staff", "admin"],
  capabilities: [
    "answer_questions",
    "explain_lessons",
    "summarise_public_information",
    "prepare_task_plans",
    "draft_content",
    "website_draft_assistance",
    "practice_drills_support",
    "parent_customer_care",
    "attendance_parent_follow_up",
  ],
  action_execution_enabled: false,
  require_human_approval: [
    "publish_content",
    "send_messages",
    "change_permissions",
    "financial_operations",
    "modify_student_records",
    "delete_records",
    "change_school_settings",
  ],
};

export function normaliseAiGovernance(value: unknown): AiGovernance {
  const settings = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const candidate = settings.ai_governance && typeof settings.ai_governance === "object" && !Array.isArray(settings.ai_governance)
    ? settings.ai_governance as Record<string, unknown>
    : settings;
  const strings = (input: unknown, fallback: string[]) => Array.isArray(input)
    ? input.filter((item): item is string => typeof item === "string" && item.length > 0 && item.length <= 80).slice(0, 40)
    : fallback;
  return {
    assistant_enabled: candidate.assistant_enabled !== false,
    external_provider_enabled: candidate.external_provider_enabled === true,
    allowed_roles: strings(candidate.allowed_roles, DEFAULTS.allowed_roles),
    capabilities: strings(candidate.capabilities, DEFAULTS.capabilities),
    action_execution_enabled: candidate.action_execution_enabled === true,
    require_human_approval: strings(candidate.require_human_approval, DEFAULTS.require_human_approval),
  };
}

export function roleCanUseAi(policy: AiGovernance, role: string): boolean {
  return policy.assistant_enabled && policy.allowed_roles.includes(role);
}

export function canExecuteActions(policy: AiGovernance): boolean {
  // Reserved for a future tool gateway. No action executor is currently wired to Ask RESA.
  return policy.action_execution_enabled === true;
}

export function hasVerifiedAiGovernanceControl(
  control: unknown,
  lookupFailed = false,
): control is { is_enabled: boolean; settings: unknown } {
  if (
    lookupFailed ||
    control === null ||
    typeof control !== "object" ||
    Array.isArray(control)
  ) return false;

  const record = control as Record<string, unknown>;
  if (typeof record.is_enabled !== "boolean" || !record.settings ||
      typeof record.settings !== "object" || Array.isArray(record.settings)) {
    return false;
  }

  const settings = record.settings as Record<string, unknown>;
  const policy = settings.ai_governance;
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) return false;

  const governance = policy as Record<string, unknown>;
  return typeof governance.assistant_enabled === "boolean" &&
    typeof governance.external_provider_enabled === "boolean" &&
    Array.isArray(governance.allowed_roles) &&
    Array.isArray(governance.capabilities) &&
    typeof governance.action_execution_enabled === "boolean" &&
    Array.isArray(governance.require_human_approval);
}
