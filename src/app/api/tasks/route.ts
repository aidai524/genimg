import { NextResponse } from "next/server";

import { jsonError, getErrorMessage } from "@/lib/api-response";
import { getBindings, getRequiredBinding } from "@/lib/cloudflare";
import { listGenerationTasks } from "@/lib/tasks";

export const runtime = "edge";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const clientId = url.searchParams.get("clientId")?.trim();

    if (!clientId) {
      return jsonError("clientId is required.");
    }

    const env = await getBindings();
    const db = getRequiredBinding(env.DB, "DB");
    const tasks = await listGenerationTasks(db, clientId);

    return NextResponse.json({
      tasks: tasks.results.map((task) => ({
        id: task.id,
        apimartTaskId: task.apimart_task_id,
        prompt: task.prompt,
        size: task.size,
        resolution: task.resolution,
        status: task.status,
        progress: task.progress,
        resultImageUrl: task.result_image_url,
        errorMessage: task.error_message,
        createdAt: task.created_at,
        updatedAt: task.updated_at,
        completedAt: task.completed_at,
        referenceImageUrls: JSON.parse(task.reference_image_urls) as string[],
      })),
    });
  } catch (error) {
    return jsonError(getErrorMessage(error), 500);
  }
}
