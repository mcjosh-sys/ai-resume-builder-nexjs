import { beforeEach, describe, expect, mock, test } from "bun:test";
import { createHmac } from "crypto";
import { NextRequest } from "next/server";

type Row = { plan: string; currentPeriodEnd: Date | null; paystackPlanCode?: string };
let row: Row | null = null;
let updateManyCalls: unknown[] = [];
let initCalls: unknown[][] = [];

mock.module("@/lib/db", () => ({
  prisma: {
    subscription: {
      findUnique: async () => row && { plan: row.plan, currentPeriodEnd: row.currentPeriodEnd },
      upsert: async ({ create, update }: { create: Row; update: Partial<Row> }) => {
        row = row ? { ...row, ...update } : { ...create };
      },
      updateMany: async (args: unknown) => {
        updateManyCalls.push(args);
        return { count: 1 };
      },
    },
  },
}));

mock.module("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "user_1" }),
  currentUser: async () => ({ emailAddresses: [{ emailAddress: "u@example.com" }] }),
}));

// mock.module patches the module in place, so keep the real function first.
const paystack = await import("@/lib/paystack");
const realInitializeTransaction = paystack.initializeTransaction;
mock.module("@/lib/paystack", () => ({
  ...paystack,
  initializeTransaction: async (...args: unknown[]) => {
    initCalls.push(args);
    return { authorization_url: "https://pay.example/x", access_code: "a", reference: "r" };
  },
}));

const webhook = await import("@/app/api/paystack/webhook/route");
const checkout = await import("@/app/api/paystack/checkout/route");

const MONTHLY = process.env.PAYSTACK_PRO_MONTHLY_PLAN_CODE!;
const ANNUAL = process.env.PAYSTACK_PRO_ANNUAL_PLAN_CODE!;

function signed(event: unknown) {
  const body = JSON.stringify(event);
  const signature = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY!).update(body).digest("hex");
  return new NextRequest("http://localhost/api/paystack/webhook", {
    method: "POST",
    body,
    headers: { "x-paystack-signature": signature },
  });
}

const charge = (plan: unknown) => ({
  event: "charge.success",
  data: {
    status: "success",
    paid_at: new Date().toISOString(),
    metadata: { userId: "user_1" },
    customer: { customer_code: "CUS_1" },
    plan,
  },
});

beforeEach(() => {
  row = null;
  updateManyCalls = [];
  initCalls = [];
});

describe("webhook", () => {
  test("a bad signature is rejected", async () => {
    const req = new NextRequest("http://localhost/api/paystack/webhook", {
      method: "POST",
      body: "{}",
      headers: { "x-paystack-signature": "00" },
    });
    expect((await webhook.POST(req)).status).toBe(401);
  });

  test("charge.success with plan {} (the ₦100 one-off) creates no subscription", async () => {
    expect((await webhook.POST(signed(charge({})))).status).toBe(200);
    expect(row).toBeNull();
  });

  test("charge.success with someone else's plan leaves a paying user alone", async () => {
    row = { plan: "PRO", currentPeriodEnd: new Date(Date.now() + 9e8) };
    await webhook.POST(signed(charge({ plan_code: "PLN_other" })));
    expect(row.plan).toBe("PRO");
  });

  test("charge.success with our plan object gives PRO", async () => {
    await webhook.POST(signed(charge({ plan_code: ANNUAL, name: "Pro annual" })));
    expect(row?.plan).toBe("PRO");
    expect(row?.paystackPlanCode).toBe(ANNUAL);
  });

  test("subscription.not_renew only sets cancelAtPeriodEnd", async () => {
    await webhook.POST(signed({ event: "subscription.not_renew", data: { subscription_code: "SUB_1" } }));
    expect(updateManyCalls).toEqual([
      { where: { paystackSubscriptionCode: "SUB_1" }, data: { cancelAtPeriodEnd: true } },
    ]);
  });

  test("subscription.create stores our plans and ignores others", async () => {
    const data = (code: string) => ({
      subscription_code: "SUB_2",
      next_payment_date: "2027-01-01T00:00:00.000Z",
      customer: { customer_code: "CUS_1" },
      plan: { plan_code: code },
    });
    await webhook.POST(signed({ event: "subscription.create", data: data("PLN_other") }));
    expect(updateManyCalls).toHaveLength(0);
    await webhook.POST(signed({ event: "subscription.create", data: data(MONTHLY) }));
    expect(updateManyCalls).toHaveLength(1);
    expect(updateManyCalls[0]).toMatchObject({ data: { paystackSubscriptionCode: "SUB_2" } });
  });
});

describe("checkout", () => {
  const post = (body: string) =>
    checkout.POST(new NextRequest("http://localhost/api/paystack/checkout", { method: "POST", body }));

  test("the plan comes from the interval, never from the client", async () => {
    const res = await post(JSON.stringify({ planCode: "", interval: "monthly" }));
    expect(res.status).toBe(200);
    expect(initCalls[0][1]).toBe(MONTHLY);
    await post(JSON.stringify({ planCode: "PLN_other", interval: "annual" }));
    expect(initCalls[1][1]).toBe(ANNUAL);
    expect(initCalls[1][2]).toEqual({ userId: "user_1" });
  });

  test("a missing or unknown interval is a 400 and starts no transaction", async () => {
    for (const body of ["{}", JSON.stringify({ interval: "yearly" }), JSON.stringify({ planCode: MONTHLY }), "null"]) {
      expect((await post(body)).status).toBe(400);
    }
    expect(initCalls).toHaveLength(0);
  });

  test("invalid JSON is a 400", async () => {
    expect((await post("not json")).status).toBe(400);
  });
});

describe("initializeTransaction", () => {
  test("an empty plan code throws before calling Paystack", async () => {
    await expect(realInitializeTransaction("u@example.com", "")).rejects.toThrow("plan code");
  });
});
