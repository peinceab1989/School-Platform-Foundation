type RecordValue = Record<string, unknown>;

export function canParentUseAutoReply(control: unknown): boolean {
  if (!control || typeof control !== "object" || Array.isArray(control)) return false;
  const row = control as RecordValue;
  if (row.is_enabled !== true || !row.settings || typeof row.settings !== "object" || Array.isArray(row.settings)) return false;
  const settings = row.settings as RecordValue;
  const policy = settings.ai_governance;
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) return false;
  const governance = policy as RecordValue;
  const roles = governance.allowed_roles;
  const capabilities = governance.capabilities;
  return governance.assistant_enabled === true &&
    governance.parent_customer_care_auto_reply_enabled === true &&
    Array.isArray(roles) && roles.includes("parent") &&
    Array.isArray(capabilities) && capabilities.includes("parent_customer_care");
}
