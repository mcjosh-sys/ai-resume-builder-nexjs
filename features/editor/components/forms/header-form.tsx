"use client";

import { ProfilePhotoSelector } from "@/components/profile-photo-selector";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { headerSchema, HeaderValues } from "@/lib/validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useEditorContext } from "../../contexts/editor-context";
import { useSectionFormSync } from "../../hooks/use-section-form-sync";
import { FormCompProps } from "../../types/editor-resume.type";
import { JobTitleField } from "./job-title-field";

type HeaderData = FormCompProps<"header">["data"];

/** The header fields this form edits. The photo is left out: it's a File here
 * and a URL in the resume, so it's never reset from outside. */
const headerFormValues = (data: HeaderData) => ({
  firstName: data.firstName ?? "",
  lastName: data.lastName ?? "",
  jobTitle: data.jobTitle ?? [],
  city: data.city ?? "",
  country: data.country ?? "",
  phone: data.phone ?? "",
  email: data.email ?? "",
});

function HeaderFormFields({
  data,
  onChange,
  experienceTitles,
  canAddPhoto,
}: FormCompProps<"header"> & { experienceTitles: string[]; canAddPhoto: boolean }) {
  const values = headerFormValues(data);
  const form = useForm<HeaderValues>({
    resolver: zodResolver(headerSchema),
    defaultValues: { ...values, photo: undefined },
  });
  const { markSent, isResetting } = useSectionFormSync(form, values);

  useEffect(() => {
    const subscription = form.watch(async (value) => {
      if (isResetting()) return;
      const { links, ...rest } = value;
      await form.trigger();
      // A field that doesn't validate yet (an email still being typed) keeps
      // its last saved value, so it never holds back the rest of the header.
      const next: Record<string, unknown> = { ...data, ...rest };
      for (const key of Object.keys(rest) as (keyof typeof rest)[]) {
        if (form.getFieldState(key).invalid) {
          next[key] = data[key as keyof typeof data];
        }
      }
      markSent(headerFormValues(next as HeaderData));
      onChange({
        id: "header",
        data: next as HeaderData,
      });
    });

    return () => subscription.unsubscribe();
  }, [form, data, onChange, markSent, isResetting]);

  return (
    <>
      <Form {...form}>
        <form className="space-y-3">
          {canAddPhoto && (
            <div className="w-full flex items-center justify-center">
              <FormField
                control={form.control}
                name="photo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="sr-only">Photo</FormLabel>
                    <FormControl>
                      <ProfilePhotoSelector
                        value={field.value ?? data.photoUrl}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Last name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="jobTitle"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Job title</FormLabel>
                <FormControl>
                  <JobTitleField
                    value={field.value ?? []}
                    onChange={field.onChange}
                    experienceTitles={experienceTitles}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input {...field} type="tel" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input {...field} type="email" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {/* <FormField
            control={form.control}
            name="summary"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Professional summary</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="A brief, engaging text about yourself"
                    className="h-24 resize-none"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          /> */}
        </form>
      </Form>
    </>
  );
}

export const HeaderForm = () => {
  const { stepper, updateSection, usage } = useEditorContext();

  if (stepper.current?.id !== "header") return null;

  // No free template shows a photo, so free users get no picker. It waits for
  // the plan to load (the plan reads FREE until then), so it never flashes up.
  const canAddPhoto = usage.isLoaded && usage.currentPlan !== "FREE";

  const data = stepper.steps.find((section) => section.id === "header")?.data;
  const experience = stepper.steps.find((section) => section.id === "experience");
  const experienceTitles = (experience?.data?.workExperiences ?? [])
    .map((item) => item.position ?? "")
    .filter((position) => position.trim().length > 0);

  return (
    <HeaderFormFields
      data={data ?? {}}
      onChange={updateSection}
      experienceTitles={experienceTitles}
      canAddPhoto={canAddPhoto}
    />
  );
};
