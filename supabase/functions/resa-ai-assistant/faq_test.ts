import { assertEquals } from "jsr:@std/assert@1";
import { localFaqAnswer } from "./faq.ts";

Deno.test("Ask RESA explains the school identity in local mode", () => {
  const answer = localFaqAnswer([{ role: "user", content: "What is RESA?" }]);
  assertEquals(answer.includes("Rhema Exploits Science Academy International"), true);
  assertEquals(answer.includes("Passion • Skills • Excellent Spirit"), true);
});

Deno.test("Ask RESA explains its available local capabilities", () => {
  const answer = localFaqAnswer([{ role: "user", content: "What can you do?" }]);
  assertEquals(answer.includes("verified school FAQs"), true);
  assertEquals(answer.includes("cannot access private student records"), true);
});


Deno.test("Ask RESA guides parents to published results without exposing private records", () => {
  const answer = localFaqAnswer([{ role: "user", content: "How do I check my child's result?" }]);
  assertEquals(answer.includes("Parent Dashboard"), true);
  assertEquals(answer.includes("published"), true);
  assertEquals(answer.includes("another learner's account"), true);
});

Deno.test("Ask RESA explains assigned-class attendance workflow", () => {
  const answer = localFaqAnswer([{ role: "user", content: "How do I record class attendance?" }]);
  assertEquals(answer.includes("Form Teacher & Attendance"), true);
  assertEquals(answer.includes("active assignments"), true);
});

Deno.test("Ask RESA explains RESA Drive safe upload visibility", () => {
  const answer = localFaqAnswer([{ role: "user", content: "How do I upload a photo to RESA Drive?" }]);
  assertEquals(answer.includes("Administrators only"), true);
  assertEquals(answer.includes("Preview or Download"), true);
});


Deno.test("Ask RESA uses verified public school profile for contact questions", () => {
  const answer = localFaqAnswer([{ role: "user", content: "What is the school address and admissions phone?" }], {
    name: "RHEMA EXPLOITS SCIENCE ACADEMY INT’L",
    address: "1 Smiling George Way, Benin City, Nigeria",
    admissionsPhone: "08052159511",
  });
  assertEquals(answer.includes("1 Smiling George Way"), true);
  assertEquals(answer.includes("08052159511"), true);
});

Deno.test("Ask RESA explains student ID card workflow", () => {
  const answer = localFaqAnswer([{ role: "user", content: "How do I print a student ID card?" }]);
  assertEquals(answer.includes("Student ID Cards"), true);
  assertEquals(answer.includes("preview"), true);
});

Deno.test("Ask RESA explains CBT publishing workflow", () => {
  const answer = localFaqAnswer([{ role: "user", content: "How can a teacher publish a CBT exam?" }]);
  assertEquals(answer.includes("Examinations"), true);
  assertEquals(answer.includes("Student CBT"), true);
});


Deno.test("Ask RESA uses verified public school profile for contact questions", () => {
  const answer = localFaqAnswer([{ role: "user", content: "What is the school address and admissions phone?" }], {
    name: "RHEMA EXPLOITS SCIENCE ACADEMY INT’L",
    address: "1 Smiling George Way, Benin City, Nigeria",
    admissionsPhone: "08052159511",
  });
  assertEquals(answer.includes("1 Smiling George Way"), true);
  assertEquals(answer.includes("08052159511"), true);
});

Deno.test("Ask RESA explains student ID card workflow", () => {
  const answer = localFaqAnswer([{ role: "user", content: "How do I print a student ID card?" }]);
  assertEquals(answer.includes("Student ID Cards"), true);
  assertEquals(answer.includes("preview"), true);
});

Deno.test("Ask RESA explains CBT publishing workflow", () => {
  const answer = localFaqAnswer([{ role: "user", content: "How can a teacher publish a CBT exam?" }]);
  assertEquals(answer.includes("Examinations"), true);
  assertEquals(answer.includes("Student CBT"), true);
});


Deno.test("Ask RESA distinguishes class enrolment from new admission enquiries", () => {
  const answer = localFaqAnswer([{ role: "user", content: "How do I enrol an existing student in a class?" }]);
  assertEquals(answer.includes("Class Enrolments"), true);
  assertEquals(answer.includes("duplicate student record"), true);
});
