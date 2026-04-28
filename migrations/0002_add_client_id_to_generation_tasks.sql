ALTER TABLE generation_tasks ADD COLUMN client_id TEXT;

CREATE INDEX IF NOT EXISTS idx_generation_tasks_client_id_created_at
  ON generation_tasks (client_id, created_at DESC);
