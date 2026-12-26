import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { summarySchema, SummaryValues } from "@/lib/validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useEditorContext } from "../../contexts/editor-context";
import { useSectionFormSync } from "../../hooks/use-section-form-sync";
import { FormCompProps } from "../../types/editor-resume.type";

function SummaryFormFields({ data, onChange }: FormCompProps<"summary">) {
  const values = { summary: data?.summary || "" };
  const form = useForm<SummaryValues>({
    resolver: zodResolver(summarySchema),
    defaultValues: values,
  });
  const { markSent, isResetting } = useSectionFormSync(form, values);

  useEffect(() => {
    const { unsubscribe } = form.watch(async (values) => {
      if (isResetting()) return;
      const isValid = await form.trigger();
      if (!isValid) return;
      const hasChanged = values.summary !== data.summary;
      if (!hasChanged) return;
      markSent({ summary: values.summary || "" });
      onChange({
        id: "summary",
        data: {
          summary: values.summary,
        },
      });
    });
    return unsubscribe;
  }, [form, data, onChange, markSent, isResetting]);

  return (
    <>
      <Form {...form}>
        <form className="space-y-3">
          <FormField
            control={form.control}
            name="summary"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Professional summary</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Two or three sentences on what you do and the work you want next"
                    className="h-28 resize-none"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </>
  );
}

export default function SummaryForm() {
  const { stepper, updateSection } = useEditorContext();

  if (stepper.current?.id !== "summary") return null;

  const data = stepper.steps.find((section) => section.id === "summary")?.data;

  return <SummaryFormFields data={data ?? {}} onChange={updateSection} />;
}
