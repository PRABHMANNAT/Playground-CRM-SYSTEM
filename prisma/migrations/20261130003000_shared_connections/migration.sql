CREATE TABLE company_connections (
  id UUID PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  owner_key TEXT NOT NULL CHECK (owner_key IN ('prabh','adhiraj','veer')),
  source_key TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','linkedin')),
  first_name TEXT NOT NULL, last_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '', linkedin_url TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '', position TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '', location TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '', relationship TEXT NOT NULL DEFAULT '',
  is_important BOOLEAN NOT NULL DEFAULT false, connected_on DATE,
  version INTEGER NOT NULL DEFAULT 1,
  created_by UUID NOT NULL, updated_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX company_connections_project_id_owner_key_source_key_key ON company_connections(project_id,owner_key,source_key);
CREATE INDEX company_connections_project_id_owner_key_is_important_idx ON company_connections(project_id,owner_key,is_important);
CREATE INDEX company_connections_project_id_updated_at_idx ON company_connections(project_id,updated_at);
