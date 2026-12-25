import { PageWrapper } from "@/components/page-wrapper";
import { getUserResumes } from "@/features/resume/actions/resume.actions";
import { CreateResumeCard } from "@/features/resume/components/create-resume-card";
import { ResumesList } from "@/features/resume/components/resumes-list";
import { currentUser } from "@clerk/nextjs/server";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";

export default async function ResumesListPage() {
  const user = (await currentUser())!;
  const resumes = await getUserResumes();

  return (
    <PageWrapper>
      <header className="space-y-3">
        <Link
          href="/dashboard"
          className="-ml-1 inline-flex items-center gap-1 rounded-sm px-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Dashboard
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl [font-variation-settings:'opsz'_48]">
              All resumes
            </h1>
            <p className="text-sm text-muted-foreground tabular-nums">
              {resumes.length === 0
                ? "You haven't made a resume yet."
                : `${resumes.length} resume${resumes.length !== 1 ? "s" : ""}, most recently edited first`}
            </p>
          </div>
          <div className="shrink-0">
            <CreateResumeCard asButton />
          </div>
        </div>
      </header>

      <ResumesList resumes={resumes} />
    </PageWrapper>
  );
}
