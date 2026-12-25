"use client";

import { UpgradePrompt } from "@/components/upgrade-prompt";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { FREE_TEMPLATES } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { CheckIcon, ChevronDownIcon, Lock } from "lucide-react";
import { useState } from "react";
import { RESUME_TEMPLATES } from "../resource/templates";
import { ResumePreview } from "./resume-preview";

type TemplateSelectorProps = {
  selectedId: string;
  onSelect: (id: string) => void;
  /** Current user plan — passed from server component parent */
  userPlan?: "FREE" | "PRO" | "TEAM";
};

/** A tiny placeholder dataset so template previews look populated, not blank. */
const PREVIEW_DATA = {
  firstName: "Alex",
  lastName: "Morgan",
  jobTitle: "Senior Product Manager",
  email: "alex.morgan@email.com",
  phone: "+1 (555) 234-5678",
  location: "San Francisco, CA",
  summary:
    "Results-driven product leader with 8+ years building B2B SaaS products. Skilled at translating complex user needs into clear roadmaps.",
  experience: [
    {
      id: "1",
      company: "Acme Corp",
      position: "Senior PM",
      startDate: "2020",
      endDate: "Present",
      current: true,
      location: "San Francisco, CA",
      responsibilities: "<p>Led cross-functional teams to ship 3 major product releases.</p>",
    },
  ],
  education: [
    {
      id: "1",
      institution: "Stanford University",
      degree: "B.S. Computer Science",
      fieldOfStudy: "Computer Science",
      startDate: "2012",
      endDate: "2016",
      current: false,
      location: "Stanford, CA",
    },
  ],
  skills: [
    { id: "1", name: "Product Strategy", level: "Expert" as const },
    { id: "2", name: "Data Analysis", level: "Advanced" as const },
    { id: "3", name: "Roadmapping", level: "Expert" as const },
  ],
  projects: [],
  certifications: [],
  awards: [],
  sections: [],
  otherFields: [],
  photo: undefined,
  links: [],
} as const;

export function TemplateSelector2({ selectedId, onSelect, userPlan = "FREE" }: TemplateSelectorProps) {
  const [open, setOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [lockedTemplate, setLockedTemplate] = useState<string | undefined>();

  const selected = RESUME_TEMPLATES.find((t) => t.id === selectedId) ?? RESUME_TEMPLATES[0];
  const lockedTemplateName =
    RESUME_TEMPLATES.find((t) => t.id === lockedTemplate)?.name ?? lockedTemplate;

  const isLocked = (templateId: string) =>
    userPlan === "FREE" &&
    !FREE_TEMPLATES.includes(templateId as (typeof FREE_TEMPLATES)[number]);

  const handleSelect = (templateId: string) => {
    if (isLocked(templateId)) {
      setLockedTemplate(templateId);
      setUpgradeOpen(true);
      setOpen(false);
      return;
    }
    onSelect(templateId);
    setOpen(false);
  };

  return (
    <>
      <UpgradePrompt
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        feature={`the ${lockedTemplateName} template`}
      />

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-label={`Template: ${selected.name}`}
            className="h-9 flex-1 gap-2 sm:flex-none"
          >
            <span
              aria-hidden="true"
              className={cn("size-3 shrink-0 rounded-sm", selected.accent)}
            />
            {selected.name}
            <ChevronDownIcon className="ml-auto size-4 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="w-115 max-w-[calc(100vw-2rem)] p-0"
          side="bottom"
          align="end"
          sideOffset={6}
        >
          <Command>
            <CommandInput placeholder="Search templates…" />
            <CommandList className="max-h-105">
              <CommandEmpty>No template by that name.</CommandEmpty>
              <CommandGroup heading="Templates">
                {RESUME_TEMPLATES.map((template) => {
                  const isSelected = template.id === selectedId;
                  const locked = isLocked(template.id);
                  return (
                    <CommandItem
                      key={template.id}
                      value={template.name}
                      onSelect={() => handleSelect(template.id)}
                      className="flex items-center gap-3 py-2 cursor-pointer"
                    >
                      {/* Mini template preview */}
                      <div className={cn(
                        "relative h-17 w-12 shrink-0 overflow-hidden rounded-sm border bg-paper",
                        locked && "opacity-60",
                      )}>
                        <div
                          style={{ zoom: 48 / 794 }}
                          className="pointer-events-none"
                        >
                          <ResumePreview
                            template={template}
                            overrideData={PREVIEW_DATA as any}
                            forceColor="default"
                          />
                        </div>
                        {locked && (
                          <div className="absolute inset-0 flex items-center justify-center bg-background/60">
                            <Lock className="size-3 text-foreground" aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">{template.name}</span>
                          {template.supportsPhoto && (
                            <span className="text-xs text-muted-foreground">
                              With photo
                            </span>
                          )}
                          {locked && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                              <Lock className="size-3" aria-hidden="true" />
                              Pro
                            </span>
                          )}
                          <span
                            aria-hidden="true"
                            className={cn(
                              "ml-auto size-2.5 shrink-0 rounded-sm",
                              template.accent,
                            )}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {template.description}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {template.preview.subtitle}
                        </p>
                      </div>

                      {/* Selected check */}
                      <CheckIcon
                        aria-hidden="true"
                        className={cn(
                          "size-4 shrink-0 text-primary transition-opacity",
                          isSelected ? "opacity-100" : "opacity-0",
                        )}
                      />
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </>
  );
}
