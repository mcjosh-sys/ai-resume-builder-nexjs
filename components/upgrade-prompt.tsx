"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type UpgradePromptProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Human-readable feature name, e.g. "AI Rewrite" */
  feature?: string;
  /** Optional usage context, e.g. { used: 10, limit: 10 } */
  usage?: { used: number; limit: number };
  /**
   * Whether the usage limit resets each month (AI runs) or is a standing
   * plan limit (resumes). Only changes the wording. Defaults to monthly.
   */
  monthly?: boolean;
};

const PRO_INCLUDES = [
  "Unlimited resumes",
  "All 15 templates",
  "All colour themes and border styles",
  "10 rewrites and 10 tailor runs a month",
  "20 suggestion runs a month",
];

function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function UpgradePrompt({
  open,
  onOpenChange,
  feature,
  usage,
  monthly = true,
}: UpgradePromptProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async (interval: "monthly" | "annual") => {
    setLoading(true);
    try {
      const res = await fetch("/api/paystack/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interval }),
      });
      const data = await res.json();
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
      }
    } catch (err) {
      console.error("[UpgradePrompt]", err);
    } finally {
      setLoading(false);
    }
  };

  const isQuotaExhausted =
    usage && usage.used >= usage.limit && usage.limit > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {isQuotaExhausted
              ? `${capitalise(feature ?? "Usage")} limit reached`
              : feature
                ? `${capitalise(feature)} is part of Pro`
                : "Upgrade to Pro"}
          </DialogTitle>
          <DialogDescription>
            {isQuotaExhausted ? (
              <>
                You&apos;ve used{" "}
                <span className="font-semibold text-foreground tabular-nums">
                  {usage.used} of {usage.limit}
                </span>{" "}
                {monthly
                  ? "this month. Your allowance resets on the 1st, or Pro raises the limit."
                  : "on the Free plan. Pro removes the limit."}
              </>
            ) : feature ? (
              "The Free plan doesn't include it. Pro does, along with everything below."
            ) : (
              "Here's what Pro adds to your account."
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border bg-card">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b px-4 py-3">
            <span className="font-semibold">Pro includes</span>
            <span className="text-sm text-muted-foreground tabular-nums">
              $9 a month or $79 a year
            </span>
          </div>
          <ul className="space-y-2 px-4 py-3 text-sm">
            {PRO_INCLUDES.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check
                  className="mt-0.5 size-4 shrink-0 text-success"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button
            id="upgrade-pro-annual"
            className="w-full"
            onClick={() => handleUpgrade("annual")}
            disabled={loading}
          >
            Upgrade yearly, $79
            <span className="font-medium opacity-80">(save 27%)</span>
          </Button>
          <Button
            id="upgrade-pro-monthly"
            variant="outline"
            className="w-full"
            onClick={() => handleUpgrade("monthly")}
            disabled={loading}
          >
            Upgrade monthly, $9
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full text-muted-foreground"
            onClick={() => onOpenChange(false)}
          >
            Not now
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
