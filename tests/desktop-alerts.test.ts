import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { Logger } from "pino";
import type { AppEnv } from "../src/config/env.js";
import { chromePushEndpoint, DesktopAlertsService } from "../src/modules/desktop-alerts/service.js";
import { desktopAlertPath } from "../shared/desktop-alerts.js";

function fixture() {
  const db = {
    projectMember: {
      findMany: vi.fn().mockResolvedValue([{ userId: "recipient" }]),
      findFirst: vi.fn().mockResolvedValue(null),
    },
    desktopAlert: { create: vi.fn(), createMany: vi.fn() },
  };
  const prisma = db as unknown as PrismaClient;
  return { db, prisma, service: new DesktopAlertsService(prisma, {} as AppEnv, {} as Logger) };
}

describe("Desktop alerts", () => {
  it("queues direct messages for conversation members other than the sender", async () => {
    const { db, prisma, service } = fixture();
    await service.recordChat(prisma, { projectId: "project", key: "dm:sender:recipient", kind: "direct", memberIds: ["sender", "recipient"] }, "sender");
    expect(db.projectMember.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        projectId: "project",
        isActive: true,
        userId: { not: "sender", in: ["sender", "recipient"] },
      }),
    }));
    expect(db.desktopAlert.createMany).toHaveBeenCalledWith({
      data: [{ userId: "recipient", projectId: "project", kind: "chat", target: "dm:sender:recipient" }],
    });
  });

  it("only queues task alerts for active assignees other than the assigning member", async () => {
    const { db, prisma, service } = fixture();
    await service.recordTask(prisma, "project", "assignee", "task", "prabh");
    expect(db.projectMember.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        projectId: "project",
        isActive: true,
        userId: { not: "assignee" },
        user: expect.objectContaining({ isActive: true, founderKey: "prabh" }),
      }),
    }));
    expect(db.desktopAlert.create).not.toHaveBeenCalled();
    db.projectMember.findFirst.mockResolvedValueOnce({ userId: "recipient" });
    await service.recordTask(prisma, "project", "sender", "task", "prabh");
    expect(db.desktopAlert.create).toHaveBeenCalledWith({
      data: { userId: "recipient", projectId: "project", kind: "task", target: "task" },
    });
  });

  it("limits delivery endpoints to Chrome and encodes conversation identifiers", () => {
    for (const valid of ["https://fcm.googleapis.com/fcm/send/token-1", "https://fcm.googleapis.com/wp/token:2"]) {
      expect(chromePushEndpoint.safeParse(valid).success).toBe(true);
    }
    for (const invalid of ["http://fcm.googleapis.com/wp/token", "https://fcm.googleapis.com.example.net/wp/token", "https://fcm.googleapis.com/wp/../target", "https://127.0.0.1/wp/token"]) {
      expect(chromePushEndpoint.safeParse(invalid).success).toBe(false);
    }
    expect(desktopAlertPath({ id: "event", kind: "chat", target: "dm:adi:veer" })).toBe("/team-chat?channel=dm%3Aadi%3Aveer");
  });
});
