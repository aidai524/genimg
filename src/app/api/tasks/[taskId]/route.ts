import { NextResponse } from "next/server";

import { jsonError, getErrorMessage } from "@/lib/api-response";
import { getImageGenerationTask } from "@/lib/apimart";
import { getBindings, getRequiredBinding } from "@/lib/cloudflare";
import {
  getGenerationTask,
  updateGenerationTaskFromApiMart,
} from "@/lib/tasks";

export const runtime = "edge";

type RouteContext = {
  params: Promise<{
    taskId: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { taskId } = await context.params;
    const env = await getBindings();
    const db = getRequiredBinding(env.DB, "DB");
    const apiKey = getRequiredBinding(env.APIMART_API_KEY, "APIMART_API_KEY");
    const localTask = await getGenerationTask(db, taskId);

    if (!localTask) {
      return jsonError("Task was not found.", 404);
    }

    const apiMartTask = await getImageGenerationTask(
      apiKey,
      localTask.apimart_task_id,
      env.APIMART_BASE_URL,
    );
    const updatedTask = await updateGenerationTaskFromApiMart(
      db,
      taskId,
      apiMartTask.data,
    );

    return NextResponse.json({
      ...updatedTask,
      prompt: localTask.prompt,
      size: localTask.size,
      resolution: localTask.resolution,
      referenceImageUrls: JSON.parse(localTask.reference_image_urls) as string[],
      createdAt: localTask.created_at,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return jsonError(getErrorMessage(error), 500);
  }
}
