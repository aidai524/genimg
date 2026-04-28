import type { ImageResolution, ImageSize } from "./image-options";

type ApiMartErrorBody = {
  error?: {
    code?: number;
    message?: string;
    type?: string;
  };
};

type SubmitResponse = {
  code: number;
  data: Array<{
    status: "submitted";
    task_id: string;
  }>;
};

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
    delta?: {
      content?: string;
    };
  }>;
};

export type ApiMartTaskResponse = {
  code: number;
  data: {
    id: string;
    status: "submitted" | "processing" | "completed" | "failed";
    progress?: number;
    created?: number;
    completed?: number;
    actual_time?: number;
    estimated_time?: number;
    error?: {
      message?: string;
    };
    result?: {
      images?: Array<{
        url?: string[];
        expires_at?: number;
      }>;
    };
  };
};

export type SubmitImageGenerationInput = {
  apiKey: string;
  baseUrl?: string;
  model?: string;
  prompt: string;
  size: ImageSize;
  resolution: ImageResolution;
  imageUrls?: string[];
};

export type SuggestImagePromptInput = {
  apiKey: string;
  baseUrl?: string;
  model?: string;
  prompt: string;
};

async function parseApiMartError(response: Response) {
  let fallback = `APIMart request failed with status ${response.status}.`;

  try {
    const body = (await response.json()) as ApiMartErrorBody;
    fallback = body.error?.message ?? fallback;
  } catch {
    // 响应体不一定是 JSON，这里保留 HTTP 状态错误。
  }

  return fallback;
}

function parseChatCompletionText(text: string) {
  if (!text.trim()) {
    return "";
  }

  if (!text.trimStart().startsWith("data:")) {
    const body = JSON.parse(text) as ChatCompletionResponse;

    return body.choices?.at(0)?.message?.content?.trim() ?? "";
  }

  const contentParts: string[] = [];

  for (const line of text.split("\n")) {
    const trimmedLine = line.trim();

    if (!trimmedLine.startsWith("data:")) {
      continue;
    }

    const payload = trimmedLine.replace(/^data:\s*/, "");

    if (!payload || payload === "[DONE]") {
      continue;
    }

    const chunk = JSON.parse(payload) as ChatCompletionResponse;
    const content =
      chunk.choices?.at(0)?.delta?.content ??
      chunk.choices?.at(0)?.message?.content;

    if (content) {
      contentParts.push(content);
    }
  }

  return contentParts.join("").trim();
}

export async function submitImageGeneration(input: SubmitImageGenerationInput) {
  const response = await fetch(`${input.baseUrl ?? "https://api.apimart.ai"}/v1/images/generations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: input.model ?? "gpt-image-2-official",
      prompt: input.prompt,
      n: 1,
      size: input.size,
      resolution: input.resolution,
      ...(input.imageUrls?.length ? { image_urls: input.imageUrls } : {}),
    }),
  });

  if (!response.ok) {
    throw new Error(await parseApiMartError(response));
  }

  const body = (await response.json()) as SubmitResponse;
  const task = body.data.at(0);

  if (!task?.task_id) {
    throw new Error("APIMart did not return a task id.");
  }

  return task;
}

export async function getImageGenerationTask(
  apiKey: string,
  taskId: string,
  baseUrl = "https://api.apimart.ai",
) {
  const response = await fetch(`${baseUrl}/v1/tasks/${taskId}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    throw new Error(await parseApiMartError(response));
  }

  return (await response.json()) as ApiMartTaskResponse;
}

export async function suggestImagePrompt(input: SuggestImagePromptInput) {
  const response = await fetch(`${input.baseUrl ?? "https://api.apimart.ai"}/v1/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: input.model ?? "gpt-5.5",
      stream: false,
      messages: [
        {
          role: "system",
          content:
            "You are an expert prompt engineer for image generation. Rewrite the user's short idea into one polished image-generation prompt. Preserve the user's intent, enrich visual details, composition, lighting, style, mood, colors, and quality cues. Return only the final prompt, with no explanations, no markdown, and no quotes.",
        },
        {
          role: "user",
          content: input.prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 500,
    }),
  });

  if (!response.ok) {
    throw new Error(await parseApiMartError(response));
  }

  const suggestedPrompt = parseChatCompletionText(await response.text());

  if (!suggestedPrompt) {
    throw new Error("AI suggestion did not return a prompt.");
  }

  return suggestedPrompt;
}
