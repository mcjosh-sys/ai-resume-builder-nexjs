"use client";

import { DownloadPdfButton } from "@/components/download-pdf-button";
import { useAtsReport } from "@/features/ats/hooks/use-ats-report";
import { TapeMeasure } from "@/components/tape-measure";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { useSidebar } from "@/components/ui/sidebar";
import { useFromNow } from "@/hooks/use-from-now";
import { cn } from "@/lib/utils";
import { Download, Loader2, Menu, Redo2, Save, Undo2 } from "lucide-react";
import { ComponentProps } from "react";
import { useEditorContext } from "../contexts/editor-context";

/** Ghost controls on the cloth band: chalk text, faint chalk wash on hover. */
const CHALK_GHOST =
  "text-chalk hover:bg-chalk/10 hover:text-chalk dark:hover:bg-chalk/10";

/** Theme toggle restyled as a chalk control for the cloth band. */
const CHALK_THEME_TOGGLE =
  "text-chalk hover:bg-chalk/10 hover:text-chalk dark:hover:bg-chalk/10";

export function EditorShellHeader() {
  const {
    editorState,
    resumeState: { lastSaved, isSaving, hasUnsavedChanges },
    resumeMetadata: { title },
    stepper: { steps },
  } = useEditorContext();

  const { selectedTemplate, colorHex, setActiveMobileMode } = editorState;
  // Live: the same score the server saves, recalculated as the resume changes.
  const { score } = useAtsReport();
  const sidebar = useSidebar();
  const fromNow = useFromNow(lastSaved);

  const header = steps.find((step) => step.id === "header");
  const headerData = header?.id === "header" ? header.data : undefined;
  const fullName = [headerData?.firstName, headerData?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const resumeName = title?.trim() || fullName || "Untitled resume";

  const status = (
    <SaveStatus
      isSaving={isSaving}
      hasUnsavedChanges={hasUnsavedChanges}
      lastSaved={lastSaved}
      fromNow={fromNow}
    />
  );

  return (
    <>
      {/* Mobile header (below the xm breakpoint) */}
      <header className="bg-cloth sticky top-0 z-40 border-b border-cloth-line xm:hidden">
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              onClick={sidebar.toggleSidebar}
              aria-label="Open sections"
              className={CHALK_GHOST}
            >
              <Menu className="size-5" />
            </Button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight text-chalk">
                {resumeName}
              </p>
              {status}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <ThemeToggle className={cn(CHALK_THEME_TOGGLE, "size-8")} />
            <UndoRedoButtons />
            <SaveButton
              variant="ghost"
              size="icon-sm"
              aria-label="Save changes"
              className={CHALK_GHOST}
              iconOnly
            />
            <DownloadPdfButton
              variant="tape"
              size="icon-sm"
              aria-label="Download PDF"
              title="Download PDF"
              steps={steps}
              template={selectedTemplate}
              colorHex={colorHex}
              type="button"
              className="ml-1"
            />
          </div>
        </div>
        {/* Opens the copilot, which starts on the ATS check */}
        <button
          type="button"
          onClick={() => setActiveMobileMode("copilot")}
          aria-label={`ATS readiness ${score} of 100. Open the ATS check`}
          className="flex w-full items-center gap-3 border-t border-cloth-line px-3 py-1.5 text-left"
        >
          <span aria-hidden="true" className="shrink-0 text-xs text-chalk-muted">
            ATS readiness
          </span>
          <TapeMeasure
            value={score}
            label="ATS readiness"
            size="sm"
            className="flex-1 [&>span]:text-chalk"
          />
        </button>
      </header>

      {/* Desktop header (xm breakpoint and up) */}
      <header className="bg-cloth fixed inset-x-0 top-0 z-40 hidden h-16 border-b border-cloth-line xm:block">
        <div className="flex h-full items-center justify-between gap-6 px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Logo link="/dashboard" className="text-chalk" />
            <div aria-hidden="true" className="h-6 w-px bg-cloth-line" />
            <div className="flex min-w-0 flex-col">
              <p className="max-w-64 truncate text-sm font-semibold leading-tight text-chalk">
                {resumeName}
              </p>
              {status}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="mr-2 hidden items-center gap-2.5 lg:flex">
              <span className="text-xs text-chalk-muted">ATS readiness</span>
              <TapeMeasure
                value={score}
                label="ATS readiness"
                size="sm"
                className="w-36 [&>span]:text-chalk"
              />
            </div>
            <ThemeToggle className={CHALK_THEME_TOGGLE} />
            <UndoRedoButtons showLabels />
            <SaveButton variant="chalk" />
            <DownloadPdfButton
              variant="tape"
              steps={steps}
              template={selectedTemplate}
              colorHex={colorHex}
              type="button"
            >
              <Download className="size-4" />
              <span>Download PDF</span>
            </DownloadPdfButton>
          </div>
        </div>
      </header>
    </>
  );
}

function SaveStatus({
  isSaving,
  hasUnsavedChanges,
  lastSaved,
  fromNow,
}: {
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  lastSaved?: Date | null;
  fromNow: string | null;
}) {
  let label: string | null = null;
  if (isSaving) label = "Saving…";
  else if (hasUnsavedChanges) label = "Unsaved changes";
  else if (lastSaved) label = "Saved";

  return (
    <p
      role="status"
      aria-live="polite"
      title={!isSaving && lastSaved && fromNow ? `Saved ${fromNow}` : undefined}
      className="min-h-4 text-xs leading-4 text-chalk-muted"
    >
      {label}
    </p>
  );
}

function SaveButton({
  onClick: _,
  iconOnly = false,
  ...props
}: ComponentProps<typeof Button> & { iconOnly?: boolean }) {
  const {
    resumeState: { isSaving, hasUnsavedChanges, save },
  } = useEditorContext();
  return (
    <Button
      onClick={save}
      type="button"
      {...props}
      disabled={isSaving || !hasUnsavedChanges}
    >
      {isSaving ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Save className="size-4" />
      )}
      {!iconOnly && <span>Save changes</span>}
    </Button>
  );
}

function UndoRedoButtons({ showLabels = false }: { showLabels?: boolean }) {
  const { history } = useEditorContext();
  return (
    <div className="flex items-center">
      <Button
        type="button"
        variant="ghost"
        size={showLabels ? "sm" : "icon-sm"}
        aria-label="Undo (Ctrl+Z)"
        title="Undo (Ctrl+Z)"
        disabled={!history.canUndo}
        onClick={history.undo}
        className={CHALK_GHOST}
      >
        <Undo2 className="size-4 shrink-0" />
        {showLabels && <span className="hidden text-sm lg:inline">Undo</span>}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size={showLabels ? "sm" : "icon-sm"}
        aria-label="Redo (Ctrl+Shift+Z)"
        title="Redo (Ctrl+Shift+Z)"
        disabled={!history.canRedo}
        onClick={history.redo}
        className={CHALK_GHOST}
      >
        <Redo2 className="size-4 shrink-0" />
        {showLabels && <span className="hidden text-sm lg:inline">Redo</span>}
      </Button>
    </div>
  );
}
