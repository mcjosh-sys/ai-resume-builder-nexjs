import { env } from "@/env";
import { Plan } from "@/lib/generated/prisma";

export type BillingInterval = "monthly" | "annual";

export type PaidPlan = { plan: Plan; interval: BillingInterval };

/**
 * The Paystack plans we sell, keyed by plan code. A payment for any other plan,
 * or for no plan at all, must never change a user's plan.
 */
function paidPlans(): Map<string, PaidPlan> {
  const entries: [string | undefined, PaidPlan][] = [
    [env.PAYSTACK_PRO_MONTHLY_PLAN_CODE, { plan: Plan.PRO, interval: "monthly" }],
    [env.PAYSTACK_PRO_ANNUAL_PLAN_CODE, { plan: Plan.PRO, interval: "annual" }],
    [env.PAYSTACK_TEAM_MONTHLY_PLAN_CODE, { plan: Plan.TEAM, interval: "monthly" }],
    [env.PAYSTACK_TEAM_ANNUAL_PLAN_CODE, { plan: Plan.TEAM, interval: "annual" }],
  ];
  return new Map(entries.filter((entry): entry is [string, PaidPlan] => Boolean(entry[0])));
}

export function paidPlanFor(planCode: string | null | undefined): PaidPlan | null {
  if (!planCode) return null;
  return paidPlans().get(planCode) ?? null;
}

export function isBillingInterval(value: unknown): value is BillingInterval {
  return value === "monthly" || value === "annual";
}

/** The Pro plan code for a checkout. Always chosen here, never taken from the request. */
export function proPlanCode(interval: BillingInterval): string {
  return interval === "annual"
    ? env.PAYSTACK_PRO_ANNUAL_PLAN_CODE
    : env.PAYSTACK_PRO_MONTHLY_PLAN_CODE;
}

/**
 * The plan code of a Paystack transaction. `/transaction/verify` returns `plan` as
 * the code string (or null) with the details in `plan_object`; webhook events send
 * `plan` as an object, which is `{}` when there is no plan.
 */
export function planCodeOf(tx: { plan?: unknown; plan_object?: unknown }): string | undefined {
  if (typeof tx.plan === "string") return tx.plan || undefined;
  for (const candidate of [tx.plan, tx.plan_object]) {
    if (
      candidate &&
      typeof candidate === "object" &&
      "plan_code" in candidate &&
      typeof candidate.plan_code === "string" &&
      candidate.plan_code
    ) {
      return candidate.plan_code;
    }
  }
  return undefined;
}

/** The userId we put in the transaction metadata at checkout. */
export function metadataUserId(metadata: unknown): string | undefined {
  if (
    metadata &&
    typeof metadata === "object" &&
    "userId" in metadata &&
    typeof metadata.userId === "string" &&
    metadata.userId
  ) {
    return metadata.userId;
  }
  return undefined;
}

/** End of the period a payment made at `paidAt` pays for. */
export function periodEnd(paidAt: Date, interval: BillingInterval): Date {
  const end = new Date(paidAt);
  if (interval === "annual") end.setUTCFullYear(end.getUTCFullYear() + 1);
  else end.setUTCMonth(end.getUTCMonth() + 1);
  return end;
}
