import { Prisma, type PrismaClient, type TeamThread } from "@prisma/client";
import type { Logger } from "pino";
import webPush from "web-push";
import { z } from "zod";
import type { AppEnv } from "../../config/env.js";
import { desktopAlertPath, type DesktopAlert } from "../../../shared/desktop-alerts.js";

const recentMs = 2 * 60_000;
const pushTtl = 300;
const membership = { isActive: true, projectRole: { not: "client" }, user: { isActive: true, workspaceRoleDefault: { not: "client" } } } satisfies Prisma.ProjectMemberWhereInput;

// Accept Chrome's push service only. A subscription must not be able to make the
// server request arbitrary URLs or follow redirects to a different host.
export const chromePushEndpoint = z.string().max(2048).regex(/^https:\/\/fcm\.googleapis\.com\/(?:fcm\/send|wp)\/[a-zA-Z0-9_-][a-zA-Z0-9_:\-.]*$/);
export const desktopSubscription = z.object({
  endpoint: chromePushEndpoint,
  keys: z.object({
    p256dh: z.string().regex(/^[a-zA-Z0-9_-]{87}$/),
    auth: z.string().regex(/^[a-zA-Z0-9_-]{22}$/),
  }).strict(),
}).strict();

export class DesktopAlertsService {
  private readonly vapid?: { subject: string; publicKey: string; privateKey: string };

  constructor(private readonly db: PrismaClient, env: AppEnv, private readonly logger: Logger) {
    const { DESKTOP_PUSH_VAPID_PUBLIC_KEY: publicKey, DESKTOP_PUSH_VAPID_PRIVATE_KEY: privateKey, DESKTOP_PUSH_VAPID_SUBJECT: subject } = env;
    if (publicKey && privateKey && subject) this.vapid = { subject, publicKey, privateKey };
  }

  get publicKey() { return this.vapid?.publicKey ?? null; }

  async subscribe(userId: string, input: z.infer<typeof desktopSubscription>) {
    const existing = await this.db.desktopPushSubscription.findUnique({ where: { endpoint: input.endpoint } });
    if (existing?.userId === userId && existing.p256dh === input.keys.p256dh && existing.auth === input.keys.auth) return;
    const data = { userId, ...input.keys };
    await this.db.desktopPushSubscription.upsert({
      where: { endpoint: input.endpoint },
      create: { endpoint: input.endpoint, ...data },
      update: { ...data, createdAt: new Date() },
    });
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.db.desktopPushSubscription.deleteMany({ where: { userId, endpoint } });
  }

  async recent(projectId: string, userId: string) {
    const now = new Date();
    const events = await this.db.desktopAlert.findMany({
      where: { projectId, userId, createdAt: { gte: new Date(now.getTime() - recentMs) } },
      select: { id: true, kind: true, target: true, body: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 250,
    });
    return events.reverse();
  }

  async recordChat(db: Prisma.TransactionClient, thread: Pick<TeamThread, "projectId" | "key" | "kind" | "memberIds">, sender: string) {
    if (thread.kind !== "channel" && thread.memberIds.length <= 1) return;
    const recipients = await db.projectMember.findMany({
      where: { ...membership, projectId: thread.projectId, userId: { not: sender, ...(thread.kind === "channel" ? {} : { in: thread.memberIds }) } },
      select: { userId: true },
    });
    if (recipients.length) await db.desktopAlert.createMany({
      data: recipients.map(({ userId }) => ({ userId, projectId: thread.projectId, kind: "chat", target: thread.key })),
    });
  }

  async recordTask(db: Prisma.TransactionClient, projectId: string, actor: string, taskId: string, owner: string) {
    const recipient = await db.projectMember.findFirst({
      where: { ...membership, projectId, userId: { not: actor }, user: { ...membership.user, founderKey: owner } },
      select: { userId: true },
    });
    if (recipient) await db.desktopAlert.create({ data: { userId: recipient.userId, projectId, kind: "task", target: taskId } });
  }

  async deliver() {
    await this.recordDuePriorityMeetings();
    if (!this.vapid) return;
    const pending = await this.db.$queryRaw<Array<DesktopAlert & { user_id: string; project_id: string; created_at: Date }>>(Prisma.sql`
      UPDATE desktop_alerts a
      SET push_after = NOW() + INTERVAL '30 seconds', attempts = attempts + 1
      FROM (
        SELECT id FROM desktop_alerts
        WHERE push_sent_at IS NULL AND attempts < 4 AND push_after <= NOW()
          AND created_at >= NOW() - INTERVAL '5 minutes'
          AND EXISTS (
            SELECT 1 FROM desktop_push_subscriptions subscription
            WHERE subscription.user_id = desktop_alerts.user_id
              AND subscription.created_at <= desktop_alerts.created_at
          )
        ORDER BY push_after, id
        LIMIT 25 FOR UPDATE SKIP LOCKED
      ) pending
      WHERE a.id = pending.id
      RETURNING a.id, a.kind, a.target, a.body, a.user_id, a.project_id, a.created_at
    `);
    await Promise.all(pending.map(async (alert) => {
      const recipient = await this.db.projectMember.findFirst({
        where: { ...membership, projectId: alert.project_id, userId: alert.user_id }, select: { userId: true },
      });
      const subscriptions = recipient ? await this.db.desktopPushSubscription.findMany({
        where: { userId: alert.user_id, createdAt: { lte: alert.created_at } }, take: 10,
        orderBy: { createdAt: "desc" },
      }) : [];
      const payload = JSON.stringify({
        id: alert.id, kind: alert.kind, userId: alert.user_id, path: desktopAlertPath(alert), body: alert.body,
      });
      const results = await Promise.all(subscriptions.map(async ({ endpoint, p256dh, auth }) => {
        if (!chromePushEndpoint.safeParse(endpoint).success) return true;
        try {
          await webPush.sendNotification({ endpoint, keys: { p256dh, auth } }, payload, {
            vapidDetails: this.vapid, TTL: pushTtl, urgency: "high", timeout: 5000,
          });
          return true;
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            await this.db.desktopPushSubscription.deleteMany({ where: { endpoint, userId: alert.user_id } });
            return true;
          }
          this.logger.warn({ status }, "desktop_push_delivery_failed");
          return false;
        }
      }));
      if (results.every(Boolean)) await this.db.desktopAlert.updateMany({ where: { id: alert.id }, data: { pushSentAt: new Date() } });
    }));
  }

  private async recordDuePriorityMeetings() {
    await this.db.$transaction(async (tx) => {
      const due = await tx.$queryRaw<Array<{ id: string; projectId: string; title: string }>>(Prisma.sql`
        WITH ready AS (
          SELECT id FROM project_events
          WHERE pinned_to_overview AND priority_visible_at <= NOW()
            AND priority_completed_at IS NULL AND priority_notified_at IS NULL
          ORDER BY priority_visible_at, id
          LIMIT 25 FOR UPDATE SKIP LOCKED
        )
        UPDATE project_events AS event SET priority_notified_at = NOW()
        FROM ready WHERE event.id = ready.id
        RETURNING event.id, event.project_id AS "projectId", LEFT(event.title, 160) AS title
      `);
      if (!due.length) return;

      const recipients = await tx.projectMember.findMany({
        where: { ...membership, projectId: { in: [...new Set(due.map((event) => event.projectId))] } },
        select: { userId: true, projectId: true },
      });
      const data = due.flatMap((event) => recipients
        .filter((recipient) => recipient.projectId === event.projectId)
        .map(({ userId, projectId }) => ({ userId, projectId, kind: "meeting", target: event.id, body: event.title })));
      // Commit the claim and outbox rows together so retries can't lose or duplicate a meeting alert.
      if (data.length) await tx.desktopAlert.createMany({ data });
    });
  }

  startDeliveryLoop() {
    let busy = false;
    let nextCleanup = Date.now() + 60 * 60_000;
    const timer = setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        await this.deliver();
        if (Date.now() >= nextCleanup) {
          await this.db.desktopAlert.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 7 * 86400_000) } } });
          nextCleanup = Date.now() + 60 * 60_000;
        }
      } catch {
        this.logger.warn("desktop_alert_worker_failed");
      } finally { busy = false; }
    }, 10000).unref();
    return () => clearInterval(timer);
  }
}
