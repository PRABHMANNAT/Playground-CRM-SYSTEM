import { describe, expect, it, vi } from "vitest";
import { AuthService } from "../src/modules/auth/service.js";

describe("AuthService refresh token safety", () => {
  it("returns a deliberate 401 for malformed refresh tokens", async () => {
    const prisma = {
      refreshToken: {
        findFirst: vi.fn()
      }
    } as any;
    const env = {
      JWT_REFRESH_SECRET: "test-refresh-secret-with-enough-length"
    } as any;
    const auditService = { record: vi.fn() } as any;
    const service = new AuthService(prisma, env, auditService);

    await expect(service.refresh("not-a-jwt")).rejects.toMatchObject({
      statusCode: 401,
      code: "refresh_invalid"
    });
    expect(prisma.refreshToken.findFirst).not.toHaveBeenCalled();
  });
});
