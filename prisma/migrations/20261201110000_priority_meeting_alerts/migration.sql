ALTER TABLE "project_events"
  ADD COLUMN "priority_visible_at" TIMESTAMPTZ(6),
  ADD COLUMN "priority_completed_at" TIMESTAMPTZ(6),
  ADD COLUMN "priority_notified_at" TIMESTAMPTZ(6);

-- Existing pins used to expire at their end time. Keep expired legacy pins closed.
UPDATE "project_events" AS event
SET "priority_visible_at" = date_trunc(
    'day',
    event."starts_at",
    COALESCE((SELECT name FROM pg_timezone_names WHERE name = event."timezone"), 'Australia/Sydney')
  ),
  "priority_completed_at" = CASE WHEN event."ends_at" <= CURRENT_TIMESTAMP THEN event."ends_at" END
WHERE event."pinned_to_overview";

CREATE INDEX "project_events_pending_priority_alert_idx"
  ON "project_events" ("priority_visible_at", "id")
  WHERE "pinned_to_overview" AND "priority_completed_at" IS NULL AND "priority_notified_at" IS NULL;

ALTER TABLE "desktop_alerts" ADD COLUMN "body" TEXT;
