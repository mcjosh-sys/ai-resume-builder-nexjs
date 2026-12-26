"use client";

import { useEffect } from "react";
import "./globals.css";

/**
 * Shown when the root layout itself fails, so it renders its own <html> and
 * can't rely on the layout's fonts, theme or providers.
 */
export default function GlobalError({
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
    <html lang="en">
      <body className="antialiased">
        <main className="grid min-h-svh place-items-center bg-background px-4 py-16 text-foreground">
          <div className="max-w-md space-y-4 text-center">
            <h1 className="text-3xl font-semibold text-balance">
              CV Copilot couldn&apos;t load
            </h1>
            <p className="text-muted-foreground text-pretty">
              Something went wrong on our side. Your saved resumes are safe.
              Try again in a moment.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={reset}
                className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Try again
              </button>
              {/* A full page load, since the app shell itself failed. */}
              <a
                href="/dashboard"
                className="inline-flex h-9 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
              >
                Go to your dashboard
              </a>
            </div>
            {error.digest && (
              <p className="pt-2 font-mono text-xs text-muted-foreground">
                Error reference: {error.digest}
              </p>
            )}
          </div>
        </main>
      </body>
    </html>
  );
}
