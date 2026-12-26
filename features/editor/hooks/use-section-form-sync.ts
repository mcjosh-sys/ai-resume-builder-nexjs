"use client";

import { isEqual } from "lodash";
import { useCallback, useEffect, useRef } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

/**
 * Keeps a section form in step with the resume when the section's data changes
 * from outside the form: undo and redo, an accepted AI rewrite or suggestion, a
 * skill added from the ATS check, or the same form open in the other layout.
 *
 * A form reads its data once, into `defaultValues`. Without this it kept
 * showing the old values after such a change, and its next edit sent them back,
 * silently undoing the change.
 *
 * `values` is the section's data in the form's shape. The form passes what it
 * sends to the editor to `markSent`, so the copy that comes back as `values`
 * isn't taken for an outside change. Any other difference resets the form to
 * `values`, keeping fields `values` leaves out (such as the header photo).
 *
 * The form's watch callback should return straight away while `isResetting()`
 * is true. Otherwise the reset is sent back as a new edit, which also clears
 * the redo stack. RHF calls watch callbacks synchronously during `reset`, so
 * the check has to come before anything the callback awaits.
 */
export function useSectionFormSync<T extends FieldValues>(
  form: UseFormReturn<T>,
  values: Partial<T>,
) {
  const syncedRef = useRef<Partial<T>>(values);
  const resettingRef = useRef(false);

  useEffect(() => {
    if (isEqual(values, syncedRef.current)) return;
    syncedRef.current = values;
    resettingRef.current = true;
    try {
      form.reset({ ...form.getValues(), ...structuredClone(values) });
    } finally {
      resettingRef.current = false;
    }
  }, [form, values]);

  const markSent = useCallback((sent: Partial<T>) => {
    syncedRef.current = sent;
  }, []);

  const isResetting = useCallback(() => resettingRef.current, []);

  return { markSent, isResetting };
}
