CREATE TABLE "project_pipeline_settings" (
  "project_id" UUID PRIMARY KEY,
  "revision" INTEGER NOT NULL,
  "data" JSONB NOT NULL,
  CONSTRAINT "project_pipeline_settings_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
