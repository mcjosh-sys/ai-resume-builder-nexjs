"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { RESUME_TEMPLATES } from "../resource/templates";

type TemplateSelectorProps = {
  selectedId: string;
  onSelect: (id: string) => void;
};

export function TemplateSelector({
  selectedId,
  onSelect,
}: TemplateSelectorProps) {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="text-base">Templates</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {RESUME_TEMPLATES.map((template) => {
          const isSelected = template.id === selectedId;
          return (
            <button
              key={template.id}
              type="button"
              onClick={() => onSelect(template.id)}
              aria-pressed={isSelected}
              className={cn(
                "flex w-full items-center gap-3 rounded-md border p-3 text-left transition-colors",
                isSelected
                  ? "border-primary bg-accent"
                  : "hover:border-muted-foreground/40 hover:bg-muted/50",
              )}
            >
              <div
                aria-hidden="true"
                className={cn("size-10 rounded-md", template.accent)}
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">{template.name}</p>
                  {template.supportsPhoto && (
                    <span className="text-xs text-muted-foreground">
                      With photo
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {template.description}
                </p>
              </div>
              <Button
                variant={isSelected ? "default" : "outline"}
                size="sm"
                type="button"
                asChild
              >
                <span>{isSelected ? "Selected" : "Use"}</span>
              </Button>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
}
