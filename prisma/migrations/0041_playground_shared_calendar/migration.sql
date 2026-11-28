-- Extend the existing project-scoped calendar; no parallel company database.
ALTER TABLE project_events ADD COLUMN calendar_key TEXT NOT NULL DEFAULT 'company', ADD COLUMN participant_ids_json JSONB, ADD COLUMN meeting_url TEXT;
ALTER TABLE project_event_series ADD COLUMN calendar_key TEXT NOT NULL DEFAULT 'company', ADD COLUMN participant_ids_json JSONB, ADD COLUMN meeting_url TEXT, ADD COLUMN duration_minutes INTEGER NOT NULL DEFAULT 60;
ALTER TABLE project_deadlines ADD COLUMN calendar_key TEXT NOT NULL DEFAULT 'company';
ALTER TABLE project_events ADD CONSTRAINT project_events_calendar_key_check CHECK (calendar_key IN ('company', 'adhiraj', 'veer', 'prabh'));
ALTER TABLE project_event_series ADD CONSTRAINT project_series_calendar_key_check CHECK (calendar_key IN ('company', 'adhiraj', 'veer', 'prabh')), ADD CONSTRAINT project_series_duration_check CHECK (duration_minutes > 0 AND duration_minutes <= 1440);
ALTER TABLE project_deadlines ADD CONSTRAINT project_deadlines_calendar_key_check CHECK (calendar_key IN ('company', 'adhiraj', 'veer', 'prabh'));
-- Prevent concurrent generation of the same occurrence without deleting existing data.
CREATE UNIQUE INDEX project_events_generated_instant_unique ON project_events(series_id, starts_at) WHERE is_generated_occurrence;
