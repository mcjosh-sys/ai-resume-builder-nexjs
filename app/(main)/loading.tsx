import { PageWrapper } from "@/components/page-wrapper";
import { Skeleton } from "@/components/ui/skeleton";

export default function PageLoader() {
  return (
    <PageWrapper>
      <div role="status" className="space-y-8">
        <span className="sr-only">Loading</span>
        <div className="space-y-3" aria-hidden="true">
          <Skeleton className="h-9 w-56 max-w-full" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div
          className="divide-y overflow-hidden rounded-lg border bg-card"
          aria-hidden="true"
        >
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40 max-w-full" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="hidden h-3 w-28 sm:block" />
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
