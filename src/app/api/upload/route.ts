import { NextResponse } from "next/server";

import { jsonError, getErrorMessage } from "@/lib/api-response";
import { getBindings, getRequiredBinding } from "@/lib/cloudflare";

export const runtime = "edge";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function getFileExtension(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension && /^[a-z0-9]+$/.test(extension)) {
    return extension;
  }

  return file.type.split("/").at(1) ?? "png";
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonError("Image file is required.");
    }

    if (!file.type.startsWith("image/")) {
      return jsonError("Only image files are supported.");
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return jsonError("Image must be smaller than 10MB.");
    }

    const env = await getBindings();
    const bucket = getRequiredBinding(env.IMAGES_BUCKET, "IMAGES_BUCKET");
    const publicBaseUrl = getRequiredBinding(
      env.R2_PUBLIC_BASE_URL,
      "R2_PUBLIC_BASE_URL",
    ).replace(/\/$/, "");
    const key = `references/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${getFileExtension(file)}`;

    await bucket.put(key, await file.arrayBuffer(), {
      httpMetadata: {
        contentType: file.type,
      },
    });

    return NextResponse.json({
      key,
      url: `${publicBaseUrl}/${key}`,
    });
  } catch (error) {
    return jsonError(getErrorMessage(error), 500);
  }
}
