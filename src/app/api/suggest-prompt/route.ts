import { NextResponse } from "next/server";

import { jsonError, getErrorMessage } from "@/lib/api-response";
import { suggestImagePrompt } from "@/lib/apimart";
import { getBindings, getRequiredBinding } from "@/lib/cloudflare";

export const runtime = "edge";

type SuggestPromptRequestBody = {
  prompt?: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SuggestPromptRequestBody;
    const prompt = body.prompt?.trim();

    if (!prompt) {
      return jsonError("Prompt is required.");
    }

    const env = await getBindings();
    const apiKey = getRequiredBinding(env.APIMART_API_KEY, "APIMART_API_KEY");
    const suggestedPrompt = await suggestImagePrompt({
      apiKey,
      baseUrl: env.APIMART_BASE_URL,
      model: env.APIMART_SUGGESTION_MODEL,
      prompt,
    });

    return NextResponse.json({
      prompt: suggestedPrompt,
    });
  } catch (error) {
    return jsonError(getErrorMessage(error), 500);
  }
}
