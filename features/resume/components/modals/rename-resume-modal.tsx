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
import { zodResolver } from "@hookform/resolvers/zod";
import { PropsWithChildren, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import z from "zod";
import { renameResume } from "../../actions/resume.actions";
import { useRouter } from "next/navigation";

const formSchema = z.object({
  title: z.string().trim().min(1, { message: "Title is required." }).max(120),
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
    {hint && (
      <span className="font-normal text-muted-foreground">{hint}</span>
    )}
  </FormLabel>
);

export type RenameResumeModalProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  resumeId: string;
  initialTitle: string;
  onRenamed?: (id: string, newTitle: string) => void;
};

export const RenameResumeModal = ({
  isOpen,
  onOpenChange,
  resumeId,
  initialTitle,
  onRenamed,
}: RenameResumeModalProps) => {
  const router = useRouter();
  
  const form = useForm<z.infer<typeof formSchema>>({
    mode: "onChange",
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initialTitle,
    },
  });

  useEffect(() => {
    if (isOpen) {
      form.reset({
        title: initialTitle || `My-Resume-${Date.now().toString().substring(6, 13)}`,
      });
    }
  }, [isOpen, initialTitle, form]);

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    await renameResume(resumeId, data.title);
    onRenamed?.(resumeId, data.title);
    router.refresh();
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={!form.formState.isSubmitting}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Rename resume</DialogTitle>
          <DialogDescription>
            Use a name you&apos;ll recognise, such as the job it&apos;s for.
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
            </FieldSet>
            <DialogFooter>
              <LoadingButton
                type="submit"
                isLoading={form.formState.isSubmitting}
                className="mt-6 w-full"
              >
                Rename
              </LoadingButton>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
