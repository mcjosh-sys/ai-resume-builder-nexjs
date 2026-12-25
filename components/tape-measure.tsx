import { cn } from "@/lib/utils";

type TapeMeasureProps = {
  /** 0 to 100 */
  value: number;
  /** Accessible name, e.g. "ATS readiness". */
  label: string;
  /** Show the numeric value beside the tape. */
  showValue?: boolean;
  size?: "sm" | "md";
  className?: string;
};

/**
 * The tailor's tape: a yellow measuring strip with centimetre ticks and a
 * chalk marker at the measured value. Used for the resume's ATS readiness score.
 */
export function TapeMeasure({
  value,
  label,
  showValue = true,
  size = "md",
  className,
}: TapeMeasureProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-valuetext={`${clamped} of 100`}
        className={cn(
          "tape-ticks relative w-full min-w-16 overflow-hidden rounded-[2px] shadow-[inset_0_-1px_0_rgb(0_0_0/0.12)]",
          size === "sm" ? "h-3" : "h-4",
        )}
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-0 right-0 bg-tape-foreground/55 mix-blend-multiply"
          style={{ left: `${clamped}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-y-[-2px] w-[3px] -translate-x-1/2 rounded-full bg-cloth ring-1 ring-tape"
          style={{ left: `${clamped}%` }}
        />
      </div>
      {showValue && (
        <span
          className={cn(
            "tabular-nums font-semibold text-foreground",
            size === "sm" ? "text-xs" : "text-sm",
          )}
          aria-hidden="true"
        >
          {clamped}
        </span>
      )}
    </div>
  );
}
