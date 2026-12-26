"use client";

import { compileResume } from "@/features/editor/helpers/resume-helpers";
import { Step } from "@/features/editor/types/editor-resume.type";
import { saveResume } from "@/features/resume/actions/resume.actions";
import { AppError } from "@/lib/errors";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import useSimpleDebounce from "./use-simple-debounce";
import { useStateUpdater } from "./use-state-updater";

interface UseAutoSaveResumeProps {
  resumeId?: string | null;
  steps: Step[];
  changeId: string | null;
  template: string;
  colorHex: string;
  lastSaved?: Date | null;
  jobDescription: string;
  atsScore: number | null;
  /**
   * When true, auto-save is suppressed (e.g. while the resume is being
   * fetched on initial load). This prevents a spurious save on first render.
   */
  isLoading?: boolean;
  /**
   * Called after a save that uploaded or removed the photo, with the URL the
   * server now stores (null when removed).
   */
  onPhotoSaved?: (photoUrl: string | null) => void;
}

export const useAutoSaveResume = ({
  resumeId,
  steps,
  changeId,
  template,
  colorHex,
  lastSaved: initialLastSaved,
  jobDescription,
  atsScore,
  isLoading = false,
  onPhotoSaved,
}: UseAutoSaveResumeProps) => {
  const debouncedChangeId = useSimpleDebounce(changeId, { delay: 1000 });

  const [state, setState] = useState({
    error: null as AppError | null,
    lastSaved: initialLastSaved,
    lastSavedChangeId: null as string | null,
    hasUnsavedChanges: false,
    isSaving: false,
    currentResumeId: resumeId,
  });

  const isMountedRef = useRef(true);

  // Refs so that the memoized `save` callback always reads the latest values
  // without needing them as deps (which would recreate `save` too often).
  const debouncedChangeIdRef = useRef(debouncedChangeId);
  debouncedChangeIdRef.current = debouncedChangeId;

  const stateRef = useRef(state);
  stateRef.current = state;

  const stepsRef = useRef(steps);
  stepsRef.current = steps;

  const resumePayloadRef = useRef({ template, colorHex, jobDescription, atsScore });
  resumePayloadRef.current = { template, colorHex, jobDescription, atsScore };

  // The newest change, before the debounce. `flush` saves up to this one.
  // Declared before the effects below that read it, so it's current for them.
  const changeIdRef = useRef(changeId);
  useEffect(() => {
    changeIdRef.current = changeId;
  }, [changeId]);

  // Set as soon as a save settles, not on the next render, so `flush` can
  // read them straight after awaiting one.
  const lastSavedChangeIdRef = useRef<string | null>(null);
  const currentResumeIdRef = useRef(resumeId);
  const inFlightRef = useRef<Promise<boolean> | null>(null);
  // For the Retry button on the failure toast, which runSave can't name itself.
  const runSaveRef = useRef<typeof runSave | null>(null);

  const onPhotoSavedRef = useRef(onPhotoSaved);
  useEffect(() => {
    onPhotoSavedRef.current = onPhotoSaved;
  }, [onPhotoSaved]);

  // The photo the server already has: the File last uploaded, or null after a
  // removal. The header step keeps the picked File after it's uploaded, and
  // the header form sends it again with every edit, so without this every
  // save would upload the same photo again.
  const savedPhotoRef = useRef<File | null | undefined>(undefined);

  const updateState = useStateUpdater(setState);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!initialLastSaved) return;
    updateState({ lastSaved: initialLastSaved });
  }, [initialLastSaved]);

  // Mark unsaved changes only when the debounced changeId is new — and only
  // after the resume has finished loading so we never dirty-flag on first load.
  useEffect(() => {
    if (isLoading) return;
    if (!debouncedChangeId || debouncedChangeId === state.lastSavedChangeId)
      return;
    // A flush already saved the newest change, which includes this one.
    if (changeIdRef.current === lastSavedChangeIdRef.current) return;
    updateState({ error: null, hasUnsavedChanges: true });
  }, [debouncedChangeId, state.lastSavedChangeId, isLoading]);

  // Saves the steps as they are now, recorded as `changeIdToSave`. Resolves
  // to whether it worked. On failure it shows a toast with Retry, unless the
  // caller reports the failure itself (`notify: false`). Stable: it reads
  // everything through refs.
  const runSave = useCallback(
    (
      changeIdToSave: string | null,
      { notify = true }: { notify?: boolean } = {},
    ): Promise<boolean> => {
      const run = async () => {
        try {
          updateState({ error: null, isSaving: true });

          const { template, colorHex, jobDescription, atsScore } =
            resumePayloadRef.current;

          const resumeData = compileResume({
            id: currentResumeIdRef.current ?? undefined,
            steps: stepsRef.current,
            metadata: { template, colorHex, jobDescription, atsScore },
          });

          // Only send a photo change the server doesn't have yet.
          if (resumeData.photo !== undefined && resumeData.photo === savedPhotoRef.current) {
            resumeData.photo = undefined;
          }
          const sentPhoto = resumeData.photo;

          const updatedResume = await saveResume(resumeData);

          if (sentPhoto !== undefined) {
            savedPhotoRef.current = sentPhoto;
            if (isMountedRef.current) onPhotoSavedRef.current?.(updatedResume.photoUrl ?? null);
          }

          lastSavedChangeIdRef.current = changeIdToSave;
          currentResumeIdRef.current = updatedResume.id;
          if (isMountedRef.current)
            updateState({
              lastSavedChangeId: changeIdToSave,
              currentResumeId: updatedResume.id,
              lastSaved: new Date(),
            });
          return true;
        } catch (error) {
          console.error(error);
          if (isMountedRef.current)
            updateState({
              error:
                error instanceof AppError
                  ? error
                  : new AppError("Could not save resume", { status: 500 }),
            });

          if (notify) {
            toast.error("Could not save changes", {
              action: {
                label: "Retry",
                // Does nothing while another save runs; that one reports
                // its own result.
                onClick: () => {
                  if (!inFlightRef.current) void runSaveRef.current?.(changeIdRef.current);
                },
              },
              position: "bottom-right",
            });
          }
          return false;
        } finally {
          if (isMountedRef.current) {
            updateState((prev) => ({
              isSaving: false,
              // A flush can save the newest change before the debounce
              // catches up; then nothing is left to save.
              hasUnsavedChanges:
                !!prev.error ||
                (changeIdToSave !== debouncedChangeIdRef.current &&
                  changeIdToSave !== changeIdRef.current),
            }));
          }
        }
      };

      const promise = run();
      inFlightRef.current = promise;
      promise.finally(() => {
        if (inFlightRef.current === promise) inFlightRef.current = null;
      });
      return promise;
    },
    // `updateState` is stable (wraps `setState`), everything else is via refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [updateState],
  );

  useEffect(() => {
    runSaveRef.current = runSave;
  }, [runSave]);

  // The auto-save: saves up to the debounced change, unless a save is running.
  const save = useCallback(async () => {
    const currentState = stateRef.current;
    if (!currentState.hasUnsavedChanges || currentState.isSaving || inFlightRef.current) return;
    await runSave(debouncedChangeIdRef.current);
  }, [runSave]);

  /**
   * Saves every change made so far, without waiting for the debounce, and
   * resolves to the resume's id. Waits for a save that's already running.
   * Rejects if the save fails, without a toast: the caller says what failed.
   * For anything that reads the saved resume straight away, such as the PDF
   * download.
   */
  const flush = useCallback(async (): Promise<string | null> => {
    while (inFlightRef.current) await inFlightRef.current;
    const latest = changeIdRef.current;
    if (latest !== null && latest !== lastSavedChangeIdRef.current) {
      if (!(await runSave(latest, { notify: false })))
        throw new AppError("Could not save resume", { status: 500 });
    }
    return currentResumeIdRef.current ?? null;
  }, [runSave]);

  // Trigger auto-save whenever there are unsaved changes.
  // Because `save` is now stable, this effect only re-runs when
  // hasUnsavedChanges / isSaving / error change — not on every render.
  useEffect(() => {
    if (!state.hasUnsavedChanges || state.isSaving || state.error) return;
    save();
  }, [state.hasUnsavedChanges, state.isSaving, state.error, save]);

  return { ...state, save, flush };
};
