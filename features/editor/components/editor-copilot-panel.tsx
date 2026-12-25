"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { UpgradePrompt } from "@/components/upgrade-prompt";
import {
  AIResultModal,
  AIResultModalData,
} from "@/features/ai/components/ai-result-modal";
import { AISuggestion } from "@/features/ai/prompts/suggestion.prompt";
import { useModal } from "@/hooks/use-modal";
import { useResumeAI } from "@/hooks/use-resume-ai";
import useSimpleDebounce from "@/hooks/use-simple-debounce";
import { cn } from "@/lib/utils";
import { useAISuggestionStore } from "@/store/ai-suggestions.store";
import { AI_LIMITS } from "@/lib/plans";
import { ListChecks, Loader2, Lock, PenLine, Target } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useEditorContext } from "../contexts/editor-context";
import { applySuggestion } from "../helpers/ai-helpers";
import { SuggestionList } from "./suggestion-list";

type EditorCopilotPanelProps = {
  mobile?: boolean;
};

const APPLY_ERROR =
  "Couldn't apply this suggestion. The text it targets may have changed; make the edit by hand instead.";

const QUICK_ACTIONS = [
  {
    id: "rewrite",
    label: "Rewrite resume",
    description: "Tightens every section. You review each change first.",
    icon: PenLine,
    feature: "REWRITE" as const,
  },
  {
    id: "tailor",
    label: "Tailor to a job",
    description: "Rewrites the resume to fit a job description.",
    icon: Target,
    feature: "TAILOR" as const,
  },
] as const;

export function EditorCopilotPanel({
  mobile = false,
}: EditorCopilotPanelProps) {
  const [activeTab, setActiveTab] = useState<"actions" | "suggestions">(
    "actions",
  );
  const [isTailorModalOpen, setIsTailorModalOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradeFeature, setUpgradeFeature] = useState<string | undefined>();
  const [upgradeUsage, setUpgradeUsage] = useState<
    { used: number; limit: number } | undefined
  >();

  const {
    usage: { currentPlan, usageSummary, refresh: refreshUsage },
    stepper: { steps },
    editorState: { updateResumeMetadata },
    resumeMetadata: { jobDescription: resumeJobDescription },
    setSteps,
  } = useEditorContext();
  const isPro = currentPlan === "PRO" || currentPlan === "TEAM";

  const [applyingId, setApplyingId] = useState<string | null>(null);
  const { suggestions, isSuggesting } = useAISuggestionStore();
  const removeSuggestion = useAISuggestionStore((s) => s.removeSuggestion);

  const [jobDescription, setJobDescription] = useState(resumeJobDescription);
  const {
    status: aiStatus,
    rewrite,
    tailor,
    getSuggestions,
  } = useResumeAI({ steps });

  const debouncedJobDescription = useSimpleDebounce(jobDescription, {
    delay: 500,
  });

  // Load plan & usage on mount
  // useEffect(() => {
  //   Promise.all([getAIUsageSummary(), getCurrentPlan()]).then(
  //     ([summary, plan]) => {
  //       setUsageSummary(summary);
  //       setIsPro(plan === "PRO" || plan === "TEAM");
  //     },
  //   );
  // }, []);

  useEffect(() => {
    if (debouncedJobDescription) {
      updateResumeMetadata({ jobDescription: debouncedJobDescription });
    }
  }, [debouncedJobDescription, updateResumeMetadata]);

  const aiModal = useModal<AIResultModalData>();

  const getUsageFor = (feature: "REWRITE" | "TAILOR" | "SUGGESTIONS") =>
    usageSummary.find((u) => u.feature === feature);

  /** Returns true and opens upgrade prompt if the action is blocked */
  const guardAction = (
    feature: "REWRITE" | "TAILOR" | "SUGGESTIONS",
    label: string,
  ): boolean => {
    const usage = getUsageFor(feature);
    if (!usage) return false;
    if (usage.hardBlocked || usage.used >= usage.limit) {
      setUpgradeFeature(label);
      setUpgradeUsage(
        usage.hardBlocked
          ? undefined
          : { used: usage.used, limit: usage.limit },
      );
      setUpgradeOpen(true);
      return true;
    }
    return false;
  };

  const handleAccept = (data: AIResultModalData) => {
    if (data.action === "rewrite" && data.newSteps) {
      setSteps(data.newSteps);
    }
  };

  const handleRewrite = async () => {
    if (guardAction("REWRITE", "Rewrite")) return;
    aiModal.open();
    aiModal.setIsLoading(true);
    try {
      const newSteps = await rewrite();
      if (newSteps) {
        aiModal.updateData({
          action: "rewrite",
          label: "Rewritten resume",
          originalSteps: steps,
          newSteps,
        });
      } else {
        aiModal.close();
      }
    } catch {
      aiModal.close();
    } finally {
      aiModal.setIsLoading(false);
      // Refresh usage after action
      await refreshUsage();
    }
  };

  const handleAnalyzeAndOptimize = () => {
    if (!jobDescription.trim()) return;
    if (guardAction("SUGGESTIONS", "Suggestions")) return;
    getSuggestions(jobDescription).then(() => {
      refreshUsage();
    });
  };

  const handleTailorJob = async () => {
    setIsTailorModalOpen(false);
    if (!jobDescription.trim()) return;
    if (guardAction("TAILOR", "Tailor to a job")) return;
    aiModal.open();
    aiModal.setIsLoading(true);
    try {
      const newSteps = await tailor(jobDescription);
      if (newSteps) {
        aiModal.updateData({
          action: "rewrite",
          label: "Tailored resume",
          originalSteps: steps,
          newSteps,
        });
      } else {
        aiModal.close();
      }
    } catch {
      aiModal.close();
    } finally {
      aiModal.setIsLoading(false);
      await refreshUsage();
    }
  };

  const handleApplySuggestion = async (suggestion: AISuggestion) => {
    setApplyingId(suggestion.id);
    try {
      const { isUpdated, steps: newSteps } = await applySuggestion(
        suggestion,
        steps,
      );
      if (isUpdated) {
        setSteps(newSteps);
        toast.success("Suggestion accepted", {
          position: "top-right",
        });
      } else {
        toast.error(APPLY_ERROR, { position: "top-right" });
      }
    } catch (err) {
      console.error(err);
      toast.error(APPLY_ERROR, { position: "top-right" });
    } finally {
      setTimeout(() => {
        removeSuggestion(suggestion.id);
        setApplyingId(null);
      }, 1200);
    }
  };

  const quickActionHandlers: Record<string, () => void> = {
    rewrite: handleRewrite,
    tailor: () => setIsTailorModalOpen(true),
  };

  const isAIRunning =
    aiModal.isOpen && aiModal.isLoading && aiStatus !== "idle";

  return (
    <>
      {/* ── Upgrade Prompt ── */}
      <UpgradePrompt
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        feature={upgradeFeature}
        usage={upgradeUsage}
      />

      {/* ── AI Result Modal ── */}
      <AIResultModal modal={aiModal} onAccept={handleAccept} />

      {/* ── Tailor to Job Modal ── */}
      <Dialog open={isTailorModalOpen} onOpenChange={setIsTailorModalOpen}>
        <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Tailor to a job</DialogTitle>
            <DialogDescription>
              Paste the job description you are applying for. The copilot
              rewrites your resume to fit it, and you review every change before
              anything is applied.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job description"
            aria-label="Job description"
            className="h-full min-h-40 resize-none"
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsTailorModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleTailorJob}
              disabled={aiStatus !== "idle" || !jobDescription.trim()}
            >
              <Target className="size-4" />
              Tailor resume
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Panel Body ── */}
      <div className={cn("space-y-4", mobile && "space-y-5")}>
        {/* Panel heading */}
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-semibold leading-tight">Copilot</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Proposes edits. Nothing on the page changes until you accept.
            </p>
          </div>

          {/* Mobile tab switcher */}
          {mobile && (
            <div
              role="group"
              aria-label="Copilot view"
              className="grid grid-cols-2 gap-0.5 rounded-md border bg-muted p-0.5"
            >
              {(["actions", "suggestions"] as const).map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 rounded-sm px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-card font-bold text-foreground ring-1 ring-border"
                        : "font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab === "actions" ? "Rewrite" : "Suggestions"}
                    {tab === "suggestions" && suggestions.length > 0 && (
                      <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-primary px-1 text-[10px] font-semibold tabular-nums text-primary-foreground">
                        {suggestions.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Rewrite and tailor */}
        {(!mobile || activeTab === "actions") && (
          <Card className="gap-0 py-0">
            <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
              <CardTitle className="text-sm font-semibold">
                <h3>Rewrite</h3>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 p-2">
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                const usage = getUsageFor(action.feature);
                const isBlocked = usage
                  ? usage.hardBlocked || usage.used >= usage.limit
                  : false;

                return (
                  <button
                    key={action.id}
                    type="button"
                    disabled={isAIRunning}
                    onClick={() => quickActionHandlers[action.id]?.()}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors",
                      "hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50",
                    )}
                  >
                    <Icon
                      className="mt-0.5 size-4 shrink-0 text-foreground"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <p className="text-sm font-semibold">{action.label}</p>
                        {isBlocked && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                            <Lock className="size-3" aria-hidden="true" />
                            {usage?.hardBlocked
                              ? "Pro plan"
                              : "Monthly limit reached"}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {action.description}
                      </p>
                    </div>
                    {/* Usage this month */}
                    {usage && !usage.hardBlocked && (
                      <span
                        title={`${usage.used} of ${usage.limit} used this month`}
                        className={cn(
                          "mt-0.5 shrink-0 text-xs font-medium tabular-nums",
                          usage.used >= usage.limit
                            ? "text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {usage.used}/{usage.limit}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Plan note for free users: plain numbers, no pitch */}
              {!isPro && (
                <div className="mx-1 mt-2 mb-1 rounded-md border border-dashed px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  Free includes {AI_LIMITS.FREE.SUGGESTIONS} suggestion run
                  {AI_LIMITS.FREE.SUGGESTIONS === 1 ? "" : "s"} a month. Pro
                  adds {AI_LIMITS.PRO.REWRITE} rewrites, {AI_LIMITS.PRO.TAILOR}{" "}
                  tailor runs and {AI_LIMITS.PRO.SUGGESTIONS} suggestion runs a
                  month.{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setUpgradeFeature(undefined);
                      setUpgradeUsage(undefined);
                      setUpgradeOpen(true);
                    }}
                    className="rounded-sm font-semibold text-mark underline underline-offset-2 hover:text-foreground"
                  >
                    See Pro
                  </button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Job description + suggestions */}
        {(!mobile || activeTab === "suggestions") && (
          <>
            <Card className="gap-0 py-0">
              <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm font-semibold">
                    <h3>
                      <label htmlFor="copilot-job-description">
                        Job description
                      </label>
                    </h3>
                  </CardTitle>
                  {/* Suggestion runs this month */}
                  {(() => {
                    const u = getUsageFor("SUGGESTIONS");
                    if (!u || u.hardBlocked) return null;
                    return (
                      <span
                        className={cn(
                          "text-xs font-medium tabular-nums",
                          u.used >= u.limit
                            ? "text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {u.used}/{u.limit} runs this month
                      </span>
                    );
                  })()}
                </div>
              </CardHeader>
              <CardContent className="space-y-3 p-3">
                <Textarea
                  id="copilot-job-description"
                  rows={4}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job you're applying for. Suggestions are written against it."
                  className="max-h-48 resize-none text-sm"
                />
                <Button
                  className="w-full"
                  onClick={handleAnalyzeAndOptimize}
                  disabled={isSuggesting || !jobDescription.trim()}
                >
                  {isSuggesting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Suggesting edits…
                    </>
                  ) : (
                    <>
                      <ListChecks className="size-4" />
                      Suggest edits
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Suggestions sit on the panel ground as flat cards, not nested in one */}
            <section aria-labelledby="copilot-suggestions-heading">
              <div className="mb-2 flex items-baseline gap-2 px-1">
                <h3
                  id="copilot-suggestions-heading"
                  className="text-sm font-semibold"
                >
                  Suggestions
                </h3>
                {suggestions.length > 0 && (
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">
                    {suggestions.length} waiting
                  </span>
                )}
              </div>
              <SuggestionList
                suggestions={suggestions}
                applyingId={applyingId}
                onApply={handleApplySuggestion}
                onReject={(suggestion) => removeSuggestion(suggestion.id)}
              />
            </section>
          </>
        )}
      </div>
    </>
  );
}
