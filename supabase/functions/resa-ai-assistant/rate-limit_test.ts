import { assertEquals } from "jsr:@std/assert@1";
import { createRateLimitFingerprint } from "./rate-limit.ts";

Deno.test("rate-limit fingerprints are 64-character lowercase SHA-256 hex", async () => {
  const fingerprint = await createRateLimitFingerprint(null, "127.0.0.1", "Chrome");
  assertEquals(/^[0-9a-f]{64}$/.test(fingerprint), true);
});

Deno.test("a signed-in user fingerprint is stable across IP and user-agent changes", async () => {
  assertEquals(
    await createRateLimitFingerprint("user-1", "127.0.0.1", "Chrome"),
    await createRateLimitFingerprint("user-1", "192.0.2.1", "Firefox"),
  );
});

Deno.test("public fingerprints are bound to IP and user-agent", async () => {
  const first = await createRateLimitFingerprint(null, "127.0.0.1", "Chrome");
  const second = await createRateLimitFingerprint(null, "127.0.0.1", "Firefox");
  assertEquals(first === second, false);
});
