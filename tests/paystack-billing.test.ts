import { beforeEach, describe, expect, mock, test } from "bun:test";

type Row = {
  plan: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd?: boolean;
  paystackPlanCode?: string;
};
let row: Row | null = null;
let writes = 0;

mock.module("@/lib/db", () => ({
  prisma: {
    subscription: {
      findUnique: async () =>
        row ? { plan: row.plan, currentPeriodEnd: row.currentPeriodEnd } : null,
      upsert: async ({ create, update }: { create: Row; update: Partial<Row> }) => {
        writes++;
        row = row ? { ...row, ...update } : { ...create };
      },
    },
  },
}));

const plans = await import("@/lib/paystack-plans");
const { applyPayment } = await import("@/lib/paystack-subscription");

const MONTHLY = process.env.PAYSTACK_PRO_MONTHLY_PLAN_CODE!;
const ANNUAL = process.env.PAYSTACK_PRO_ANNUAL_PLAN_CODE!;
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();

describe("paystack-plans", () => {
  test("planCodeOf reads verify (string), webhook (object) and empty shapes", () => {
    expect(plans.planCodeOf({ plan: "PLN_a", plan_object: { plan_code: "PLN_a" } })).toBe("PLN_a");
    expect(plans.planCodeOf({ plan: { plan_code: "PLN_b" } })).toBe("PLN_b");
    expect(plans.planCodeOf({ plan: null, plan_object: {} })).toBeUndefined();
    expect(plans.planCodeOf({ plan: {} })).toBeUndefined();
    expect(plans.planCodeOf({ plan: "" })).toBeUndefined();
    expect(plans.planCodeOf({})).toBeUndefined();
  });

  test("paidPlanFor only knows our plan codes", () => {
    expect(plans.paidPlanFor(MONTHLY)).toEqual({ plan: "PRO", interval: "monthly" });
    expect(plans.paidPlanFor(ANNUAL)).toEqual({ plan: "PRO", interval: "annual" });
    for (const code of ["", undefined, null, "PLN_other"]) {
      expect(plans.paidPlanFor(code)).toBeNull();
    }
  });

  test("isBillingInterval and proPlanCode", () => {
    expect(plans.isBillingInterval("monthly")).toBe(true);
    expect(plans.isBillingInterval("annual")).toBe(true);
    for (const value of ["yearly", "", undefined, null, 1]) {
      expect(plans.isBillingInterval(value)).toBe(false);
    }
    expect(plans.proPlanCode("monthly")).toBe(MONTHLY);
    expect(plans.proPlanCode("annual")).toBe(ANNUAL);
  });

  test("metadataUserId only accepts a non-empty string userId", () => {
    expect(plans.metadataUserId({ userId: "user_1" })).toBe("user_1");
    for (const metadata of ["", "user_1", null, undefined, {}, { userId: 5 }, { userId: "" }]) {
      expect(plans.metadataUserId(metadata)).toBeUndefined();
    }
  });

  test("periodEnd adds a calendar month or year", () => {
    const paid = new Date("2026-12-26T03:42:19Z");
    expect(plans.periodEnd(paid, "annual").toISOString()).toBe("2027-12-26T03:42:19.000Z");
    expect(plans.periodEnd(paid, "monthly").toISOString()).toBe("2027-01-26T03:42:19.000Z");
  });
});

describe("applyPayment", () => {
  const base = { userId: "user_1", customerCode: "CUS_1" };
  beforeEach(() => {
    row = null;
    writes = 0;
  });

  test("a charge with no plan (the ₦100 one-off) is ignored", async () => {
    expect(await applyPayment({ ...base, planCode: undefined, paidAt: iso(Date.now()) })).toBe("ignored");
    expect(writes).toBe(0);
  });

  test("an unknown plan never downgrades a paying user", async () => {
    row = { plan: "PRO", currentPeriodEnd: new Date(Date.now() + 20 * DAY) };
    expect(await applyPayment({ ...base, planCode: "PLN_other", paidAt: iso(Date.now()) })).toBe("ignored");
    expect(row.plan).toBe("PRO");
    expect(writes).toBe(0);
  });

  test("a missing or invalid paid_at is ignored", async () => {
    expect(await applyPayment({ ...base, planCode: MONTHLY, paidAt: undefined })).toBe("ignored");
    expect(await applyPayment({ ...base, planCode: MONTHLY, paidAt: "nope" })).toBe("ignored");
    expect(writes).toBe(0);
  });

  test("a real payment gives PRO until paid_at plus the interval", async () => {
    const paid = Date.now() - 60_000;
    expect(await applyPayment({ ...base, planCode: ANNUAL, paidAt: iso(paid) })).toBe("applied");
    expect(row!.plan).toBe("PRO");
    expect(row!.currentPeriodEnd!.toISOString()).toBe(
      plans.periodEnd(new Date(paid), "annual").toISOString(),
    );
    expect(row!.cancelAtPeriodEnd).toBe(false);
  });

  test("an old reference whose period is over is ignored (replay)", async () => {
    expect(await applyPayment({ ...base, planCode: MONTHLY, paidAt: iso(Date.now() - 40 * DAY) })).toBe("ignored");
    expect(writes).toBe(0);
  });

  test("the webhook after the callback, or a replay after cancelling, keeps the cancel", async () => {
    const paid = Date.now() - 5 * DAY;
    await applyPayment({ ...base, planCode: MONTHLY, paidAt: iso(paid) });
    row!.cancelAtPeriodEnd = true;
    // subscription.create's next_payment_date drops the seconds.
    row!.currentPeriodEnd = new Date(row!.currentPeriodEnd!.getTime() - 19_000);
    expect(await applyPayment({ ...base, planCode: MONTHLY, paidAt: iso(paid) })).toBe("already-applied");
    expect(row!.cancelAtPeriodEnd).toBe(true);
    expect(writes).toBe(1);
  });

  test("a newer payment (monthly to annual) is applied and clears the cancel", async () => {
    await applyPayment({ ...base, planCode: MONTHLY, paidAt: iso(Date.now() - 5 * DAY) });
    row!.cancelAtPeriodEnd = true;
    expect(await applyPayment({ ...base, planCode: ANNUAL, paidAt: iso(Date.now()) })).toBe("applied");
    expect(row!.cancelAtPeriodEnd).toBe(false);
    expect(row!.paystackPlanCode).toBe(ANNUAL);
  });

  test("a FREE user (after disable) whose old period hasn't ended can pay again", async () => {
    row = { plan: "FREE", currentPeriodEnd: new Date(Date.now() + 10 * DAY) };
    expect(await applyPayment({ ...base, planCode: MONTHLY, paidAt: iso(Date.now()) })).toBe("applied");
    expect(row.plan).toBe("PRO");
  });
});
