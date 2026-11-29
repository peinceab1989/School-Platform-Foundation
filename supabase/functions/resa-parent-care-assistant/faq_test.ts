import { assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { resolveParentCareReply } from "./faq.ts";

Deno.test("parent care FAQ gives safe admissions and payment guidance", () => {
  const admission = resolveParentCareReply("When will I get my admission form number?");
  assertEquals(admission.topic, "admissions");
  assertStringIncludes(admission.answer, "successfully verified");
  const payment = resolveParentCareReply("Has my Paystack transfer been confirmed?");
  assertEquals(payment.topic, "payments");
  assertStringIncludes(payment.answer, "server verifies it");
});

Deno.test("private learner records are handed to authorised staff", () => {
  const result = resolveParentCareReply("Please send my child's examination results.");
  assertEquals(result.topic, "academic_records");
  assertEquals(result.escalated, true);
  assertStringIncludes(result.answer, "cannot access or disclose private student records");
});

Deno.test("urgent safeguarding messages are escalated immediately", () => {
  const result = resolveParentCareReply("My child is in danger and needs urgent help.");
  assertEquals(result.topic, "urgent_handoff");
  assertEquals(result.escalated, true);
  assertStringIncludes(result.answer, "urgent human attention");
});

Deno.test("unknown requests receive transparent human handoff", () => {
  const result = resolveParentCareReply("Can you approve a special exception for me?");
  assertEquals(result.topic, "needs_human");
  assertEquals(result.escalated, true);
  assertStringIncludes(result.answer, "visible to the school team");
});

Deno.test("attendance replies never excuse or edit an absence", () => {
  const result = resolveParentCareReply("My child is absent today.");
  assertEquals(result.topic, "attendance");
  assertEquals(result.escalated, true);
  assertStringIncludes(result.answer, "does not alter attendance");
});
