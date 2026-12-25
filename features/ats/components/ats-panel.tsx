"use client";

import { TapeMeasure } from "@/components/tape-measure";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, Info, ListChecks, Loader2, Lock, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import type { AtsCheck, AtsKeywordResult, AtsReport, AtsStepId } from "../engine/analyze";

type AiReview = {
  onRun: () => void;
  busy: boolean;
  /** Why the button is disabled, if it is. */
  unavailableReason?: string;
  /** Suggestion runs this month, when the plan includes them. */
  usage?: { used: number; limit: number };
  /** The plan has no runs left; the button opens the upgrade prompt instead. */
  blocked?: boolean;
};

type AtsPanelProps = {
  report: AtsReport;
  /** The job description field, shared with the Suggestions tab. */
  jobDescription: ReactNode;
  stepLabel: (stepId: AtsStepId) => string;
  onGoToStep: (stepId: AtsStepId) => void;
  onAddSkill: (term: string) => void;
  aiReview: AiReview;
};

function verdict(score: number): string {
  if (score >= 85) return "Ready to send";
  if (score >= 70) return "Close; a few fixes left";
  if (score >= 50) return "Needs work";
  return "Early draft";
}

const lost = (c: AtsCheck) => c.maxPoints - c.points;

function StatusMark({ status }: { status: AtsCheck["status"] }) {
  if (status === "pass") {
    return <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />;
  }
  if (status === "info") {
    return <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />;
  }
  // Issues use the chalk-mark language for edits: solid for failing, outlined for worth fixing.
  return (
    <span
      aria-hidden="true"
      className={cn(
        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold leading-none",
        status === "fail" ? "bg-mark text-background" : "border-[1.5px] border-mark text-mark",
      )}
    >
      !
    </span>
  );
}

const STATUS_LABEL: Record<AtsCheck["status"], string> = {
  fail: "Fix",
  warn: "Improve",
  pass: "Passed",
  info: "Note",
};

function CheckRow({
  check,
  stepLabel,
  onGoToStep,
}: {
  check: AtsCheck;
  stepLabel: (stepId: AtsStepId) => string;
  onGoToStep: (stepId: AtsStepId) => void;
}) {
  return (
    <li className="flex gap-2.5 py-2.5">
      <StatusMark status={check.status} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-medium leading-snug">
          <span className="sr-only">{STATUS_LABEL[check.status]}: </span>
          {check.title}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">{check.detail}</p>
        {check.stepId && check.status !== "pass" && (
          <button
            type="button"
            onClick={() => onGoToStep(check.stepId!)}
            className="rounded-sm text-xs font-semibold text-mark underline underline-offset-2 hover:text-foreground"
          >
            Go to {stepLabel(check.stepId)}
          </button>
        )}
      </div>
    </li>
  );
}

/** Soft skills are shown, not listed: they belong in the bullets, so they get no add button. */
const canAdd = (k: AtsKeywordResult) => k.kind !== "soft";

function KeywordChips({
  keywords,
  onAddSkill,
}: {
  keywords: AtsKeywordResult[];
  onAddSkill: (term: string) => void;
}) {
  const missing = keywords
    .filter((k) => !k.matched)
    .sort((a, b) => (a.importance === "core" ? 0 : 1) - (b.importance === "core" ? 0 : 1));
  const found = keywords.filter((k) => k.matched);

  return (
    <div className="space-y-3">
      {missing.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Missing</p>
          <ul className="flex flex-wrap gap-1.5">
            {missing.map((k) => (
              <li key={k.term}>
                {canAdd(k) ? (
                  <button
                    type="button"
                    onClick={() => onAddSkill(k.term)}
                    title={`Add ${k.term} to your skills`}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-sm border border-dashed border-mark px-2 py-1 text-xs text-foreground transition-colors hover:bg-mark/10",
                      k.importance === "core" && "font-semibold",
                    )}
                  >
                    <Plus aria-hidden="true" className="size-3 text-mark" />
                    <span className="sr-only">Add to skills: </span>
                    {k.term}
                  </button>
                ) : (
                  <span
                    title="Show this in your bullets rather than listing it"
                    className="inline-flex items-center rounded-sm border border-dashed border-border px-2 py-1 text-xs text-muted-foreground"
                  >
                    {k.term}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {found.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Found</p>
          <ul className="flex flex-wrap gap-1.5">
            {found.map((k) => (
              <li
                key={k.term}
                className="inline-flex items-center gap-1 rounded-sm bg-muted px-2 py-1 text-xs text-muted-foreground"
              >
                <Check aria-hidden="true" className="size-3 text-success" />
                {k.term}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs leading-relaxed text-muted-foreground">
        Add only what you can back up. An ATS matches the words; the interviewer checks them.
      </p>
    </div>
  );
}

export function AtsPanel({
  report,
  jobDescription,
  stepLabel,
  onGoToStep,
  onAddSkill,
  aiReview,
}: AtsPanelProps) {
  const [showPassed, setShowPassed] = useState(false);

  const toFix = report.checks
    .filter((c) => c.status === "fail" || c.status === "warn")
    .sort((a, b) => lost(b) - lost(a));
  const notes = report.checks.filter((c) => c.status === "info");
  const passed = report.checks.filter((c) => c.status === "pass");
  const job = report.job;
  const matchedCount = job ? job.keywords.filter((k) => k.matched).length : 0;

  return (
    <div className="space-y-4">
      {/* Score */}
      <Card className="gap-0 py-0">
        <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm font-semibold">
              <h3>ATS readiness</h3>
            </CardTitle>
            <span className="text-xs text-muted-foreground">
              {job ? "Includes job match" : "Format and content"}
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 p-4">
          <div className="flex items-baseline gap-2">
            <span className="font-chalk text-4xl leading-none tabular-nums">{report.score}</span>
            <span className="text-sm text-muted-foreground">/ 100</span>
            <span className="ml-auto text-sm font-medium">{verdict(report.score)}</span>
          </div>
          <TapeMeasure value={report.score} label="ATS readiness" showValue={false} />
          <ul className="space-y-1.5 pt-1">
            {report.categories.map((c) => (
              <li key={c.id} className="flex items-center gap-3 text-xs">
                <span className="w-28 shrink-0 text-muted-foreground">{c.label}</span>
                <span aria-hidden="true" className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-mark"
                    style={{ width: `${Math.round((100 * c.points) / c.maxPoints)}%` }}
                  />
                </span>
                <span className="w-10 shrink-0 text-right tabular-nums text-muted-foreground">
                  {Math.round(c.points)}/{c.maxPoints}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Checks what applicant tracking systems need: contact details they can extract,
            standard sections, dated roles and clear bullets
            {job ? ", plus the words this posting uses" : ""}. It runs as you type, and nothing
            is sent anywhere.
          </p>
        </CardContent>
      </Card>

      {jobDescription}

      {/* Keyword match */}
      {job && job.keywords.length >= 3 && (
        <Card className="gap-0 py-0">
          <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold">
                <h3>Job keywords</h3>
              </CardTitle>
              <span className="text-xs tabular-nums text-muted-foreground">
                {matchedCount} of {job.keywords.length} found
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 p-4">
            {job.title && (
              <p className="text-xs text-muted-foreground">
                Posting: <span className="font-medium text-foreground">{job.title}</span>
              </p>
            )}
            <KeywordChips keywords={job.keywords} onAddSkill={onAddSkill} />
          </CardContent>
        </Card>
      )}

      {/* Checklist */}
      <section aria-labelledby="ats-fix-heading" className="space-y-1">
        <div className="flex items-baseline gap-2 px-1">
          <h3 id="ats-fix-heading" className="text-sm font-semibold">
            {toFix.length > 0 ? "To improve" : "Nothing to fix"}
          </h3>
          {toFix.length > 0 && (
            <span className="text-xs tabular-nums text-muted-foreground">
              {toFix.length}, biggest gains first
            </span>
          )}
        </div>
        {toFix.length > 0 ? (
          <ul className="divide-y rounded-md border bg-card px-3">
            {toFix.map((c) => (
              <CheckRow key={c.id} check={c} stepLabel={stepLabel} onGoToStep={onGoToStep} />
            ))}
          </ul>
        ) : (
          <p className="rounded-md border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
            Every check passes.
          </p>
        )}
      </section>

      {notes.length > 0 && (
        <section aria-labelledby="ats-notes-heading" className="space-y-1">
          <h3 id="ats-notes-heading" className="px-1 text-sm font-semibold">
            Good to know
          </h3>
          <ul className="divide-y rounded-md border bg-card px-3">
            {notes.map((c) => (
              <CheckRow key={c.id} check={c} stepLabel={stepLabel} onGoToStep={onGoToStep} />
            ))}
          </ul>
        </section>
      )}

      {passed.length > 0 && (
        <section className="space-y-1">
          <button
            type="button"
            aria-expanded={showPassed}
            aria-controls="ats-passed-list"
            onClick={() => setShowPassed((v) => !v)}
            className="flex w-full items-center gap-2 rounded-sm px-1 text-left text-sm font-semibold"
          >
            Passed
            <span className="text-xs font-normal tabular-nums text-muted-foreground">{passed.length}</span>
            <ChevronDown
              aria-hidden="true"
              className={cn("ml-auto size-4 text-muted-foreground transition-transform", showPassed && "rotate-180")}
            />
          </button>
          {showPassed && (
            <ul id="ats-passed-list" className="divide-y rounded-md border bg-card px-3">
              {passed.map((c) => (
                <CheckRow key={c.id} check={c} stepLabel={stepLabel} onGoToStep={onGoToStep} />
              ))}
            </ul>
          )}
        </section>
      )}

      {/* AI review */}
      <Card className="gap-0 py-0">
        <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm font-semibold">
              <h3>AI review</h3>
            </CardTitle>
            {aiReview.usage && (
              <span
                className={cn(
                  "text-xs font-medium tabular-nums",
                  aiReview.usage.used >= aiReview.usage.limit ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {aiReview.usage.used}/{aiReview.usage.limit} runs this month
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3 p-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            The copilot reads your resume, the posting and the findings above, then proposes
            line-by-line edits. Nothing changes until you accept each one. Uses one suggestion run.
          </p>
          <Button
            className="w-full"
            variant="outline"
            onClick={aiReview.onRun}
            disabled={aiReview.busy || Boolean(aiReview.unavailableReason)}
          >
            {aiReview.busy ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Reviewing…
              </>
            ) : aiReview.blocked ? (
              <>
                <Lock className="size-4" />
                Get AI edits for this job
              </>
            ) : (
              <>
                <ListChecks className="size-4" />
                Get AI edits for this job
              </>
            )}
          </Button>
          {aiReview.unavailableReason && (
            <p className="text-xs text-muted-foreground">{aiReview.unavailableReason}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
