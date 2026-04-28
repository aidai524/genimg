import { NextResponse } from "next/server";

import { jsonError, getErrorMessage } from "@/lib/api-response";
import { submitImageGeneration } from "@/lib/apimart";
import { getBindings, getRequiredBinding } from "@/lib/cloudflare";
import {
  isImageResolution,
  isImageSize,
  isUnsupported4kSize,
} from "@/lib/image-options";
import { createGenerationTask } from "@/lib/tasks";

export const runtime = "edge";

type GenerateRequestBody = {
  clientId?: string;
  prompt?: string;
  size?: string;
  resolution?: string;
  referenceImageUrls?: unknown;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as GenerateRequestBody;
    const prompt = body.prompt?.trim();
    const clientId = body.clientId?.trim();
    const size = body.size ?? "1:1";
    const resolution = body.resolution ?? "1k";
    const referenceImageUrls = Array.isArray(body.referenceImageUrls)
      ? body.referenceImageUrls.filter((url): url is string => typeof url === "string")
      : [];

    if (!prompt) {
      return jsonError("Prompt is required.");
    }

    if (!isImageSize(size)) {
      return jsonError("Invalid image size.");
    }

    if (!isImageResolution(resolution)) {
      return jsonError("Invalid image resolution.");
    }

    if (isUnsupported4kSize(size, resolution)) {
      return jsonError("4K only supports 16:9, 9:16, 2:1, 1:2, 21:9, and 9:21.");
    }

    if (referenceImageUrls.length > 16) {
      return jsonError("Reference images cannot exceed 16 files.");
    }

    const env = await getBindings();
    const db = getRequiredBinding(env.DB, "DB");
    const apiKey = getRequiredBinding(env.APIMART_API_KEY, "APIMART_API_KEY");
    const submittedTask = await submitImageGeneration({
      apiKey,
      baseUrl: env.APIMART_BASE_URL,
      model: env.APIMART_IMAGE_MODEL,
      prompt,
      size,
      resolution,
      imageUrls: referenceImageUrls,
    });
    const id = crypto.randomUUID();

    await createGenerationTask(db, {
      id,
      clientId,
      apimartTaskId: submittedTask.task_id,
      prompt,
      size,
      resolution,
      referenceImageUrls,
    });

    return NextResponse.json({
      id,
      apimartTaskId: submittedTask.task_id,
      status: submittedTask.status,
    });
  } catch (error) {
    return jsonError(getErrorMessage(error), 500);
  }
}
