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

export function isWithinHumanAvailabilityWindow(
  availability: unknown,
  now: Date = new Date(),
): boolean | null {
  if (!availability || typeof availability !== "object" || Array.isArray(availability)) return null;
  const schedule = availability as RecordValue;
  if (schedule.availability_enabled === false) return false;
  if (schedule.availability_enabled !== true || !Array.isArray(schedule.availability_days)) return null;
  const start = typeof schedule.availability_start === "string" ? schedule.availability_start.slice(0, 5) : "";
  const end = typeof schedule.availability_end === "string" ? schedule.availability_end.slice(0, 5) : "";
  const timePattern = /^(?:[01]\\d|2[0-3]):[0-5]\\d$/;
  if (!timePattern.test(start) || !timePattern.test(end)) return null;
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);
  const startValue = startHour * 60 + startMinute;
  const endValue = endHour * 60 + endMinute;
  if (startValue >= endValue) return null;
  const timezone = typeof schedule.timezone === "string" && schedule.timezone.trim()
    ? schedule.timezone
    : "Africa/Lagos";
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
    const day = ({ Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 } as Record<string, number>)[get("weekday")];
    if (!day || !schedule.availability_days.includes(day)) return false;
    const minute = Number(get("hour")) * 60 + Number(get("minute"));
    return minute >= startValue && minute < endValue;
  } catch {
    return null;
  }
}
