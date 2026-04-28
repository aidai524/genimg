CREATE TABLE IF NOT EXISTS generation_tasks (
  id TEXT PRIMARY KEY,
  apimart_task_id TEXT NOT NULL UNIQUE,
  prompt TEXT NOT NULL,
  size TEXT NOT NULL,
  resolution TEXT NOT NULL,
  reference_image_urls TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL,
  progress INTEGER NOT NULL DEFAULT 0,
  result_image_url TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_generation_tasks_created_at
  ON generation_tasks (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_generation_tasks_status
  ON generation_tasks (status);
