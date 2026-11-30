CREATE TABLE "workspace_discussions" (
  "id" UUID PRIMARY KEY,
  "project_id" UUID NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "created_by" UUID NOT NULL,
  "kind" VARCHAR(16) NOT NULL CHECK ("kind" IN ('doubt', 'conflict', 'poll')),
  "title" VARCHAR(160) NOT NULL,
  "body" TEXT NOT NULL,
  "other_party_id" UUID,
  "reviewer_ids" UUID[] NOT NULL,
  "options" TEXT[] NOT NULL,
  "image_mime" VARCHAR(32),
  "resolution" TEXT,
  "resolved_by" UUID,
  "resolved_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "workspace_discussions_project_id_created_at_id_idx" ON "workspace_discussions"("project_id", "created_at", "id");
CREATE INDEX "workspace_discussions_project_id_created_by_idx" ON "workspace_discussions"("project_id", "created_by");

CREATE TABLE "workspace_discussion_images" (
  "discussion_id" UUID PRIMARY KEY REFERENCES "workspace_discussions"("id") ON DELETE CASCADE,
  "content" BYTEA NOT NULL
);

CREATE TABLE "workspace_discussion_feedback" (
  "discussion_id" UUID NOT NULL REFERENCES "workspace_discussions"("id") ON DELETE CASCADE,
  "user_id" UUID NOT NULL,
  "body" TEXT NOT NULL,
  "resolved" BOOLEAN NOT NULL DEFAULT FALSE,
  "seen_at" TIMESTAMPTZ(6),
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  PRIMARY KEY ("discussion_id", "user_id")
);

CREATE TABLE "workspace_discussion_votes" (
  "discussion_id" UUID NOT NULL REFERENCES "workspace_discussions"("id") ON DELETE CASCADE,
  "user_id" UUID NOT NULL,
  "option_index" INTEGER NOT NULL CHECK ("option_index" >= 0),
  PRIMARY KEY ("discussion_id", "user_id")
);
