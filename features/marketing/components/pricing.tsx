"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const FREE_FEATURES = [
  "2 resumes",
  "3 templates: Aurora, Ledger, Slate",
  "Default colour theme",
  "Unlimited PDF export",
  "ATS check with job keyword match",
  "Unlimited bullet point conversion",
  "1 Suggestions run per month",
  "Custom sections",
];

const PRO_FEATURES = [
  "Unlimited resumes",
  "All 15 templates",
  "Profile photo on 5 templates",
  "Every colour theme and border style",
  "Unlimited PDF export",
  "ATS check with job keyword match",
  "10 full rewrites per month",
  "10 tailor-to-job runs per month",
  "20 Suggestions runs per month",
  "Unlimited bullet point conversion",
];

type Interval = "monthly" | "annual";

async function startCheckout(interval: Interval) {
  const res = await fetch("/api/paystack/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ interval }),
  });
  const data = await res.json();
  if (data.authorizationUrl) {
    window.location.href = data.authorizationUrl;
  }
}

export function PricingSection({ id }: { id?: string }) {
  const [interval, setInterval] = useState<Interval>("annual");
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    await startCheckout(interval).finally(() => setLoading(false));
  };

  const price = interval === "annual" ? 79 : 9;
  const perLabel = interval === "annual" ? "per year" : "per month";

  return (
    <section
      id={id}
      aria-labelledby="pricing-title"
      className="scroll-mt-16 border-b bg-background"
    >
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="max-w-5xl">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="pricing-title"
                className="font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.015em] [font-variation-settings:'opsz'_72] sm:text-5xl"
              >
                Start free. Pay when it fits.
              </h2>
              <p className="mt-4 max-w-md text-lg text-muted-foreground">
                Prices in US dollars. Cancel Pro any time from Billing.
              </p>
            </div>

            <div
              role="group"
              aria-label="Billing interval"
              className="inline-flex w-fit rounded-md border bg-muted p-1"
            >
              {(["monthly", "annual"] as Interval[]).map((i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={interval === i}
                  onClick={() => setInterval(i)}
                  className={cn(
                    "rounded-[4px] px-4 py-1.5 text-sm font-semibold transition-colors",
                    interval === i
                      ? "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.12)]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {i === "annual" ? "Yearly, save 27%" : "Monthly"}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-2">
            <PlanCard
              name="Free"
              description="For one or two applications."
              price="$0"
              perLabel="forever"
              features={FREE_FEATURES}
              cta={
                <Button variant="outline" className="h-11 w-full" asChild>
                  <Link href="/sign-up">Start free</Link>
                </Button>
              }
            />
            <PlanCard
              name="Pro"
              description="For an active job search."
              price={`$${price}`}
              perLabel={perLabel}
              features={PRO_FEATURES}
              highlighted
              cta={
                <Button
                  id="pricing-upgrade-pro"
                  variant="tape"
                  className="h-11 w-full text-base"
                  onClick={handleUpgrade}
                  disabled={loading}
                >
                  {loading ? "Opening checkout…" : "Upgrade to Pro"}
                </Button>
              }
            />
          </div>

          <p className="mt-6 text-sm text-muted-foreground">
            A Team plan for career coaches and recruiters is coming later. It
            isn&apos;t available to buy yet.
          </p>
        </div>
      </div>
    </section>
  );
}

function PlanCard({
  name,
  description,
  price,
  perLabel,
  features,
  highlighted = false,
  cta,
}: {
  name: string;
  description: string;
  price: string;
  perLabel: string;
  features: string[];
  highlighted?: boolean;
  cta: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6 rounded-lg border p-6 sm:p-8",
        highlighted ? "bg-cloth border-cloth" : "bg-card",
      )}
    >
      <div>
        <h3 className="text-xl font-bold">{name}</h3>
        <p
          className={cn(
            "mt-1 text-sm",
            highlighted ? "text-chalk-muted" : "text-muted-foreground",
          )}
        >
          {description}
        </p>
        <p className="mt-5 flex items-baseline gap-2">
          <span className="font-display text-5xl font-extrabold tabular-nums [font-variation-settings:'opsz'_72]">
            {price}
          </span>
          <span
            className={cn(
              "text-sm",
              highlighted ? "text-chalk-muted" : "text-muted-foreground",
            )}
          >
            {perLabel}
          </span>
        </p>
      </div>

      {cta}

      <ul className="flex flex-col gap-2.5 text-sm">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2.5">
            <Check
              aria-hidden="true"
              className={cn(
                "mt-0.5 size-4 shrink-0",
                highlighted ? "text-tape" : "text-success",
              )}
            />
            {f}
          </li>
        ))}
      </ul>
    </div>
  );
}
