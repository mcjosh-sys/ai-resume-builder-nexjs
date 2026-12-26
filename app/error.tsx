"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useEffect } from "react";

/** Shown when a page throws while rendering. The root layout stays in place. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-svh place-items-center bg-background px-4 py-16">
      <div className="max-w-md space-y-4 text-center">
        <h1 className="font-display text-4xl text-balance">
          Something went wrong
        </h1>
        <p className="text-muted-foreground text-pretty">
          This page couldn&apos;t load. Your saved resumes are safe. Try again,
          or go back to your dashboard.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Button type="button" onClick={reset}>
            Try again
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">Go to your dashboard</Link>
          </Button>
        </div>
        {error.digest && (
          <p className="pt-2 font-mono text-xs text-muted-foreground">
            Error reference: {error.digest}
          </p>
        )}
      </div>
    </main>
  );
}
