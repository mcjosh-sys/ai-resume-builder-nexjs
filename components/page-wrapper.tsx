import { cn } from "@/lib/utils";
import { BaseProps } from "@/types/component.types";

export function PageWrapper({
  children,
  className,
  fullWidth,
}: BaseProps<{ fullWidth?: boolean }>) {
  return (
    <div
      className={cn(
        "w-full space-y-8 px-4 pt-8 pb-12 sm:px-6 sm:pt-10",
        !fullWidth && "max-w-7xl mx-auto",
        className,
      )}
    >
      {children}
    </div>
  );
}
