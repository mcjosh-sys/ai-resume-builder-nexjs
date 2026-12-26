/**
 * Runs before each test file (see bunfig.toml).
 *
 * Tests use fixed fake settings, never the real ones in .env.local, and can't
 * reach the database or the network: a test that needs Prisma, Clerk or an
 * HTTP service mocks it in its own file.
 */
import { mock } from "bun:test";

Object.assign(process.env, {
  DATABASE_URL: "postgresql://test:test@localhost:5432/test",
  UPLOADTHING_TOKEN: "test",
  GEMINI_API_KEY: "test",
  OPENROUTER_API_KEY: "test",
  GROQ_API_KEY: "test",
  PAYSTACK_SECRET_KEY: "sk_test_fake",
  PAYSTACK_PRO_MONTHLY_PLAN_CODE: "PLN_test_pro_monthly",
  PAYSTACK_PRO_ANNUAL_PLAN_CODE: "PLN_test_pro_annual",
  NEXT_PUBLIC_APP_URL: "http://localhost:3600",
  NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY: "pk_test_fake",
});
delete process.env.PAYSTACK_TEAM_MONTHLY_PLAN_CODE;
delete process.env.PAYSTACK_TEAM_ANNUAL_PLAN_CODE;
delete process.env.CHROME_EXECUTABLE_PATH;

const refuse = (what: string) => {
  throw new Error(`${what} in a test. Mock it in the test file.`);
};

mock.module("@/lib/db", () => ({
  prisma: new Proxy(
    {},
    {
      get: (_, key) =>
        typeof key === "symbol" || key === "then"
          ? undefined
          : refuse(`Database access (prisma.${key})`),
    },
  ),
}));

globalThis.fetch = Object.assign(
  async (input: string | URL | Request) =>
    refuse(`Network request to ${input instanceof Request ? input.url : String(input)}`),
  { preconnect: () => {} },
) as typeof fetch;
