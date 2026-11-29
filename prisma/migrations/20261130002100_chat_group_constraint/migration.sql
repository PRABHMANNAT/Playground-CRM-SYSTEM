ALTER TABLE team_threads DROP CONSTRAINT team_threads_kind_check;
ALTER TABLE team_threads ADD CONSTRAINT team_threads_kind_check CHECK (kind IN ('channel', 'direct', 'group'));
ALTER TABLE team_messages ADD CONSTRAINT team_messages_delivery_status_check CHECK (delivery_status IN ('sent', 'pending', 'cancelled'));
ALTER TABLE team_chat_uploads ADD CONSTRAINT team_chat_uploads_status_check CHECK (status IN ('pending', 'ready'));
