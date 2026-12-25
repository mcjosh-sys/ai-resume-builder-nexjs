"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

/**
 * Reads the ?payment= query param set by the Paystack callback route
 * and shows the appropriate toast notification.
 * Rendered inside the dashboard page (client island).
 */
export function PaymentToast() {
  const params = useSearchParams();
  const payment = params.get("payment");
  const reason = params.get("reason");

  useEffect(() => {
    if (!payment) return;

    if (payment === "success") {
      toast.success("You're on Pro now", {
        description:
          "Your subscription is active: unlimited resumes, all 15 templates and higher monthly AI limits.",
        duration: 6000,
        position: "top-center",
      });
    } else if (payment === "failed") {
      const msg =
        reason === "no_reference"
          ? "We couldn't confirm the payment because the redirect had no reference. If you were charged, email support@cvcopilot.app and we'll update your plan."
          : "The payment didn't go through. You can try again from the pricing page.";
      toast.error("Payment not completed", {
        description: msg,
        duration: 8000,
        position: "top-center",
      });
    }

    // Remove params from URL without a re-render
    const url = new URL(window.location.href);
    url.searchParams.delete("payment");
    url.searchParams.delete("reason");
    window.history.replaceState({}, "", url.toString());
  }, [payment, reason]);

  return null;
}
