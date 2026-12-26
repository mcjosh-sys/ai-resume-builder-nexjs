"use client";

import { Button } from "@/components/ui/button";
import { filenameFromDisposition } from "@/lib/filename";
import { cn, downalodObject } from "@/lib/utils";
import { Download, Loader2 } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { toast } from "sonner";

type DownloadPdfButtonProps = Omit<ComponentProps<typeof Button>, "onClick"> & {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
} & (
    | { resumeId: string; prepare?: never }
    | {
        /**
         * Runs before the download and resolves to the resume id. The editor
         * passes its `flush`, so the PDF includes edits not yet auto-saved.
         */
        prepare: () => Promise<string | null>;
        resumeId?: never;
      }
  );

const NOTHING_YET_ERROR =
  "There's nothing to download yet. Add some details to your resume first.";
const SAVE_ERROR =
  "Couldn't save your latest changes, so the PDF wasn't created. Try again.";
const GENERATE_ERROR =
  "Couldn't create the PDF. Check your connection and download again.";

/**
 * Downloads a resume as a PDF, printed on the server from the saved resume
 * (`/api/resumes/[id]/pdf`).
 */
export function DownloadPdfButton({
  resumeId,
  prepare,
  onSuccess,
  onError,
  className,
  children,
  disabled,
  ...props
}: DownloadPdfButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleDownload = async () => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      let id: string | null | undefined = resumeId;
      if (prepare) {
        try {
          id = await prepare();
        } catch (error) {
          console.error("Error saving before the PDF download:", error);
          toast.error(SAVE_ERROR);
          onError?.(error);
          return;
        }
      }
      if (!id) {
        toast.error(NOTHING_YET_ERROR);
        return;
      }

      const response = await fetch(`/api/resumes/${encodeURIComponent(id)}/pdf`);
      if (!response.ok) {
        throw new Error(`Failed to generate PDF (${response.status})`);
      }

      const blob = await response.blob();
      const filename =
        filenameFromDisposition(response.headers.get("Content-Disposition")) ??
        "resume.pdf";
      downalodObject(filename, blob);

      toast.success("PDF downloaded");
      onSuccess?.();
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error(GENERATE_ERROR);
      onError?.(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      {...props}
      onClick={handleDownload}
      disabled={isLoading || disabled}
      aria-busy={isLoading || undefined}
      className={cn(
        "inline-grid [grid-template-areas:'stack'] relative justify-items-center items-center overflow-hidden",
        className,
      )}
    >
      <Loader2
        aria-hidden="true"
        className={cn(
          "[grid-area:stack] transition-opacity",
          isLoading ? "visible animate-spin" : "invisible opacity-0",
        )}
      />
      <span
        className={cn(
          "inline-flex items-center gap-2 [grid-area:stack] transition-opacity",
          !isLoading ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        {children ? children : <Download aria-hidden="true" />}
      </span>
    </Button>
  );
}
