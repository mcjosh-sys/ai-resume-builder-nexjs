import { Button } from "@/components/ui/button";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import Link from "next/link";

export function Closing() {
  return (
    <section aria-labelledby="closing-title" className="bg-cloth">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-20 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8 lg:py-24">
        <div className="max-w-2xl">
          <h2
            id="closing-title"
            className="font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.015em] [font-variation-settings:'opsz'_72] sm:text-5xl"
          >
            Start with the job you want.
          </h2>
          <p className="mt-4 text-lg text-chalk-muted">
            Your first two resumes are free, and so is every PDF.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <SignedOut>
            <Button asChild variant="tape" className="h-12 px-6 text-base">
              <Link href="/sign-up">Start your resume</Link>
            </Button>
            <Button asChild variant="chalk" className="h-12 px-6 text-base">
              <Link href="/sign-in">Sign in</Link>
            </Button>
          </SignedOut>
          <SignedIn>
            <Button asChild variant="tape" className="h-12 px-6 text-base">
              <Link href="/dashboard">Open your resumes</Link>
            </Button>
          </SignedIn>
        </div>
      </div>
    </section>
  );
}
