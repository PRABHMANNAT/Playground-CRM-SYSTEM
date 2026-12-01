ALTER TABLE "project_events" ADD COLUMN "pinned_to_overview" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "project_events" ADD CONSTRAINT "project_events_overview_pin_requires_company_meeting"
  CHECK (NOT "pinned_to_overview" OR (
    "calendar_key" = 'company' AND NOT "is_all_day" AND "meeting_url" IS NOT NULL
    AND "ends_at" IS NOT NULL AND "ends_at" > "starts_at" AND "series_id" IS NULL
  ));
