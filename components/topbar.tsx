"use client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { getCurrentPlan } from "@/features/ai/actions/usage.action";
import { UserButton } from "@clerk/nextjs";
import { CreditCard } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./theme-toggle";

function PlanBadge() {
  const [plan, setPlan] = useState<"FREE" | "PRO" | "TEAM" | null>(null);

  useEffect(() => {
    getCurrentPlan().then((p) => setPlan(p as "FREE" | "PRO" | "TEAM"));
  }, []);

  if (!plan) return null;

  if (plan === "FREE") {
    return (
      <Button asChild variant="chalk" size="sm">
        <Link href="/#pricing">Upgrade</Link>
      </Button>
    );
  }

  return (
    <span className="rounded-sm border border-chalk/30 px-1.5 py-0.5 text-xs font-semibold text-chalk-muted">
      <span className="sr-only">Current plan: </span>
      {plan === "TEAM" ? "Team" : "Pro"}
    </span>
  );
}

export function Topbar() {
  const pathname = usePathname();
  const isEditorRoute = pathname.startsWith("/editor");
  if (isEditorRoute) return null;
  return (
    <header className="bg-cloth sticky top-0 z-20 border-b border-cloth-line">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6"
      >
        <Logo link="/dashboard" className="text-chalk" />

        <div className="flex items-center gap-2 sm:gap-3">
          <PlanBadge />
          <ThemeToggle className="text-chalk hover:bg-chalk/10 hover:text-chalk dark:hover:bg-chalk/10" />
          <UserButton
            appearance={{
              elements: {
                userButtonTrigger: {
                  borderRadius: "9999px",
                  "&:focus": { boxShadow: "none" },
                  "&:focus-visible": {
                    outline: "2px solid var(--chalk-blue)",
                    outlineOffset: "2px",
                  },
                },
                avatarBox: {
                  width: 32,
                  height: 32,
                  boxShadow:
                    "0 0 0 1px color-mix(in oklch, var(--chalk) 40%, transparent)",
                },
              },
            }}
          >
            <UserButton.MenuItems>
              <UserButton.Link
                label="Billing"
                labelIcon={<CreditCard size={16} />}
                href="/billing"
              />
            </UserButton.MenuItems>
          </UserButton>
        </div>
      </nav>
    </header>
  );
}
