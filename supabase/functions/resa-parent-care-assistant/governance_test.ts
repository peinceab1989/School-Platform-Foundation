import { assertEquals } from "jsr:@std/assert@1";
import { canParentUseAutoReply } from "./governance.ts";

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
