ALTER TABLE "users" ADD COLUMN "username" TEXT, ADD COLUMN "founder_key" TEXT, ADD COLUMN "profile_json" JSONB NOT NULL DEFAULT '{}';
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
ALTER TABLE "project_responsibilities" ADD COLUMN "assignment_json" JSONB NOT NULL DEFAULT '{}';
CREATE TABLE "team_threads" (
  "id" UUID NOT NULL, "project_id" UUID NOT NULL, "key" TEXT NOT NULL,
  "kind" TEXT NOT NULL CHECK ("kind" IN ('channel','direct')), "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '', "member_ids" UUID[] NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "team_threads_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "team_threads_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "team_threads_project_id_key_key" ON "team_threads"("project_id", "key");
CREATE INDEX "team_threads_project_id_kind_idx" ON "team_threads"("project_id", "kind");
CREATE TABLE "team_messages" (
  "id" UUID NOT NULL, "thread_id" UUID NOT NULL, "sender_user_id" UUID NOT NULL, "text" TEXT NOT NULL,
  "pinned" BOOLEAN NOT NULL DEFAULT false, "reactions" JSONB NOT NULL DEFAULT '{}', "attachment" JSONB,
  "version" INTEGER NOT NULL DEFAULT 1, "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "team_messages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "team_messages_thread_id_fkey" FOREIGN KEY ("thread_id") REFERENCES "team_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "team_messages_sender_user_id_fkey" FOREIGN KEY ("sender_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "team_messages_thread_id_created_at_idx" ON "team_messages"("thread_id", "created_at");
-- All access goes through authenticated, project-scoped API handlers.
ALTER TABLE "team_threads" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "team_messages" ENABLE ROW LEVEL SECURITY;
