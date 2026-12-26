"use client";

import { useEditorContext } from "@/features/editor/contexts/editor-context";
import { stepsToTemplateResume } from "@/features/editor/helpers/resume-helpers";
import type { Step } from "@/features/editor/types/editor-resume.type";
import { useDeferredValue, useMemo } from "react";
import { analyzeResume, type AtsReport } from "../engine/analyze";

// The header and the copilot panel both show the report. They pass the same
// steps array, so remembering the last run saves analysing twice per edit.
let last: { steps: Step[]; template: string; job: string; report: AtsReport } | null = null;

function report(steps: Step[], template: string, job: string): AtsReport {
  if (last && last.steps === steps && last.template === template && last.job === job) {
    return last.report;
  }
  const next = analyzeResume(stepsToTemplateResume(steps), {
    templateId: template,
    jobDescription: job,
  });
  last = { steps, template, job, report: next };
  return next;
}

/**
 * The live ATS report for the resume open in the editor. It scores the same
 * data the templates render, with the same rules the server uses when it saves
 * the score, so the number here matches the one on the resume card.
 *
 * Pass `jobDescription` to score against text the user is still typing.
 */
export function useAtsReport(jobDescription?: string): AtsReport {
  const {
    stepper: { steps },
    resumeMetadata: { template, jobDescription: savedJobDescription },
  } = useEditorContext();

  // Deferred so typing in a form never waits on the analysis.
  const deferredSteps = useDeferredValue(steps);
  const deferredJob = useDeferredValue(jobDescription ?? savedJobDescription ?? "");

  return useMemo(
    () => report(deferredSteps, template, deferredJob),
    [deferredSteps, template, deferredJob],
  );
}
