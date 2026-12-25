"use client";

import { Button } from "@/components/ui/button";
import { useNavigate } from "@/hooks/use-navigate";
import { ArrowRight, FileText } from "lucide-react";
import { useState } from "react";
import { ResumeCard, ResumeCardData, ResumeListItem } from "./resume-card";

interface ResumesListProps {
  resumes: ResumeCardData[];
  showCreateButton?: boolean;
  view?: "grid" | "list";
}

export function ResumesList({
  resumes: initialResumes,
  showCreateButton = false,
  view = "grid",
}: ResumesListProps) {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState(initialResumes);

  const handleDeleted = (id: string) => {
    setResumes((prev) => prev.filter((r) => r.id !== id));
  };

  if (resumes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-12 text-center">
        <FileText className="size-6 text-muted-foreground" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">No resumes yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Start your first one with New resume. Each resume can be fitted to a
            different job.
          </p>
        </div>
        {showCreateButton && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate("/resumes")}
          >
            Go to all resumes
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    );
  }

  if (view === "list") {
    return (
      <div className="overflow-hidden rounded-lg border bg-card">
        <div
          aria-hidden="true"
          className="hidden grid-cols-[2rem_minmax(0,1fr)_7rem_9rem_2rem] items-center gap-x-3 border-b bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground sm:grid"
        >
          <span className="col-span-2">Resume</span>
          <span>Template</span>
          <span>
            {resumes.some((r) => (r.atsScore ?? 0) > 0) ? "ATS readiness" : ""}
          </span>
          <span />
        </div>
        <ul className="divide-y">
          {resumes.map((resume) => (
            <li key={resume.id}>
              <ResumeListItem resume={resume} onDeleted={handleDeleted} />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {resumes.map((resume) => (
        <li key={resume.id} className="flex">
          <ResumeCard resume={resume} onDeleted={handleDeleted} />
        </li>
      ))}
    </ul>
  );
}
