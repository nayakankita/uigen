import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { jwtVerify } from "jose";

// ── Mocks ────────────────────────────────────────────────────────────────────

// auth.ts has `import "server-only"` at the top; neutralise it in tests.
vi.mock("server-only", () => ({}));

// Capture whatever token gets written to the cookie store.
const mockCookieSet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      set: mockCookieSet,
    }),
}));

// ── Helpers ──────────────────────────────────────────────────────────────────

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "development-secret-key"
);

/** Returns the token value passed to cookieStore.set(name, token, options). */
function capturedToken(): string {
  expect(mockCookieSet).toHaveBeenCalledOnce();
  return mockCookieSet.mock.calls[0][1] as string;
}

/** Returns the options object passed to cookieStore.set(). */
function capturedOptions(): Record<string, unknown> {
  return mockCookieSet.mock.calls[0][2] as Record<string, unknown>;
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe("createSession", () => {
  beforeEach(() => {
    mockCookieSet.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("sets the auth-token cookie", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    expect(mockCookieSet).toHaveBeenCalledOnce();
    expect(mockCookieSet.mock.calls[0][0]).toBe("auth-token");
  });

  test("cookie value is a valid HS256 JWT", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);
    expect(payload).toBeDefined();
  });

  test("JWT payload contains the correct userId and email", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-42", "alice@example.com");

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.userId).toBe("user-42");
    expect(payload.email).toBe("alice@example.com");
  });

  test("JWT expiry is approximately 7 days from now", async () => {
    const before = Date.now();
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");
    const after = Date.now();

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const expMs = (payload.exp as number) * 1000;

    expect(expMs).toBeGreaterThanOrEqual(before + sevenDaysMs - 5000);
    expect(expMs).toBeLessThanOrEqual(after + sevenDaysMs + 5000);
  });

  test("cookie has httpOnly flag set", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    expect(capturedOptions().httpOnly).toBe(true);
  });

  test("cookie has sameSite set to lax", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    expect(capturedOptions().sameSite).toBe("lax");
  });

  test("cookie path is /", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    expect(capturedOptions().path).toBe("/");
  });

  test("cookie expires property is a Date ~7 days in the future", async () => {
    const before = Date.now();
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");
    const after = Date.now();

    const expires = capturedOptions().expires as Date;
    expect(expires).toBeInstanceOf(Date);

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    expect(expires.getTime()).toBeGreaterThanOrEqual(before + sevenDaysMs - 5000);
    expect(expires.getTime()).toBeLessThanOrEqual(after + sevenDaysMs + 5000);
  });

  test("secure flag is false outside production", async () => {
    vi.stubEnv("NODE_ENV", "test");
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    expect(capturedOptions().secure).toBe(false);
  });

  test("secure flag is true in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    // Re-import after env change so the module sees the new value.
    vi.resetModules();
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    expect(capturedOptions().secure).toBe(true);
  });

  test("different users produce different JWT tokens", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "alice@example.com");
    const firstToken = capturedToken();

    mockCookieSet.mockClear();

    await createSession("user-2", "bob@example.com");
    const secondToken = capturedToken();

    expect(firstToken).not.toBe(secondToken);
  });

  test("handles special characters in email", async () => {
    const { createSession } = await import("@/lib/auth");
    const specialEmail = "user+tag@example.com";
    await createSession("user-1", specialEmail);

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.email).toBe(specialEmail);
  });

  test("handles userId with special characters", async () => {
    const { createSession } = await import("@/lib/auth");
    const specialUserId = "user-123_abc@domain";
    await createSession(specialUserId, "user@example.com");

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.userId).toBe(specialUserId);
  });

  test("handles very long userId", async () => {
    const { createSession } = await import("@/lib/auth");
    const longUserId = "a".repeat(1000);
    await createSession(longUserId, "user@example.com");

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.userId).toBe(longUserId);
  });

  test("handles very long email", async () => {
    const { createSession } = await import("@/lib/auth");
    const longEmail = "a".repeat(200) + "@example.com";
    await createSession("user-1", longEmail);

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.email).toBe(longEmail);
  });

  test("handles empty string userId", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("", "user@example.com");

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.userId).toBe("");
  });

  test("handles empty string email", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "");

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.email).toBe("");
  });

  test("JWT has iat (issued at) claim", async () => {
    const before = Math.floor(Date.now() / 1000);
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");
    const after = Math.ceil(Date.now() / 1000);

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.iat).toBeDefined();
    expect(payload.iat).toBeGreaterThanOrEqual(before);
    expect(payload.iat).toBeLessThanOrEqual(after);
  });

  test("JWT protected header has correct algorithm", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    const token = capturedToken();
    const { protectedHeader } = await jwtVerify(token, JWT_SECRET);

    expect(protectedHeader.alg).toBe("HS256");
  });

  test("expiresAt in payload is a valid ISO date string", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.expiresAt).toBeDefined();
    const expiresAt = new Date(payload.expiresAt as string);
    expect(expiresAt.toString()).not.toBe("Invalid Date");
  });

  test("multiple calls to createSession generate unique tokens", async () => {
    const { createSession } = await import("@/lib/auth");

    await createSession("user-1", "user@example.com");
    const firstToken = capturedToken();
    mockCookieSet.mockClear();

    // Wait 1ms to ensure different iat claim
    await new Promise(resolve => setTimeout(resolve, 1));

    await createSession("user-1", "user@example.com");
    const secondToken = capturedToken();

    expect(firstToken).not.toBe(secondToken);
  });

  test("handles unicode characters in userId", async () => {
    const { createSession } = await import("@/lib/auth");
    const unicodeUserId = "user-名前-αβγ-🚀";
    await createSession(unicodeUserId, "user@example.com");

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.userId).toBe(unicodeUserId);
  });

  test("handles unicode characters in email", async () => {
    const { createSession } = await import("@/lib/auth");
    const unicodeEmail = "用户@例え.jp";
    await createSession("user-1", unicodeEmail);

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.email).toBe(unicodeEmail);
  });

  test("cookie options include all required security attributes", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    const options = capturedOptions();

    expect(options).toHaveProperty("httpOnly");
    expect(options).toHaveProperty("secure");
    expect(options).toHaveProperty("sameSite");
    expect(options).toHaveProperty("expires");
    expect(options).toHaveProperty("path");
  });

  test("expiresAt in cookie options matches expiresAt in JWT payload", async () => {
    const { createSession } = await import("@/lib/auth");
    await createSession("user-1", "user@example.com");

    const token = capturedToken();
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const cookieExpires = capturedOptions().expires as Date;

    const payloadExpiresAt = new Date(payload.expiresAt as string);

    // Allow 1 second difference due to timing
    expect(Math.abs(cookieExpires.getTime() - payloadExpiresAt.getTime())).toBeLessThan(1000);
  });
});
