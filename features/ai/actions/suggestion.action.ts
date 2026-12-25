"use server";

import { AppError } from "@/lib/errors";
import { AIFeature } from "@/lib/generated/prisma";
import { parseAIJSON } from "@/lib/utils";
import { checkAIUsage, incrementAIUsage } from "@/lib/subscription";
import { getUserId } from "@/server/action";
import { AIResume } from "../prompts";
import {
  AISuggestion,
  AtsContext,
  buildSuggestionPrompt,
} from "../prompts/suggestion.prompt";
import { getMultiProvider } from "../providers/factory";

/** The findings come from the client: keep only short strings, and only a few. */
function cleanAtsContext(context: unknown): AtsContext | undefined {
  if (!context || typeof context !== "object") return undefined;
  const list = (value: unknown, max: number) =>
    Array.isArray(value)
      ? value
          .filter((v): v is string => typeof v === "string")
          .map((v) => v.replace(/\s+/g, " ").trim().slice(0, 200))
          .filter(Boolean)
          .slice(0, max)
      : [];
  const { missingKeywords, issues } = context as Record<string, unknown>;
  return { missingKeywords: list(missingKeywords, 12), issues: list(issues, 8) };
}

export async function getAISuggestions(
  resume: AIResume,
  jobDescription: string,
  atsContext?: AtsContext,
) {
  const userId = await getUserId();
  await checkAIUsage(userId, AIFeature.SUGGESTIONS);

  const provider = getMultiProvider();
  const prompt = buildSuggestionPrompt(
    jobDescription,
    resume,
    cleanAtsContext(atsContext),
  );
  const response = await provider.generate(prompt, "suggestion");

  try {
    const parsed = parseAIJSON<AISuggestion[]>(response);
    await incrementAIUsage(userId, AIFeature.SUGGESTIONS);
    return parsed;
  } catch (error) {
    throw new AppError("Failed to parse AI response", {
      code: "AI_RESPONSE_PARSE_ERROR",
      cause: error,
    });
  }
}
