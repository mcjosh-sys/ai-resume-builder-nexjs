"use server";

import { AppError } from "@/lib/errors";
import { getUsageSummary, getUserPlan } from "@/lib/subscription";
import { auth } from "@clerk/nextjs/server";

export async function getUserId<T extends boolean = false>(
  safe?: T,
): Promise<string | (T extends true ? null : never)> {
  const { userId } = await auth();
  if (!userId) {
    if (safe) return null as T extends true ? null : never;
    throw new AppError("Unauthorized", { status: 401 });
  }
  return userId;
}

export async function getUserPlanDetails() {
  const userId = await getUserId();
  const currentPlan = await getUserPlan(userId);
  const usageSummary = await getUsageSummary(userId, currentPlan);

  return {
    currentPlan,
    usageSummary,
  }
}