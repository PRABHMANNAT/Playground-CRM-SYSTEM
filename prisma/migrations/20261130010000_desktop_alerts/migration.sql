CREATE TABLE "desktop_alerts" (
    "id" UUID NOT NULL PRIMARY KEY,
    "user_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "push_after" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "push_sent_at" TIMESTAMPTZ(6),
    "attempts" INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX "desktop_alerts_user_id_project_id_created_at_idx" ON "desktop_alerts" ("user_id", "project_id", "created_at");
CREATE INDEX "desktop_alerts_push_sent_at_push_after_idx" ON "desktop_alerts" ("push_sent_at", "push_after");
CREATE INDEX "desktop_alerts_created_at_idx" ON "desktop_alerts" ("created_at");
ALTER TABLE "desktop_alerts" ADD CONSTRAINT "desktop_alerts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "desktop_alerts" ADD CONSTRAINT "desktop_alerts_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "desktop_push_subscriptions" (
    "endpoint" TEXT NOT NULL PRIMARY KEY,
    "user_id" UUID NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "desktop_push_subscriptions_user_id_idx" ON "desktop_push_subscriptions" ("user_id");
ALTER TABLE "desktop_push_subscriptions" ADD CONSTRAINT "desktop_push_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
