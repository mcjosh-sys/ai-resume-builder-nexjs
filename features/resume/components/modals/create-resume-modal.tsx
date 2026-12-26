"use client";

import { LoadingButton } from "@/components/loading-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldSet } from "@/components/ui/field";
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
import { Modal } from "@/hooks/use-modal";
import { useNavigate } from "@/hooks/use-navigate";
import { zodResolver } from "@hookform/resolvers/zod";
import { PropsWithChildren, useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import { createResume } from "../../actions/resume.actions";

const formSchema = z.object({
  title: z.string().min(1, { message: "Title is required." }),
  description: z.string().optional(),
});

const FormDiv: React.FC<PropsWithChildren> = ({ children }) => (
  <div className="flex flex-col gap-2">{children}</div>
);

const FormSpan: React.FC<{ label: string; hint?: string }> = ({
  label = "",
  hint,
}) => (
  <FormLabel className="text-sm font-medium">
    {label}
    {hint && <span className="font-normal text-muted-foreground">{hint}</span>}
  </FormLabel>
);

export const CreateResumeModal = ({ modal }: { modal: Modal }) => {
  const navigate = useNavigate();

  const form = useForm<z.infer<typeof formSchema>>({
    mode: "onChange",
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
    },
  });

  useEffect(() => {
    if (modal.isOpen) {
      form.reset({
        title: `My-Resume-${Date.now().toString().substring(6, 13)}`,
        description: "",
      });
    }
  }, [modal.isOpen]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      modal.close();
    }
  };

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    try {
      const result = await createResume(data);
      if (!result.ok) {
        toast.error(result.error, {
          action: { label: "See plans", onClick: () => navigate("/billing") },
        });
        return;
      }
      navigate(`/editor?id=${result.id}`);
      handleOpenChange(false);
    } catch {
      toast.error("Couldn't create the resume. Check your connection and try again.");
    }
  };

  return (
    <Dialog open={modal.isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={!modal.isLoading}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle className="text-xl">New resume</DialogTitle>
          <DialogDescription>
            Name it after the job it&apos;s for, so it&apos;s easy to find
            later.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <FieldSet disabled={form.formState.isSubmitting}>
              <FormField
                name="title"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormDiv>
                      <FormSpan label="Title" />
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="For example, Data analyst at Northwind"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormDiv>
                  </FormItem>
                )}
              />
              <FormField
                name="description"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormDiv>
                      <FormSpan label="Description" hint="(optional)" />
                      <FormControl>
                        <Textarea
                          {...field}
                          rows={4}
                          placeholder="For example, the link to the job posting"
                          className="resize-none h-24"
                        />
                      </FormControl>
                    </FormDiv>
                  </FormItem>
                )}
              />
            </FieldSet>
            <DialogFooter>
              <LoadingButton
                type="submit"
                isLoading={form.formState.isSubmitting}
                className="mt-6 w-full"
              >
                Create resume
              </LoadingButton>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
