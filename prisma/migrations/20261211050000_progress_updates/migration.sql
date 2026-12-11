
CREATE TABLE "progress_updates" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "project_id" UUID NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "user_id" UUID NOT NULL REFERENCES "users"("id"),
  "request_id" UUID NOT NULL,
  "status" VARCHAR(20) NOT NULL CHECK ("status" IN ('on_track', 'at_risk', 'blocked', 'done')),
  "completed" TEXT NOT NULL CHECK (char_length(trim("completed")) BETWEEN 1 AND 4000),
  "next_steps" TEXT NOT NULL DEFAULT '' CHECK (char_length("next_steps") <= 4000),
  "blockers" TEXT NOT NULL DEFAULT '' CHECK (char_length("blockers") <= 2000),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "progress_updates_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "progress_updates_project_id_user_id_request_id_key" ON "progress_updates"("project_id", "user_id", "request_id");
CREATE INDEX "progress_updates_project_id_created_at_id_idx" ON "progress_updates"("project_id", "created_at", "id");
CREATE INDEX "progress_updates_project_id_user_id_created_at_id_idx" ON "progress_updates"("project_id", "user_id", "created_at", "id");
