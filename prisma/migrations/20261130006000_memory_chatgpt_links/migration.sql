CREATE TABLE "memory_links" (
  "id" UUID PRIMARY KEY,
  "project_id" UUID NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "title" VARCHAR(160) NOT NULL,
  "url" VARCHAR(2048) NOT NULL,
  "created_by_user_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX "memory_links_project_id_url_key" ON "memory_links"("project_id", "url");
CREATE INDEX "memory_links_project_id_created_at_idx" ON "memory_links"("project_id", "created_at");

ALTER TABLE "memory_placements" DROP CONSTRAINT "memory_placements_kind_check";
ALTER TABLE "memory_placements" ADD CONSTRAINT "memory_placements_kind_check"
  CHECK ("source_kind" IN ('document', 'note', 'asset', 'link'));
