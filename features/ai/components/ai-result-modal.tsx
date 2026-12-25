"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AISuggestion } from "@/features/ai/prompts/suggestion.prompt";
import { DiffTemplate } from "@/features/editor/components/templates/diff-template";
import { Step } from "@/features/editor/types/editor-resume.type";
import { Modal } from "@/hooks/use-modal";
import { Check, Loader2, X } from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type AIResultAction = "rewrite" | "suggestions";

export type AIModalData = {
  action: AIResultAction;
  label: string;
  originalSteps: Step[];
  newSteps?: Step[];
  suggestions?: AISuggestion[];
};

export type AIResultModalData = {
  action: AIResultAction;
  label: string;
  originalSteps: Step[];
  newSteps?: Step[];
  suggestions?: AISuggestion[];
};

type AIResultModalProps = {
  modal: Modal<AIResultModalData>;
  onAccept: (data: AIResultModalData) => void;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function AIResultModal({ modal, onAccept }: AIResultModalProps) {
  const { isOpen, isLoading, data, close } = modal;

  const handleAccept = () => {
    if (data) {
      onAccept(data);
    }
    close();
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isLoading) close();
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
        {/* ── Header ── */}
        <DialogHeader className="shrink-0 border-b px-6 py-4">
          <DialogTitle className="text-lg">
            {isLoading
              ? "Drafting changes…"
              : (data?.label ?? "Proposed changes")}
          </DialogTitle>
          <DialogDescription>
            {isLoading
              ? "The copilot is writing proposed changes to your resume."
              : "Review the changes. Nothing on your resume changes until you accept."}
          </DialogDescription>
        </DialogHeader>

        {/* ── Scrollable body ── */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {isLoading && (
            <div
              role="status"
              className="flex flex-col items-center justify-center gap-3 py-20 text-center"
            >
              <Loader2
                className="size-6 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium text-foreground">
                  Reading your resume
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  This can take a few seconds.
                </p>
              </div>
            </div>
          )}

          {!isLoading && data && (
            <>
              {/* Legend */}
              <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-block size-2.5 rounded-[2px] bg-destructive/15 outline outline-destructive/40"
                  />
                  Removed
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-block size-2.5 rounded-[2px] bg-success/15 outline outline-success/40"
                  />
                  Added
                </span>
                <span className="ml-auto tabular-nums">
                  {data.action === "suggestions"
                    ? `${data.suggestions?.length ?? 0} suggestion${(data.suggestions?.length ?? 0) !== 1 ? "s" : ""}`
                    : "Whole resume"}
                </span>
              </div>

              {/* Diff */}
              {data.action === "rewrite" ? (
                <DiffTemplate
                  type="rewrite"
                  originalSteps={data.originalSteps}
                  newSteps={data.newSteps!}
                />
              ) : (
                <DiffTemplate
                  type="suggestions"
                  suggestions={data.suggestions!}
                />
              )}
            </>
          )}

          {!isLoading && !data && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Nothing came back this time. Close this and try again.
            </p>
          )}
        </div>

        {/* ── Footer ── */}
        {!isLoading && data && (
          <DialogFooter className="shrink-0 border-t px-6 py-4">
            <div className="flex w-full gap-3">
              <Button variant="outline" className="flex-1" onClick={close}>
                <X className="size-4" />
                Reject
              </Button>
              <Button className="flex-1" onClick={handleAccept}>
                <Check className="size-4" />
                Accept changes
              </Button>
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
