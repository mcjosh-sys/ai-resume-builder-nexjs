"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useEditorContext } from "@/features/editor/contexts/editor-context";
import { ArrowLeft, ArrowRight, Palette } from "lucide-react";
import { useMemo } from "react";
import { RESUME_TEMPLATES } from "../resource/templates";
import AwardsForm from "./forms/awards-form";
import CertificationsForm from "./forms/certifications-form";
import CustomSectionForm from "./forms/custom-section-form";
import EducationForm from "./forms/education-form";
import { HeaderForm } from "./forms/header-form";
import LanguagesForm from "./forms/languages-form";
import ProjectsForm from "./forms/projects-form";
import SkillsForm from "./forms/skills-form";
import SummaryForm from "./forms/summary-form";
import WorkExperienceForm from "./forms/work-experience-form";
import { ResumePreview } from "./resume-preview";
import { TemplateSelector2 } from "./template-selector-2";

type EditorWorkspaceProps = {
  mode: "edit" | "preview";
  selectedTemplate: string;
  onTemplateChange: (templateId: string) => void;
};

export function EditorWorkspace({
  mode,
  selectedTemplate,
  onTemplateChange,
}: EditorWorkspaceProps) {
  const {
    stepper,
    editorState,
    resumeMetadata: { colorHex },
    usage: { currentPlan },
  } = useEditorContext();
  const {
    steps,
    current: currentStep,
    next: nextStep,
    prev: prevStep,
  } = stepper;
  const { updateResumeMetadata } = editorState;

  const handleColorChange = (hex: string) =>
    updateResumeMetadata({ colorHex: hex });

  const enabledSteps = useMemo(
    () => steps.filter((step) => step.enabled !== false),
    [steps],
  );
  const currentEnabledIndex = enabledSteps.findIndex(
    (step) => step.id === currentStep?.id,
  );
  const totalSteps = enabledSteps.length || 1;
  const stepNumber = currentEnabledIndex >= 0 ? currentEnabledIndex + 1 : 1;

  const template = useMemo(
    () =>
      RESUME_TEMPLATES.find((item) => item.id === selectedTemplate) ??
      RESUME_TEMPLATES[0],
    [selectedTemplate],
  );

  /* ── Preview mode ── */
  if (mode === "preview") {
    return (
      <div className="space-y-4">
        {/* Preview toolbar */}
        <div className="flex flex-col gap-3 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold">Preview</h2>
            <p className="text-xs text-muted-foreground">
              {template.name} template
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Color picker */}
            <div className="flex h-9 items-center gap-1.5 rounded-md border border-input bg-background px-2.5 focus-within:ring-2 focus-within:ring-ring">
              <label
                htmlFor="color-picker"
                className="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                title="Choose accent color"
              >
                {colorHex !== "default" ? (
                  <span
                    aria-hidden="true"
                    className="size-3.5 rounded-sm border border-border"
                    style={{ backgroundColor: colorHex }}
                  />
                ) : (
                  <Palette className="size-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Color</span>
                <span className="sr-only sm:hidden">Accent color</span>
              </label>
              <input
                id="color-picker"
                type="color"
                value={colorHex === "default" ? "#3b82f6" : colorHex}
                onChange={(e) => handleColorChange(e.target.value)}
                className="sr-only"
              />
              {colorHex !== "default" && (
                <>
                  <div aria-hidden="true" className="h-4 w-px bg-border" />
                  <button
                    type="button"
                    onClick={() => handleColorChange("default")}
                    className="rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Reset
                  </button>
                </>
              )}
            </div>

            <TemplateSelector2
              selectedId={selectedTemplate}
              onSelect={onTemplateChange}
              userPlan={currentPlan}
            />
          </div>
        </div>

        {/* The page sits on pattern paper, like a garment on the cutting table */}
        <div className="bg-pattern-paper rounded-lg border p-3 sm:p-8">
          <div className="mx-auto max-w-[794px] shadow-[0_1px_2px_rgb(0_0_0/0.08),0_12px_32px_-12px_rgb(0_0_0/0.25)]">
            <ResumePreview template={template} />
          </div>
        </div>
      </div>
    );
  }

  /* ── Edit mode ── */
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="gap-1 border-b px-4 py-4 sm:px-6 [.border-b]:pb-4">
        <CardTitle className="truncate text-lg leading-tight">
          <h2>{currentStep?.title ?? "Pick a section"}</h2>
        </CardTitle>
        {currentStep?.sidebarDesc && (
          <CardDescription>{currentStep.sidebarDesc}</CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-6 px-4 py-6 sm:px-6">
        <HeaderForm />
        <SummaryForm />
        <WorkExperienceForm />
        <EducationForm />
        <ProjectsForm />
        <CertificationsForm />
        <AwardsForm />
        <SkillsForm />
        <LanguagesForm />
        <CustomSectionForm />

        {!currentStep && (
          <div className="rounded-lg border border-dashed p-8 text-center">
            <p className="text-sm font-medium text-muted-foreground">
              Pick a section from the list to start editing.
            </p>
          </div>
        )}

        <Separator />

        {/* Step navigation */}
        <div className="flex items-center justify-between">
          <p className="text-xs tabular-nums text-muted-foreground">
            Section {stepNumber} of {totalSteps}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={prevStep}
              disabled={!stepper.hasPrev}
              type="button"
              aria-label="Previous section"
            >
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Previous</span>
            </Button>
            <Button
              size="sm"
              onClick={nextStep}
              disabled={!stepper.hasNext}
              type="button"
              aria-label="Next section"
            >
              <span className="hidden sm:inline">Next</span>
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
