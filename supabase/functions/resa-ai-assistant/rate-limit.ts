export async function createRateLimitFingerprint(
  userId: string | null,
  ipAddress: string,
  userAgent: string,
): Promise<string> {
  const identity = userId
    ? `user:${userId}`
    : `public:${ipAddress.slice(0, 128)}:${userAgent.slice(0, 256)}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
