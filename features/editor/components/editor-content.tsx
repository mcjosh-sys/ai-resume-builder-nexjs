"use client";

import { cn } from "@/lib/utils";
import { useEditorContext } from "../contexts/editor-context";
import { EditorBottomNav } from "./editor-bottom-nav";
import { EditorCopilotPanel } from "./editor-copilot-panel";
import { EditorWorkspace } from "./editor-workspace";

export function EditorContent() {
  const { editorState, resumeMetadata } = useEditorContext();
  const {
    activeMobileMode,
    activeDesktopWorkspaceTab,
    setActiveMobileMode,
    setActiveDesktopWorkspaceTab,
    updateResumeMetadata,
  } = editorState;
  const { template: selectedTemplate } = resumeMetadata;

  const handleTemplateChange = (template: string) => {
    updateResumeMetadata({ template });
  };

  return (
    <div className="h-full w-full relative">
      {/* ── Mobile layout (< lg) ── */}
      <div className="lg:hidden">
        <main className="space-y-4 px-4 py-4 pb-28">
          {activeMobileMode === "edit" && (
            <EditorWorkspace
              mode="edit"
              selectedTemplate={selectedTemplate}
              onTemplateChange={handleTemplateChange}
            />
          )}
          {activeMobileMode === "copilot" && <EditorCopilotPanel mobile />}
          {activeMobileMode === "preview" && (
            <EditorWorkspace
              mode="preview"
              selectedTemplate={selectedTemplate}
              onTemplateChange={handleTemplateChange}
            />
          )}
        </main>

        <EditorBottomNav
          activeMode={activeMobileMode}
          onChangeMode={setActiveMobileMode}
        />
      </div>

      {/* ── Desktop layout (≥ lg) ── */}
      <div className="hidden lg:flex lg:h-full">
        {/* Left: edit / preview workspace */}
        <section className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
          {/* Tab strip */}
          <div className="flex shrink-0 items-center gap-2 border-b bg-background px-4 py-2.5">
            <div
              role="group"
              aria-label="Workspace view"
              className="inline-flex gap-0.5 rounded-md border bg-muted p-0.5"
            >
              {(["edit", "preview"] as const).map((tab) => {
                const isActive = activeDesktopWorkspaceTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveDesktopWorkspaceTab(tab)}
                    className={cn(
                      "rounded-sm px-4 py-1.5 text-sm capitalize transition-colors",
                      isActive
                        ? "bg-card font-bold text-foreground ring-1 ring-border"
                        : "font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="p-5">
              <EditorWorkspace
                mode={activeDesktopWorkspaceTab}
                selectedTemplate={selectedTemplate}
                onTemplateChange={handleTemplateChange}
              />
            </div>
          </div>
        </section>

        {/* Right: copilot panel */}
        <aside
          aria-label="Copilot"
          className="h-full w-[360px] shrink-0 overflow-y-auto border-l bg-muted/40"
        >
          <div className="p-4">
            <EditorCopilotPanel />
          </div>
        </aside>
      </div>
    </div>
  );
}
