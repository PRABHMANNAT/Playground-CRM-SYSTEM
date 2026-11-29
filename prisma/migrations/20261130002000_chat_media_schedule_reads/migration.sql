ALTER TABLE "team_messages" ADD COLUMN "delivery_status" TEXT NOT NULL DEFAULT 'sent', ADD COLUMN "scheduled_for" TIMESTAMPTZ(6);
CREATE INDEX "team_messages_delivery_status_scheduled_for_idx" ON "team_messages"("delivery_status", "scheduled_for");
CREATE TABLE "team_thread_reads" (
  "thread_id" UUID NOT NULL REFERENCES "team_threads"("id") ON DELETE CASCADE,
  "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "read_at" TIMESTAMPTZ(6) NOT NULL DEFAULT '1970-01-01'::timestamptz,
  "message_id" UUID, PRIMARY KEY ("thread_id", "user_id")
);
CREATE TABLE "team_chat_uploads" (
  "id" UUID PRIMARY KEY, "thread_id" UUID NOT NULL REFERENCES "team_threads"("id") ON DELETE CASCADE,
  "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL, "mime" TEXT NOT NULL, "size" INTEGER NOT NULL,
  "object_key" TEXT NOT NULL UNIQUE, "status" TEXT NOT NULL DEFAULT 'pending', "preview_text" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "team_chat_uploads_thread_id_user_id_idx" ON "team_chat_uploads"("thread_id", "user_id");
ALTER TABLE "team_thread_reads" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "team_chat_uploads" ENABLE ROW LEVEL SECURITY;
UPDATE "team_threads" SET "name"='Leads', "description"='Leads and outreach' WHERE "kind"='channel' AND "key"='general';
UPDATE "team_threads" SET "name"='Product', "description"='Product updates' WHERE "kind"='channel' AND "key"='product';
UPDATE "team_threads" SET "name"='Events', "description"='Meetings and upcoming events' WHERE "kind"='channel' AND "key"='engineering';
