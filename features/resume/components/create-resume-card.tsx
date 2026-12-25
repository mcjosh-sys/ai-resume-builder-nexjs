"use client";
import { UpgradePrompt } from "@/components/upgrade-prompt";
import { Button } from "@/components/ui/button";
import { getCurrentPlan } from "@/features/ai/actions/usage.action";
import { getUserResumes } from "@/features/resume/actions/resume.actions";
import { useModal } from "@/hooks/use-modal";
import { RESUME_LIMITS } from "@/lib/plans";
import { Lock, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { CreateResumeModal } from "./modals/create-resume-modal";

export const CreateResumeCard: React.FC<{ asButton?: boolean }> = ({
  asButton = false,
}) => {
  const modal = useModal();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [resumeCount, setResumeCount] = useState<number | null>(null);
  const [limit, setLimit] = useState<number>(Infinity);

  useEffect(() => {
    Promise.all([
      getUserResumes(),
      getCurrentPlan(),
    ]).then(([resumes, plan]) => {
      setResumeCount(resumes.length);
      setLimit(RESUME_LIMITS[plan as keyof typeof RESUME_LIMITS] ?? 2);
    });
  }, []);

  const isAtLimit =
    resumeCount !== null && limit !== Infinity && resumeCount >= limit;

  const handleClick = () => {
    if (isAtLimit) {
      setUpgradeOpen(true);
      return;
    }
    modal.open();
  };

  return (
    <>
      <UpgradePrompt
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        feature="resume"
        monthly={false}
        usage={
          resumeCount !== null && limit !== Infinity
            ? { used: resumeCount, limit }
            : undefined
        }
      />

      {asButton ? (
        <Button onClick={handleClick} variant="tape">
          {isAtLimit ? (
            <Lock className="size-4" aria-hidden="true" />
          ) : (
            <Plus className="size-4" aria-hidden="true" />
          )}
          New resume
        </Button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full items-start gap-3 rounded-lg border bg-card p-5 text-left text-card-foreground transition-colors hover:border-mark/50 hover:bg-accent/40"
        >
          <span className="mt-0.5 text-muted-foreground" aria-hidden="true">
            {isAtLimit ? <Lock className="size-5" /> : <Plus className="size-5" />}
          </span>
          <span className="space-y-1">
            <span className="block font-semibold">New resume</span>
            <span className="block text-sm text-muted-foreground">
              {isAtLimit
                ? `You've used ${limit} of ${limit} resumes on the Free plan. Upgrade to Pro for unlimited resumes.`
                : "Start a blank resume and choose a template in the editor."}
            </span>
          </span>
        </button>
      )}

      <CreateResumeModal modal={modal} />
    </>
  );
};
