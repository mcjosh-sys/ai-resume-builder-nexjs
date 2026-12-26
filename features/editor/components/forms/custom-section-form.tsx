"use client";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { parseDateInput } from "@/lib/utils";
import { otherFieldSchema, OtherFieldValues } from "@/lib/validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { isEqual } from "lodash";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useEditorContext } from "../../contexts/editor-context";
import { useSectionFormSync } from "../../hooks/use-section-form-sync";
import { OtherFieldStep } from "../../types/editor-resume.type";

interface CustomSectionFormProps {
  step: OtherFieldStep;
  onChange: (step: Pick<OtherFieldStep, "id" | "data">) => void;
}

type CustomSectionValues = NonNullable<OtherFieldValues>;

const customSectionFormValues = (
  data: Partial<CustomSectionValues> | undefined,
): CustomSectionValues => ({
  title: data?.title ?? "",
  subtitle: data?.subtitle ?? "",
  description: data?.description ?? "",
  startDate: data?.startDate ?? "",
  endDate: data?.endDate ?? "",
});

function CustomSectionFormFields({ step, onChange }: CustomSectionFormProps) {
  const data = step.data as OtherFieldValues | undefined;
  const values = customSectionFormValues(data);

  const form = useForm<CustomSectionValues>({
    resolver: zodResolver(otherFieldSchema as any),
    defaultValues: values,
  });
  const { markSent, isResetting } = useSectionFormSync(form, values);

  useEffect(() => {
    const subscription = form.watch((value) => {
      if (isResetting()) return;
      const hasChanged = !isEqual(value, data);
      if (!hasChanged) return;
      const sent = structuredClone(value);
      markSent(customSectionFormValues(sent));
      onChange({
        id: step.id,
        data: sent as any,
      });
    });
    return () => subscription.unsubscribe();
  }, [form, data, onChange, step.id, markSent, isResetting]);

  return (
    <Form {...form}>
      <form className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input {...field} autoFocus placeholder="e.g. Volunteer work" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="subtitle"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Subtitle{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g. Organization name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="startDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start date</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="date"
                    value={parseDateInput(field.value)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="endDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>End date</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="date"
                    value={parseDateInput(field.value)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Description{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={4}
                  placeholder="Briefly describe this section…"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
}

export default function CustomSectionForm() {
  const { stepper, updateSection } = useEditorContext();
  const step = stepper.current;

  if (!step?.id.startsWith("other-field-")) return null;
  const otherFieldStep = stepper.steps.find((s) => s.id === step.id) as
    | OtherFieldStep
    | undefined;
  if (!otherFieldStep) return null;

  // Keyed by section: two custom sections render the same component, so
  // without a key, switching between them kept the first one's form state.
  return (
    <CustomSectionFormFields
      key={otherFieldStep.id}
      step={otherFieldStep}
      onChange={updateSection}
    />
  );
}
