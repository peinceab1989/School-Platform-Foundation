import { assertEquals } from "jsr:@std/assert@1";
import { localFaqAnswer } from "./faq.ts";

Deno.test("Ask RESA explains the school identity in local mode", () => {
  const answer = localFaqAnswer([{ role: "user", content: "What is RESA?" }]);
  assertEquals(answer.includes("Rhema Exploits Science Academy International"), true);
  assertEquals(answer.includes("Passion • Skills • Excellent Spirit"), true);
});

Deno.test("Ask RESA explains its available local capabilities", () => {
  const answer = localFaqAnswer([{ role: "user", content: "What can you do?" }]);
  assertEquals(answer.includes("public school information"), true);
  assertEquals(answer.includes("cannot access private student records"), true);
});
