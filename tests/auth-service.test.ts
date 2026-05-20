import { describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import { AuthService } from "../src/modules/auth/service.js";

const env = {
  JWT_ACCESS_SECRET: "test-access-secret-with-enough-length",
  JWT_REFRESH_SECRET: "test-refresh-secret-with-enough-length",
  JWT_ACCESS_TTL: "15m",
  JWT_REFRESH_TTL: "30d",
  PASSWORD_HASH_COST: 8,
  SIGNUP_MODE: "open",
  SIGNUP_ALLOWED_EMAIL_DOMAINS: ""
} as any;

function createRefreshToken(payload: Record<string, unknown>) {
  return jwt.sign({ typ: "refresh", ...payload }, env.JWT_REFRESH_SECRET, { expiresIn: "30d" });
}

describe("AuthService refresh token safety", () => {
  it("normalizes signup and login emails before policy and lookup checks", async () => {
    const prisma = {
      user: {
        findFirst: vi.fn(async () => null),
        findMany: vi.fn(async () => []),
        create: vi.fn(async (args) => ({
          id: "user-1",
          orgId: args.data.orgId,
          email: args.data.email,
          displayName: args.data.displayName,
          globalRole: args.data.globalRole,
          workspaceRoleDefault: args.data.workspaceRoleDefault
        }))
      },
      organization: {
        create: vi.fn(async () => ({ id: "org-1", name: "Acme", slug: "acme" }))
      },
      refreshToken: { create: vi.fn(async () => undefined) }
    } as any;
    const service = new AuthService(
      prisma,
      { ...env, SIGNUP_MODE: "invite_only", SIGNUP_ALLOWED_EMAIL_DOMAINS: "trusted.example" },
      { record: vi.fn() } as any
    );

    await service.signup({
      orgName: "Acme",
      email: " Owner@Trusted.Example ",
      password: "Password123!",
      displayName: "Owner"
    });

    expect(prisma.user.findFirst).toHaveBeenCalledWith({ where: { email: "owner@trusted.example" } });
    expect(prisma.user.create.mock.calls[0][0].data.email).toBe("owner@trusted.example");

    await expect(service.login({ email: " Owner@Trusted.Example ", password: "Password123!" })).rejects.toMatchObject({
      statusCode: 401,
      code: "invalid_credentials"
    });
    expect(prisma.user.findMany).toHaveBeenCalledWith({ where: { email: "owner@trusted.example", isActive: true } });
  });

  it("blocks public signup when signup mode is disabled before creating orgs or users", async () => {
    const prisma = {
      user: { findFirst: vi.fn() },
      organization: { create: vi.fn() },
      refreshToken: { create: vi.fn() }
    } as any;
    const service = new AuthService(
      prisma,
      { ...env, SIGNUP_MODE: "disabled" },
      { record: vi.fn() } as any
    );

    await expect(
      service.signup({
        orgName: "Blocked Org",
        email: "owner@example.com",
        password: "Password123!",
        displayName: "Owner"
      })
    ).rejects.toMatchObject({
      statusCode: 403,
      code: "signup_disabled"
    });

    expect(prisma.user.findFirst).not.toHaveBeenCalled();
    expect(prisma.organization.create).not.toHaveBeenCalled();
  });

  it("enforces invite-only signup domain allowlist before creating orgs or users", async () => {
    const prisma = {
      user: { findFirst: vi.fn() },
      organization: { create: vi.fn() },
      refreshToken: { create: vi.fn() }
    } as any;
    const service = new AuthService(
      prisma,
      { ...env, SIGNUP_MODE: "invite_only", SIGNUP_ALLOWED_EMAIL_DOMAINS: "trusted.example" },
      { record: vi.fn() } as any
    );

    await expect(
      service.signup({
        orgName: "Blocked Org",
        email: "owner@untrusted.example",
        password: "Password123!",
        displayName: "Owner"
      })
    ).rejects.toMatchObject({
      statusCode: 403,
      code: "signup_invite_required"
    });

    expect(prisma.user.findFirst).not.toHaveBeenCalled();
    expect(prisma.organization.create).not.toHaveBeenCalled();
  });

  it("returns a deliberate 401 for malformed refresh tokens", async () => {
    const prisma = {
      refreshToken: {
        findFirst: vi.fn()
      }
    } as any;
    const auditService = { record: vi.fn() } as any;
    const service = new AuthService(prisma, env, auditService);

    await expect(service.refresh("not-a-jwt")).rejects.toMatchObject({
      statusCode: 401,
      code: "refresh_invalid"
    });
    expect(prisma.refreshToken.findFirst).not.toHaveBeenCalled();
  });

  it("rotates refresh tokens atomically and reissues roles from current active user state", async () => {
    const token = createRefreshToken({
      userId: "user-1",
      orgId: "org-1",
      workspaceRoleDefault: "dev",
      globalRole: "member"
    });
    const prisma = {
      refreshToken: {
        findFirst: vi.fn(async () => ({
          id: "refresh-1",
          userId: "user-1",
          orgId: "org-1",
          revokedAt: null,
          expiresAt: new Date(Date.now() + 60_000)
        })),
        updateMany: vi.fn(async () => ({ count: 1 })),
        create: vi.fn(async () => undefined)
      },
      user: {
        findFirst: vi.fn(async () => ({
          id: "user-1",
          orgId: "org-1",
          workspaceRoleDefault: "manager",
          globalRole: "owner",
          isActive: true
        }))
      }
    } as any;
    const service = new AuthService(prisma, env, { record: vi.fn() } as any);

    const result = await service.refresh(token);
    const accessPayload = jwt.decode(result.accessToken) as Record<string, unknown>;

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { id: "refresh-1", revokedAt: null },
      data: { revokedAt: expect.any(Date) }
    });
    expect(accessPayload.workspaceRoleDefault).toBe("manager");
    expect(accessPayload.globalRole).toBe("owner");
    expect(accessPayload.typ).toBe("access");
    const refreshPayload = jwt.decode(result.refreshToken) as Record<string, unknown>;
    expect(refreshPayload.typ).toBe("refresh");
  });

  it("rejects access-token typed JWTs at the refresh endpoint even if secrets are accidentally equal", async () => {
    const sharedSecretEnv = {
      ...env,
      JWT_ACCESS_SECRET: "same-test-secret-with-enough-length",
      JWT_REFRESH_SECRET: "same-test-secret-with-enough-length"
    };
    const accessToken = jwt.sign(
      {
        typ: "access",
        userId: "user-1",
        orgId: "org-1",
        workspaceRoleDefault: "manager",
        globalRole: "owner"
      },
      sharedSecretEnv.JWT_ACCESS_SECRET,
      { expiresIn: "15m" }
    );
    const prisma = {
      refreshToken: {
        findFirst: vi.fn(),
        updateMany: vi.fn(),
        create: vi.fn()
      },
      user: {
        findFirst: vi.fn()
      }
    } as any;
    const service = new AuthService(prisma, sharedSecretEnv, { record: vi.fn() } as any);

    await expect(service.refresh(accessToken)).rejects.toMatchObject({
      statusCode: 401,
      code: "refresh_invalid"
    });
    expect(prisma.refreshToken.findFirst).not.toHaveBeenCalled();
  });

  it("rejects refresh tokens when conditional rotation loses the race", async () => {
    const token = createRefreshToken({
      userId: "user-1",
      orgId: "org-1",
      workspaceRoleDefault: "manager",
      globalRole: "owner"
    });
    const prisma = {
      refreshToken: {
        findFirst: vi.fn(async () => ({
          id: "refresh-1",
          userId: "user-1",
          orgId: "org-1",
          revokedAt: null,
          expiresAt: new Date(Date.now() + 60_000)
        })),
        updateMany: vi.fn(async () => ({ count: 0 })),
        create: vi.fn()
      },
      user: {
        findFirst: vi.fn()
      }
    } as any;
    const service = new AuthService(prisma, env, { record: vi.fn() } as any);

    await expect(service.refresh(token)).rejects.toMatchObject({
      statusCode: 401,
      code: "refresh_reused"
    });
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
    expect(prisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it("rejects refresh records that do not match the signed token subject", async () => {
    const token = createRefreshToken({
      userId: "user-1",
      orgId: "org-1",
      workspaceRoleDefault: "manager",
      globalRole: "owner"
    });
    const prisma = {
      refreshToken: {
        findFirst: vi.fn(async () => ({
          id: "refresh-1",
          userId: "user-2",
          orgId: "org-1",
          revokedAt: null,
          expiresAt: new Date(Date.now() + 60_000)
        })),
        updateMany: vi.fn(),
        create: vi.fn()
      },
      user: {
        findFirst: vi.fn()
      }
    } as any;
    const service = new AuthService(prisma, env, { record: vi.fn() } as any);

    await expect(service.refresh(token)).rejects.toMatchObject({
      statusCode: 401,
      code: "refresh_invalid"
    });
    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it("does not return inactive users from getMe", async () => {
    const prisma = {
      user: {
        findFirst: vi.fn(async () => null)
      }
    } as any;
    const service = new AuthService(prisma, env, { record: vi.fn() } as any);

    await expect(service.getMe("inactive-user-1")).rejects.toMatchObject({
      statusCode: 404,
      code: "user_not_found"
    });
    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: { id: "inactive-user-1", isActive: true }
    });
  });
});
