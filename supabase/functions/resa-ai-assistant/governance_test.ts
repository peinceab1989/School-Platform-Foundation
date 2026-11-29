import { assertEquals } from "jsr:@std/assert@1";
import { canExecuteActions, hasVerifiedAiGovernanceControl, normaliseAiGovernance, roleCanUseAi } from "./governance.ts";

Deno.test("governance defaults to advisory-only and provider-off", () => {
  const policy = normaliseAiGovernance(null);
  assertEquals(policy.external_provider_enabled, false);
  assertEquals(policy.action_execution_enabled, false);
  assertEquals(canExecuteActions(policy), false);
  assertEquals(roleCanUseAi(policy, "visitor"), true);
});

Deno.test("Engine Room can disable assistant and restrict roles", () => {
  const policy = normaliseAiGovernance({
    ai_governance: { assistant_enabled: false, allowed_roles: ["admin"] },
  });
  assertEquals(roleCanUseAi(policy, "admin"), false);
  assertEquals(roleCanUseAi(policy, "student"), false);
});

Deno.test("provider and action execution require explicit booleans", () => {
  const policy = normaliseAiGovernance({
    ai_governance: { external_provider_enabled: "true", action_execution_enabled: 1 },
  });
  assertEquals(policy.external_provider_enabled, false);
  assertEquals(canExecuteActions(policy), false);
});

Deno.test("Engine Room governance lookup fails closed when unavailable or malformed", () => {
  assertEquals(hasVerifiedAiGovernanceControl(null), false);
  assertEquals(hasVerifiedAiGovernanceControl({ is_enabled: true }, true), false);
  assertEquals(hasVerifiedAiGovernanceControl({ settings: {} }), false);
  assertEquals(hasVerifiedAiGovernanceControl({ is_enabled: true, settings: {} }), false);
  assertEquals(hasVerifiedAiGovernanceControl({
    is_enabled: true,
    settings: { ai_governance: { assistant_enabled: true } },
  }), false);
  assertEquals(hasVerifiedAiGovernanceControl({
    is_enabled: true,
    settings: {
      ai_governance: {
        assistant_enabled: true,
        external_provider_enabled: false,
        allowed_roles: ["visitor"],
        capabilities: ["answer_questions"],
        action_execution_enabled: false,
        require_human_approval: ["send_messages"],
      },
    },
  }), true);
});
