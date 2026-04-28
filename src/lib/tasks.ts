import type { D1Database } from "@cloudflare/workers-types";

import type { ApiMartTaskResponse } from "./apimart";
import type { ImageResolution, ImageSize } from "./image-options";

export type GenerationTaskRow = {
  id: string;
  client_id: string | null;
  apimart_task_id: string;
  prompt: string;
  size: ImageSize;
  resolution: ImageResolution;
  reference_image_urls: string;
  status: string;
  progress: number;
  result_image_url: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

export type CreateGenerationTaskInput = {
  id: string;
  clientId?: string;
  apimartTaskId: string;
  prompt: string;
  size: ImageSize;
  resolution: ImageResolution;
  referenceImageUrls: string[];
};

export async function createGenerationTask(
  db: D1Database,
  input: CreateGenerationTaskInput,
) {
  await db
    .prepare(
      `INSERT INTO generation_tasks (
        id,
        client_id,
        apimart_task_id,
        prompt,
        size,
        resolution,
        reference_image_urls,
        status,
        progress
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'submitted', 0)`,
    )
    .bind(
      input.id,
      input.clientId ?? null,
      input.apimartTaskId,
      input.prompt,
      input.size,
      input.resolution,
      JSON.stringify(input.referenceImageUrls),
    )
    .run();
}

export async function listGenerationTasks(db: D1Database, clientId: string) {
  return db
    .prepare(
      `SELECT *
      FROM generation_tasks
      WHERE client_id = ?
      ORDER BY created_at DESC
      LIMIT 100`,
    )
    .bind(clientId)
    .all<GenerationTaskRow>();
}

export async function getGenerationTask(db: D1Database, id: string) {
  return db
    .prepare("SELECT * FROM generation_tasks WHERE id = ?")
    .bind(id)
    .first<GenerationTaskRow>();
}

export async function updateGenerationTaskFromApiMart(
  db: D1Database,
  id: string,
  task: ApiMartTaskResponse["data"],
) {
  const resultImageUrl = task.result?.images?.at(0)?.url?.at(0) ?? null;
  const errorMessage = task.error?.message ?? null;
  const completedAt = task.completed
    ? new Date(task.completed * 1000).toISOString()
    : null;

  await db
    .prepare(
      `UPDATE generation_tasks
      SET status = ?,
          progress = ?,
          result_image_url = COALESCE(?, result_image_url),
          error_message = ?,
          completed_at = COALESCE(?, completed_at),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
    )
    .bind(
      task.status,
      task.progress ?? 0,
      resultImageUrl,
      errorMessage,
      completedAt,
      id,
    )
    .run();

  return {
    id,
    apimartTaskId: task.id,
    status: task.status,
    progress: task.progress ?? 0,
    resultImageUrl,
    errorMessage,
    completedAt,
  };
}
