ALTER TABLE "team_messages" ADD COLUMN "mentioned_user_ids" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[];
CREATE INDEX "team_messages_mentioned_user_ids_idx" ON "team_messages" USING GIN ("mentioned_user_ids");

CREATE TABLE "memory_asset_titles" (
  "project_id" UUID NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "asset_id" TEXT NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  PRIMARY KEY ("project_id", "asset_id")
);
