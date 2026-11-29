import { assertEquals } from "jsr:@std/assert@1";
import { canParentUseAutoReply, isWithinHumanAvailabilityWindow } from "./governance.ts";

const valid = {
  is_enabled: true,
  settings: {
    ai_governance: {
      assistant_enabled: true,
      parent_customer_care_auto_reply_enabled: true,
      allowed_roles: ["parent", "admin"],
      capabilities: ["parent_customer_care"],
    },
  },
};

Deno.test("parent auto replies require every Engine Room control", () => {
  assertEquals(canParentUseAutoReply(valid), true);
  assertEquals(canParentUseAutoReply(null), false);
  assertEquals(canParentUseAutoReply({ is_enabled: false, settings: valid.settings }), false);
  assertEquals(canParentUseAutoReply({ is_enabled: true, settings: {} }), false);
  assertEquals(canParentUseAutoReply({
    is_enabled: true,
    settings: { ai_governance: { ...valid.settings.ai_governance, parent_customer_care_auto_reply_enabled: false } },
  }), false);
  assertEquals(canParentUseAutoReply({
    is_enabled: true,
    settings: { ai_governance: { ...valid.settings.ai_governance, allowed_roles: ["admin"] } },
  }), false);
  assertEquals(canParentUseAutoReply({
    is_enabled: true,
    settings: { ai_governance: { ...valid.settings.ai_governance, capabilities: ["answer_questions"] } },
  }), false);
});

Deno.test("automated parent replies defer during published human availability", () => {
  const schedule = {
    availability_enabled: true,
    availability_days: [1, 2, 3, 4, 5],
    availability_start: "08:00:00",
    availability_end: "16:00:00",
    timezone: "Africa/Lagos",
  };
  // Monday 10:00 a.m. Lagos time.
  assertEquals(isWithinHumanAvailabilityWindow(schedule, new Date("2026-11-30T09:00:00.000Z")), true);
  // Monday 5:00 p.m. Lagos time.
  assertEquals(isWithinHumanAvailabilityWindow(schedule, new Date("2026-11-30T16:00:00.000Z")), false);
  // Saturday 10:00 a.m. Lagos time.
  assertEquals(isWithinHumanAvailabilityWindow(schedule, new Date("2026-11-28T09:00:00.000Z")), false);
  assertEquals(isWithinHumanAvailabilityWindow({ ...schedule, availability_enabled: false }), false);
  assertEquals(isWithinHumanAvailabilityWindow({ ...schedule, timezone: "Invalid/Timezone" }), null);
});
