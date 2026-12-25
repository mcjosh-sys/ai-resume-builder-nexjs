"use client";

import { cn } from "@/lib/utils";
import { useAISuggestionStore } from "@/store/ai-suggestions.store";
import { Eye, FileText, ListChecks } from "lucide-react";

export type MobileEditorMode = "edit" | "copilot" | "preview";

type EditorBottomNavProps = {
  activeMode: MobileEditorMode;
  onChangeMode: (mode: MobileEditorMode) => void;
};

const NAV_ITEMS: Array<{
  id: MobileEditorMode;
  label: string;
  icon: typeof FileText;
}> = [
  { id: "edit", label: "Edit", icon: FileText },
  { id: "copilot", label: "Copilot", icon: ListChecks },
  { id: "preview", label: "Preview", icon: Eye },
];

export function EditorBottomNav({
  activeMode,
  onChangeMode,
}: EditorBottomNavProps) {
  const suggestionCount = useAISuggestionStore((s) => s.suggestions.length);

  return (
    <nav
      aria-label="Editor views"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background p-2 xm:left-64 lg:hidden"
    >
      <div className="grid grid-cols-3 gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeMode === item.id;
          const badge = item.id === "copilot" && suggestionCount > 0 ? suggestionCount : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeMode(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center gap-1 rounded-md px-3 py-2.5 text-xs transition-colors",
                isActive
                  ? "bg-accent font-bold text-accent-foreground"
                  : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {badge !== null && (
                <span
                  className="absolute right-[calc(50%-1.75rem)] top-1.5 flex h-4 min-w-4 items-center justify-center rounded-sm bg-primary px-1 text-[10px] font-semibold tabular-nums text-primary-foreground"
                  aria-hidden="true"
                >
                  {badge > 9 ? "9+" : badge}
                </span>
              )}
              <Icon
                className={cn("size-5", isActive && "text-primary")}
                aria-hidden="true"
              />
              <span>
                {item.label}
                {badge !== null && (
                  <span className="sr-only">, {badge} suggestions waiting</span>
                )}
              </span>
              {/* Active marker: an underline under the label */}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 left-1/2 h-0.5 w-8 -translate-x-1/2 bg-primary"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
