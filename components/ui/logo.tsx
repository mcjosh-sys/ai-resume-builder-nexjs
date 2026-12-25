import { cn } from "@/lib/utils";
import Link from "next/link";
import React from "react";

/**
 * Typographic wordmark, set like a tailoring house label.
 * Inherits colour from its parent so it works on cloth and on paper.
 */
export const Logo: React.FC<{ className?: string; link?: string }> = ({
  className,
  link,
}) => {
  const mark = (
    <span
      className={cn(
        "font-display text-xl font-extrabold leading-none tracking-[-0.01em] sm:text-2xl [font-variation-settings:'opsz'_48]",
        className,
      )}
    >
      CV Copilot
    </span>
  );

  if (!link) return mark;

  return (
    <Link
      href={link}
      className="rounded-sm focus-visible:outline-offset-4"
      aria-label="CV Copilot home"
    >
      {mark}
    </Link>
  );
};
