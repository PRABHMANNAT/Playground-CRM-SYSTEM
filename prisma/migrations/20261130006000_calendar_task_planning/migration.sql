ALTER TABLE "project_responsibilities"
  ADD COLUMN "planned_date" DATE,
  ADD COLUMN "plan_locked" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD CONSTRAINT "project_responsibilities_plan_lock_requires_date"
    CHECK (NOT "plan_locked" OR "planned_date" IS NOT NULL);
