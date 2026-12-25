import { PageWrapper } from "@/components/page-wrapper";
import { PaymentToast } from "@/components/payment-toast";
import { getUserResumes } from "@/features/resume/actions/resume.actions";
import { CreateResumeCard } from "@/features/resume/components/create-resume-card";
import { ResumesList } from "@/features/resume/components/resumes-list";
import { currentUser } from "@clerk/nextjs/server";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

export default async function DashboardPage() {
  const user = (await currentUser())!;
  const isFirstSignIn =
    !user.lastSignInAt || user.createdAt === user.lastSignInAt;

  const recentResumes = await getUserResumes(4);

  const greeting = isFirstSignIn ? "Welcome" : "Welcome back";
  const name = user.firstName ? `, ${user.firstName}` : "";

  return (
    <PageWrapper>
      <Suspense fallback={null}>
        <PaymentToast />
      </Suspense>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl [font-variation-settings:'opsz'_48]">
            Your resumes
          </h1>
          <p className="text-sm text-muted-foreground">
            {greeting}
            {name}. Open a resume to keep fitting it, or start a new one for the
            next job.
          </p>
        </div>
        <div className="shrink-0">
          <CreateResumeCard asButton />
        </div>
      </header>

      <section aria-labelledby="recent-resumes" className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="recent-resumes" className="text-base font-semibold">
            Recently edited
          </h2>
          {recentResumes.length > 0 && (
            <Link
              href="/resumes"
              className="inline-flex items-center gap-1 rounded-sm text-sm font-medium text-mark hover:underline"
            >
              All resumes
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
        <ResumesList resumes={recentResumes} view="list" />
      </section>
    </PageWrapper>
  );
}
