import { prisma } from "@/lib/db";
import { PaystackTransaction, verifyTransaction } from "@/lib/paystack";
import {
  metadataUserId,
  paidPlanFor,
  periodEnd,
  planCodeOf,
} from "@/lib/paystack-plans";

/**
 * Paystack's next_payment_date drops the seconds, and month lengths can shift it
 * a little, so a period end within this of ours counts as the same period.
 */
const SAME_PERIOD_TOLERANCE_MS = 24 * 60 * 60 * 1000;

type Payment = {
  userId: string;
  customerCode: string;
  planCode: string | undefined;
  paidAt: string | null | undefined;
  subscriptionCode?: string;
};

export type PaymentResult = "applied" | "already-applied" | "ignored";

/**
 * Applies a successful Paystack payment to the user's subscription. The callback
 * and the charge.success webhook both call this for the same payment, so it is
 * idempotent.
 *
 * - Only plans we sell change the plan. A payment with no plan, or for a plan
 *   that isn't ours, is ignored: it neither upgrades nor downgrades anyone.
 * - The period runs from the payment's paid_at, so an old reference can't buy
 *   time again.
 * - A payment whose period doesn't end later than the one already recorded is
 *   treated as already applied, so a repeat doesn't undo a cancellation.
 */
export async function applyPayment({
  userId,
  customerCode,
  planCode,
  paidAt,
  subscriptionCode,
}: Payment): Promise<PaymentResult> {
  const paid = paidPlanFor(planCode);
  if (!paid || !planCode) {
    console.warn("[applyPayment] Ignoring payment without one of our plans:", {
      userId,
      planCode,
    });
    return "ignored";
  }

  const paidDate = paidAt ? new Date(paidAt) : null;
  if (!paidDate || Number.isNaN(paidDate.getTime())) {
    console.warn("[applyPayment] Ignoring payment without paid_at:", { userId });
    return "ignored";
  }

  const currentPeriodEnd = periodEnd(paidDate, paid.interval);
  if (currentPeriodEnd.getTime() <= Date.now()) {
    console.warn("[applyPayment] Ignoring payment whose period has ended:", {
      userId,
      paidAt,
    });
    return "ignored";
  }

  const existing = await prisma.subscription.findUnique({
    where: { userId },
    select: { plan: true, currentPeriodEnd: true },
  });
  if (
    existing?.plan === paid.plan &&
    existing.currentPeriodEnd &&
    existing.currentPeriodEnd.getTime() >=
      currentPeriodEnd.getTime() - SAME_PERIOD_TOLERANCE_MS
  ) {
    return "already-applied";
  }

  await prisma.subscription.upsert({
    where: { userId },
    create: {
      userId,
      plan: paid.plan,
      paystackCustomerCode: customerCode,
      paystackSubscriptionCode: subscriptionCode,
      paystackPlanCode: planCode,
      currentPeriodEnd,
      cancelAtPeriodEnd: false,
    },
    update: {
      plan: paid.plan,
      paystackCustomerCode: customerCode,
      ...(subscriptionCode && { paystackSubscriptionCode: subscriptionCode }),
      paystackPlanCode: planCode,
      currentPeriodEnd,
      cancelAtPeriodEnd: false,
    },
  });
  return "applied";
}

export async function activateFromReference(reference: string): Promise<boolean> {
  let tx: PaystackTransaction;
  try {
    tx = await verifyTransaction(reference);
  } catch (err) {
    console.error("[activateFromReference] Verification failed:", err);
    return false;
  }

  if (tx.status !== "success") {
    console.warn("[activateFromReference] Transaction not successful:", tx.status);
    return false;
  }

  const userId = metadataUserId(tx.metadata);
  if (!userId) {
    console.error("[activateFromReference] No userId in transaction metadata");
    return false;
  }

  const result = await applyPayment({
    userId,
    customerCode: tx.customer.customer_code,
    planCode: planCodeOf(tx),
    paidAt: tx.paid_at,
  });
  return result !== "ignored";
}
