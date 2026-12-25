"use client";

import { Button } from "@/components/ui/button";
import { AISuggestion } from "@/features/ai/prompts/suggestion.prompt";
import { cn } from "@/lib/utils";
import { Check, Loader2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useEditorContext } from "../contexts/editor-context";

// ─── Types ──────────────────────────────────────────────────────────────────

type SuggestionType = AISuggestion["type"];

// ─── Config ─────────────────────────────────────────────────────────────────

const TYPE_LABEL: Record<SuggestionType, string> = {
  insert: "Insert",
  replace: "Replace",
  delete: "Delete",
};

// ─── Empty State ─────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="rounded-md border border-dashed px-4 py-8 text-center">
      <p className="text-sm font-medium text-foreground">No suggestions yet</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Paste a job description above and choose Suggest edits. Each edit
        arrives here for you to accept or reject.
      </p>
    </div>
  );
}

// ─── Chalk-marked change ─────────────────────────────────────────────────────

/** Removed text gets a chalk strike, inserted text a dashed chalk underline. */
function ChalkMarkedChange({ suggestion: s }: { suggestion: AISuggestion }) {
  const original =
    typeof s.original === "string" && s.original.trim() ? s.original : null;
  const suggested =
    typeof s.suggested === "string" && s.suggested.trim() ? s.suggested : null;

  const showOriginal = s.type !== "insert" && original;
  const showSuggested = s.type !== "delete" && suggested;

  if (!showOriginal && !showSuggested) return null;

  return (
    <div className="space-y-1.5 rounded-md bg-muted/60 px-3 py-2 text-sm leading-relaxed">
      {showOriginal && (
        <p className="whitespace-pre-wrap text-muted-foreground">
          <span className="sr-only">Removed: </span>
          <del className="chalk-strike">{original}</del>
        </p>
      )}
      {showSuggested && (
        <p className="whitespace-pre-wrap text-foreground">
          <span className="sr-only">Added: </span>
          <ins className="chalk-insert">{suggested}</ins>
        </p>
      )}
    </div>
  );
}

// ─── Suggestion Item ─────────────────────────────────────────────────────────

type SuggestionItemProps = {
  suggestion: AISuggestion;
  sectionTitle: string;
  isApplying: boolean;
  isAnyApplying: boolean;
  onApply: (suggestion: AISuggestion) => void;
  onReject?: (suggestion: AISuggestion) => void;
};

function SuggestionItem({
  suggestion: s,
  sectionTitle,
  isApplying,
  isAnyApplying,
  onApply,
  onReject,
}: SuggestionItemProps) {
  const [removing, setRemoving] = useState(false);
  const [applied, setApplied] = useState(false);
  const prevIsApplyingRef = useRef(isApplying);

  // Detect when applying transitions from true → false (apply finished)
  useEffect(() => {
    if (prevIsApplyingRef.current && !isApplying) {
      setApplied(true);
      const t = setTimeout(() => setRemoving(true), 600);
      return () => clearTimeout(t);
    }
    prevIsApplyingRef.current = isApplying;
  }, [isApplying]);

  return (
    <article
      aria-label={`${TYPE_LABEL[s.type]} in ${sectionTitle}: ${s.label}`}
      className={cn(
        "overflow-hidden rounded-lg border bg-card p-3",
        "transition-[max-height,opacity,padding,border-color] duration-500 ease-out",
        removing
          ? "pointer-events-none max-h-0 border-0 p-0 opacity-0"
          : "max-h-[80rem] opacity-100",
        applied && !removing && "border-success",
      )}
    >
      {/* Type and section */}
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">
            {TYPE_LABEL[s.type]}
          </span>
          <span aria-hidden="true"> · </span>
          <span>{sectionTitle}</span>
        </p>
        {applied && !removing && (
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-success">
            <Check className="size-3.5" aria-hidden="true" />
            Accepted
          </span>
        )}
      </div>

      <p className="mt-1 text-sm font-semibold leading-snug">{s.label}</p>

      <div className="mt-2">
        <ChalkMarkedChange suggestion={s} />
      </div>

      {/* Decision */}
      <div className="mt-3 flex gap-2">
        <Button
          size="sm"
          className="flex-1"
          onClick={() => onApply(s)}
          disabled={isAnyApplying || applied}
        >
          {isApplying ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}
          {isApplying ? "Accepting…" : applied ? "Accepted" : "Accept"}
        </Button>
        {onReject && (
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={() => onReject(s)}
            disabled={isAnyApplying || applied}
          >
            <X className="size-4" aria-hidden="true" />
            Reject
          </Button>
        )}
      </div>
    </article>
  );
}

// ─── Suggestion List ─────────────────────────────────────────────────────────

export type SuggestionListProps = {
  suggestions: AISuggestion[];
  applyingId: string | null;
  onApply: (suggestion: AISuggestion) => void;
  /** Dismiss a suggestion without applying it. */
  onReject?: (suggestion: AISuggestion) => void;
};

export function SuggestionList({
  suggestions,
  applyingId,
  onApply,
  onReject,
}: SuggestionListProps) {
  const {
    stepper: { steps },
  } = useEditorContext();
  const handleApply = useCallback((s: AISuggestion) => onApply(s), [onApply]);

  const sectionTitle = (sectionId: string) =>
    steps.find((step) => step.id === sectionId)?.title ?? sectionId;

  if (suggestions.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="flex flex-col gap-3">
      {suggestions.map((s) => (
        <SuggestionItem
          key={s.id}
          suggestion={s}
          sectionTitle={sectionTitle(s.sectionId)}
          isApplying={applyingId === s.id}
          isAnyApplying={applyingId !== null}
          onApply={handleApply}
          onReject={onReject}
        />
      ))}
    </div>
  );
}
