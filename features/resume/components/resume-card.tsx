"use client";

import { TapeMeasure } from "@/components/tape-measure";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFromNow } from "@/hooks/use-from-now";
import { useNavigate } from "@/hooks/use-navigate";
import { cn, downloadObject } from "@/lib/utils";
import {
  Copy,
  FileDown,
  Loader2,
  MoreHorizontal,
  Pencil,
  Trash2,
  Type,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { cloneResume, deleteResume } from "../actions/resume.actions";
import { RenameResumeModal } from "./modals/rename-resume-modal";

export type ResumeCardData = {
  id: string;
  title: string | null;
  description: string | null;
  template: string;
  photoUrl: string | null;
  firstName: string | null;
  lastName: string | null;
  updatedAt: Date;
  createdAt: Date;
  atsScore?: number | null;
};

function ResumeAvatar({
  resume,
  fullName,
  size,
}: {
  resume: ResumeCardData;
  fullName: string;
  size: "sm" | "md";
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary font-semibold text-secondary-foreground",
        size === "sm" ? "size-8 text-xs" : "size-10 text-sm",
      )}
    >
      {resume.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resume.photoUrl}
          alt={fullName || "Resume photo"}
          className="h-full w-full object-cover"
        />
      ) : fullName ? (
        <span aria-hidden="true">
          {resume.firstName?.[0]}
          {resume.lastName?.[0]}
        </span>
      ) : (
        <User className="size-4" aria-hidden="true" />
      )}
    </div>
  );
}

const menuTriggerClass =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50";

export function ResumeCard({
  resume,
  onDeleted,
}: {
  resume: ResumeCardData;
  onDeleted?: (id: string) => void;
}) {
  const navigate = useNavigate();
  const router = useRouter();
  const lastEdited = useFromNow(resume.updatedAt);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCloning, setIsCloning] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [resumeTitle, setResumeTitle] = useState(
    resume.title || "Untitled resume",
  );

  const [isDownloading, setIsDownloading] = useState<Record<string, boolean>>(
    {},
  );

  const updateDownloadingStatus = (resumeId: string, status: boolean) => {
    if (status) {
      setIsDownloading((prev) => ({
        ...prev,
        [resumeId]: true,
      }));
      return;
    }
    setIsDownloading((prev) => {
      const { [resumeId]: _, ...rest } = prev;
      return rest;
    });
  };

  const fullName = [resume.firstName, resume.lastName]
    .filter(Boolean)
    .join(" ");

  const handleEdit = () => {
    navigate(`/editor?id=${resume.id}`);
  };

  const handleClone = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCloning) return;
    setIsCloning(true);
    try {
      const cloned = await cloneResume(resume.id);
      if (!cloned.ok) {
        toast.error(cloned.error, {
          action: { label: "See plans", onClick: () => navigate("/billing") },
        });
        return;
      }
      router.refresh();
      navigate(`/editor?id=${cloned.id}`);
      toast.success("Resume duplicated");
    } catch {
      toast.error("Couldn't duplicate the resume. Check your connection and try again.");
    } finally {
      setIsCloning(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteResume(resume.id);
      onDeleted?.(resume.id);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  };

  // The ATS readiness score is saved with the resume. Resumes last saved before
  // it existed still hold 0, so only a positive value is a real measurement.
  const hasScore = typeof resume.atsScore === "number" && resume.atsScore > 0;

  return (
    <>
      <Card
        className={cn(
          "w-full cursor-pointer gap-4 p-4 transition-colors hover:border-mark/40",
          isDeleting && "opacity-50 pointer-events-none",
        )}
        onClick={handleEdit}
      >
        <div className="flex items-start gap-3">
          <ResumeAvatar resume={resume} fullName={fullName} size="md" />

          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-base font-semibold leading-snug">
              <button
                type="button"
                className="line-clamp-1 rounded-sm text-left hover:underline"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEdit();
                }}
              >
                {resumeTitle}
              </button>
            </h3>
            {resume.description && (
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {resume.description}
              </p>
            )}
          </div>

          <ResumeActionsMenu
            title={resumeTitle}
            isDownloading={!!isDownloading[resume.id]}
            isCloning={isCloning}
            isDeleting={isDeleting}
            onEdit={handleEdit}
            onRename={() => setIsRenameOpen(true)}
            onClone={handleClone}
            onDelete={handleDelete}
            download={
              <DownloadPdfMenuItem
                resumeId={resume.id}
                onStatusChange={updateDownloadingStatus}
              />
            }
          />
        </div>

        <div className="mt-auto space-y-3">
          {hasScore && (
            <div className="space-y-1.5">
              <p
                className="text-xs font-medium text-muted-foreground"
                aria-hidden="true"
              >
                ATS readiness
              </p>
              <TapeMeasure
                size="sm"
                label="ATS readiness"
                value={resume.atsScore as number}
              />
            </div>
          )}
          <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
            <span className="capitalize">{resume.template}</span>
            {lastEdited && <span>Edited {lastEdited}</span>}
          </div>
        </div>
      </Card>

      <RenameResumeModal
        isOpen={isRenameOpen}
        onOpenChange={setIsRenameOpen}
        resumeId={resume.id}
        initialTitle={resumeTitle}
        onRenamed={(_, newTitle) => setResumeTitle(newTitle)}
      />
    </>
  );
}

export function ResumeListItem({
  resume,
  onDeleted,
}: {
  resume: ResumeCardData;
  onDeleted?: (id: string) => void;
}) {
  const navigate = useNavigate();
  const router = useRouter();
  const lastEdited = useFromNow(resume.updatedAt);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCloning, setIsCloning] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [resumeTitle, setResumeTitle] = useState(
    resume.title || "Untitled resume",
  );
  const [isDownloading, setIsDownloading] = useState<Record<string, boolean>>(
    {},
  );

  const updateDownloadingStatus = (resumeId: string, status: boolean) => {
    if (status) {
      setIsDownloading((prev) => ({
        ...prev,
        [resumeId]: true,
      }));
      return;
    }
    setIsDownloading((prev) => {
      const { [resumeId]: _, ...rest } = prev;
      return rest;
    });
  };

  const fullName = [resume.firstName, resume.lastName]
    .filter(Boolean)
    .join(" ");

  const handleEdit = () => navigate(`/editor?id=${resume.id}`);

  const handleClone = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCloning) return;
    setIsCloning(true);
    try {
      const cloned = await cloneResume(resume.id);
      if (!cloned.ok) {
        toast.error(cloned.error, {
          action: { label: "See plans", onClick: () => navigate("/billing") },
        });
        return;
      }
      router.refresh();
      navigate(`/editor?id=${cloned.id}`);
      toast.success("Resume duplicated");
    } catch {
      toast.error("Couldn't duplicate the resume. Check your connection and try again.");
    } finally {
      setIsCloning(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteResume(resume.id);
      onDeleted?.(resume.id);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  };

  // The ATS readiness score is saved with the resume. Resumes last saved before
  // it existed still hold 0, so only a positive value is a real measurement.
  const hasScore = typeof resume.atsScore === "number" && resume.atsScore > 0;

  return (
    <>
      <div
        className={cn(
          "grid cursor-pointer grid-cols-[2rem_minmax(0,1fr)_2rem] items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors hover:bg-accent/40 [grid-template-areas:'avatar_title_menu'_'._fit_fit'] sm:grid-cols-[2rem_minmax(0,1fr)_7rem_9rem_2rem] sm:[grid-template-areas:'avatar_title_template_fit_menu']",
          isDeleting && "opacity-50 pointer-events-none",
        )}
        onClick={handleEdit}
      >
        <div className="[grid-area:avatar]">
          <ResumeAvatar resume={resume} fullName={fullName} size="sm" />
        </div>

        <div className="min-w-0 [grid-area:title]">
          <button
            type="button"
            className="block max-w-full truncate rounded-sm text-left text-sm font-semibold hover:underline"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit();
            }}
          >
            {resumeTitle}
          </button>
          <p className="truncate text-xs text-muted-foreground">
            <span className="capitalize sm:hidden">{resume.template}</span>
            {lastEdited && (
              <>
                <span className="sm:hidden" aria-hidden="true">
                  {" · "}
                </span>
                Edited {lastEdited}
              </>
            )}
          </p>
        </div>

        <span className="hidden truncate text-sm capitalize text-muted-foreground [grid-area:template] sm:block">
          {resume.template}
        </span>

        {hasScore && (
          <div className="flex min-w-0 items-center gap-2 [grid-area:fit]">
            <span
              className="text-xs text-muted-foreground sm:hidden"
              aria-hidden="true"
            >
              ATS readiness
            </span>
            <TapeMeasure
              size="sm"
              label="ATS readiness"
              value={resume.atsScore as number}
              className="w-full max-w-44 sm:max-w-none"
            />
          </div>
        )}

        <div className="[grid-area:menu]">
          <ResumeActionsMenu
            title={resumeTitle}
            isDownloading={!!isDownloading[resume.id]}
            isCloning={isCloning}
            isDeleting={isDeleting}
            onEdit={handleEdit}
            onRename={() => setIsRenameOpen(true)}
            onClone={handleClone}
            onDelete={handleDelete}
            download={
              <DropdownMenuItem onClick={(e) => e.stopPropagation()} asChild>
                <DownloadPdfMenuItem
                  resumeId={resume.id}
                  onStatusChange={updateDownloadingStatus}
                />
              </DropdownMenuItem>
            }
          />
        </div>
      </div>

      <RenameResumeModal
        isOpen={isRenameOpen}
        onOpenChange={setIsRenameOpen}
        resumeId={resume.id}
        initialTitle={resumeTitle}
        onRenamed={(_, newTitle) => setResumeTitle(newTitle)}
      />
    </>
  );
}

/**
 * Shared actions menu for the card and list row. Handlers are owned by the
 * caller; the download item is passed in as-is so each view keeps its own
 * wiring.
 */
function ResumeActionsMenu({
  title,
  isDownloading,
  isCloning,
  isDeleting,
  onEdit,
  onRename,
  onClone,
  onDelete,
  download,
}: {
  title: string;
  isDownloading: boolean;
  isCloning: boolean;
  isDeleting: boolean;
  onEdit: () => void;
  onRename: () => void;
  onClone: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
  download: React.ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={menuTriggerClass}
        disabled={isDownloading}
        onClick={(e) => e.stopPropagation()}
        aria-label={
          isDownloading ? `Downloading ${title}` : `Actions for ${title}`
        }
      >
        {isDownloading ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <MoreHorizontal className="size-4" aria-hidden="true" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={onEdit}>
          <Pencil />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={(e) => {
            e.stopPropagation();
            onRename();
          }}
        >
          <Type />
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onClone} disabled={isCloning}>
          <Copy />
          {isCloning ? "Duplicating…" : "Duplicate"}
        </DropdownMenuItem>
        {download}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={onDelete}
          disabled={isDeleting}
        >
          <Trash2 />
          {isDeleting ? "Deleting…" : "Delete"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DownloadPdfMenuItem({
  resumeId,
  onStatusChange,
}: {
  resumeId: string;
  onStatusChange?: (resumeId: string, status: boolean) => void;
}) {
  const handleDownload = async (e: React.MouseEvent, resumeId: string) => {
    e.stopPropagation();
    onStatusChange?.(resumeId, true);
    try {
      const response = await fetch(`/api/resumes/${resumeId}/pdf`);

      if (!response.ok) {
        throw new Error("Failed to generate PDF");
      }

      // Convert response to a blob and trigger browser download
      const blob = await response.blob();
      let filename = "resume.pdf";
      const contentDisposition = response.headers.get("Content-Disposition");
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1];
        }
      }

      downloadObject(filename, blob);

      toast.success("PDF downloaded");
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error(
        "Couldn't generate the PDF. Check your connection and try again.",
      );
    } finally {
      onStatusChange?.(resumeId, false);
    }
  };

  return (
    <DropdownMenuItem onClick={(e) => handleDownload(e, resumeId)}>
      <FileDown />
      Download PDF
    </DropdownMenuItem>
  );
}
