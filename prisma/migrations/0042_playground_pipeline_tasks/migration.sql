ALTER TABLE "project_responsibilities"
  ADD COLUMN "owner_key" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "priority" TEXT NOT NULL DEFAULT 'Medium',
  ADD COLUMN "deadline" DATE,
  ADD COLUMN "category" TEXT NOT NULL DEFAULT 'Operations',
  ADD COLUMN "work_type" TEXT NOT NULL DEFAULT 'General',
  ADD COLUMN "links_json" JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
UPDATE "project_responsibilities" SET "owner_key" = lower("assignee_name") WHERE lower("assignee_name") IN ('adhiraj', 'veer', 'prabh');
UPDATE "project_responsibilities" SET "category" = CASE WHEN "area" IN ('frontend','backend','api','ai','qa','devops') THEN 'Engineering' WHEN "area" IN ('product','design') THEN 'Product' ELSE 'Operations' END;
ALTER TABLE "project_responsibilities" ADD CONSTRAINT "task_owner_valid" CHECK ("owner_key" IN ('', 'adhiraj', 'veer', 'prabh')),
 ADD CONSTRAINT "task_priority_valid" CHECK ("priority" IN ('Low','Medium','High','Urgent')),
 ADD CONSTRAINT "task_category_valid" CHECK ("category" IN ('Strategy','Growth','Engineering','Product','Operations')),
 ADD CONSTRAINT "task_work_type_valid" CHECK ("work_type" IN ('General','Feature','Bug','Release','Infrastructure'));
CREATE TABLE "project_relationships" (
 "id" UUID PRIMARY KEY, "project_id" UUID NOT NULL REFERENCES "projects"("id"), "org_id" UUID NOT NULL REFERENCES "organizations"("id"),
 "name" TEXT NOT NULL, "company" TEXT NOT NULL DEFAULT '', "contact" TEXT NOT NULL DEFAULT '',
 "category" TEXT NOT NULL DEFAULT 'Customer' CHECK ("category" IN ('Customer','Investor','Partner','Expert','Tester')),
 "owner_key" TEXT NOT NULL DEFAULT '' CHECK ("owner_key" IN ('','adhiraj','veer','prabh')),
 "status" TEXT NOT NULL DEFAULT 'New' CHECK ("status" IN ('New','Contacted','In discussion','Converted','Archived / lost')),
 "last_contacted" DATE, "next_action" TEXT NOT NULL DEFAULT '', "follow_up_date" DATE, "notes" TEXT NOT NULL DEFAULT '',
 "links_json" JSONB NOT NULL DEFAULT '[]', "version" INTEGER NOT NULL DEFAULT 1,
 "created_by_user_id" UUID NOT NULL REFERENCES "users"("id"), "updated_by_user_id" UUID NOT NULL REFERENCES "users"("id"),
 "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(6) NOT NULL, "deleted_at" TIMESTAMPTZ(6)
);
CREATE INDEX "project_relationships_project_id_status_owner_key_idx" ON "project_relationships"("project_id","status","owner_key");
CREATE INDEX "project_relationships_project_id_follow_up_date_idx" ON "project_relationships"("project_id","follow_up_date");
ALTER TYPE "SocratesActionType" ADD VALUE IF NOT EXISTS 'workspace_change';
ALTER TYPE "SocratesCitationType" ADD VALUE IF NOT EXISTS 'project_relationship';
ALTER TYPE "SocratesCitationType" ADD VALUE IF NOT EXISTS 'project_event';
ALTER TYPE "SocratesOpenTargetType" ADD VALUE IF NOT EXISTS 'project_relationship';

CREATE INDEX "project_responsibilities_project_id_owner_key_status_idx" ON "project_responsibilities"("project_id", "owner_key", "status");
CREATE INDEX "project_responsibilities_project_id_deadline_idx" ON "project_responsibilities"("project_id", "deadline");
ALTER TYPE "DashboardSnapshotScope" ADD VALUE IF NOT EXISTS 'workspace';
