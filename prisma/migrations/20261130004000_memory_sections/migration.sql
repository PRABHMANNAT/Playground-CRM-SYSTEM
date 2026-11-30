CREATE TABLE "memory_sections" (
  "id" UUID NOT NULL,
  "project_id" UUID NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "name_key" VARCHAR(80) NOT NULL,
  "system_key" VARCHAR(40),
  "created_by_user_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "memory_sections_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "memory_sections_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "memory_sections_project_id_name_key_key" ON "memory_sections"("project_id", "name_key");
CREATE UNIQUE INDEX "memory_sections_project_id_system_key_key" ON "memory_sections"("project_id", "system_key");
CREATE TABLE "memory_placements" (
  "id" UUID NOT NULL,
  "project_id" UUID NOT NULL,
  "section_id" UUID NOT NULL,
  "source_kind" VARCHAR(16) NOT NULL,
  "source_id" VARCHAR(160) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "memory_placements_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "memory_placements_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "memory_placements_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "memory_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "memory_placements_kind_check" CHECK ("source_kind" IN ('document','note','asset'))
);
CREATE UNIQUE INDEX "memory_placements_section_id_source_kind_source_id_key" ON "memory_placements"("section_id", "source_kind", "source_id");
CREATE INDEX "memory_placements_project_id_source_kind_source_id_idx" ON "memory_placements"("project_id", "source_kind", "source_id");
