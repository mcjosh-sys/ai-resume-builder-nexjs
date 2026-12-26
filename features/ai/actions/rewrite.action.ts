"use server";

import { AppError } from "@/lib/errors";
import { parseAIHTML, parseAIJSON } from "@/lib/utils";
import { AIFeature } from "@/lib/generated/prisma";
import {
  checkAIAccess,
  checkAIUsage,
  incrementAIUsage,
} from "@/lib/subscription";
import { getUserId } from "@/server/action";
import { AIResume } from "../prompts";
import {
  buildConvertToBulletsPrompt,
  buildRewriteResumePrompt,
  buildTailorToJobPrompt,
} from "../prompts/rewrite.prompt";
import { getMultiProvider } from "../providers/factory";

export async function rewriteResume(resume: AIResume) {
  const userId = await getUserId();
  await checkAIAccess(userId, AIFeature.REWRITE);
  await checkAIUsage(userId, AIFeature.REWRITE);

  const provider = getMultiProvider();
  const prompt = buildRewriteResumePrompt(resume);
  const response = await provider.generate(prompt, "rewrite");

  try {
    const parsed = parseAIJSON<AIResume>(response);
    await incrementAIUsage(userId, AIFeature.REWRITE);
    return parsed;
  } catch (error) {
    throw new AppError("Failed to parse AI response", {
      code: "AI_RESPONSE_PARSE_ERROR",
      cause: error,
    });
  }
}

export async function tailorResume(jobDescription: string, resume: AIResume) {
  const userId = await getUserId();
  await checkAIAccess(userId, AIFeature.TAILOR);
  await checkAIUsage(userId, AIFeature.TAILOR);

  const provider = getMultiProvider();
  const prompt = buildTailorToJobPrompt(jobDescription, resume);
  const response = await provider.generate(prompt, "analyze");

  try {
    const parsed = parseAIJSON<AIResume>(response);
    await incrementAIUsage(userId, AIFeature.TAILOR);
    return parsed;
  } catch (error) {
    throw new AppError("Failed to parse AI response", {
      code: "AI_RESPONSE_PARSE_ERROR",
      cause: error,
    });
  }
}

/** Longest description sent to the AI to split into bullets. */
const MAX_BULLETS_SOURCE_LENGTH = 50_000;

/**
 * Splits a description into bullets while an AI suggestion is applied. The
 * suggestion was already counted against the SUGGESTIONS quota, so this only
 * checks the user may use the feature.
 */
export async function convertToBullets(content: string) {
  const userId = await getUserId();
  await checkAIAccess(userId, AIFeature.SUGGESTIONS);
  if (typeof content !== "string") {
    throw new AppError("Invalid description", { status: 400 });
  }
  if (content.length > MAX_BULLETS_SOURCE_LENGTH) {
    throw new AppError("This description is too long to split into bullets", {
      status: 400,
    });
  }

  const provider = getMultiProvider();
  const response = await provider.generate(
    buildConvertToBulletsPrompt({ content }),
    "rewrite",
  );

  try {
    return parseAIHTML(response);
  } catch (error) {
    throw new AppError("Failed to parse AI response", {
      code: "AI_RESPONSE_PARSE_ERROR",
      cause: error,
    });
  }
}
