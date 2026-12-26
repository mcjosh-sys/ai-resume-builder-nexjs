import RichTextEditor from "@/components/rich-text-editor";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn, parseDateInput } from "@/lib/utils";
import { projectSchema, ProjectValues } from "@/lib/validation";
import {
  closestCenter,
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { zodResolver } from "@hookform/resolvers/zod";
import { isEqual } from "lodash";
import { GripHorizontal, Plus, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { useFieldArray, useForm, UseFormReturn } from "react-hook-form";
import { useEditorContext } from "../../contexts/editor-context";
import { useSectionFormSync } from "../../hooks/use-section-form-sync";
import { FormCompProps } from "../../types/editor-resume.type";

function ProjectsFormFields({ data, onChange }: FormCompProps<"projects">) {
  const values = { projects: (data?.projects as any) ?? [] };
  const form = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: values,
  });
  const { markSent, isResetting } = useSectionFormSync(form, values);

  useEffect(() => {
    const subscription = form.watch((value) => {
      if (isResetting()) return;
      const projects = value.projects?.filter((p) => p !== undefined);
      const hasChanged = !isEqual(projects, data.projects);
      if (!hasChanged) return;
      const sent = structuredClone(projects ?? []);
      markSent({ projects: sent });
      onChange({
        id: "projects",
        data: {
          projects: sent,
        },
      });
    });

    return () => subscription.unsubscribe();
  }, [form, data, onChange, markSent, isResetting]);

  const { fields, append, remove, move } = useFieldArray({
    control: form.control,
    name: "projects",
  });

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = fields.findIndex((field) => field.id === active.id);
      const newIndex = fields.findIndex((field) => field.id === over.id);
      move(oldIndex, newIndex);
      return arrayMove(fields, oldIndex, newIndex);
    }
  }

  return (
    <>
      <Form {...form}>
        <form className="space-y-3">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
            modifiers={[restrictToVerticalAxis]}
          >
            <SortableContext
              items={fields}
              strategy={verticalListSortingStrategy}
            >
              {fields.map((field, index) => (
                <ProjectItem
                  id={field.id}
                  key={field.id}
                  index={index}
                  form={form}
                  remove={remove}
                />
              ))}
            </SortableContext>
          </DndContext>
          <div className="flex justify-center">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                append({
                  title: "",
                  url: "",
                  startDate: "",
                  endDate: "",
                  description: "<ul><li></li></ul>",
                })
              }
            >
              <Plus className="size-4" />
              Add project
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
}

interface ProjectItemProps {
  id: string;
  form: UseFormReturn<ProjectValues>;
  index: number;
  remove: (index: number) => void;
}

function ProjectItem({ id, form, index, remove }: ProjectItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <div
      className={cn(
        "space-y-3 rounded-md border bg-background p-3",
        isDragging && "relative z-50 cursor-grab shadow-xl",
      )}
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
    >
      <div className="flex justify-between gap-2">
        <span className="text-sm font-semibold">Project {index + 1}</span>
        <GripHorizontal
          className="size-5 cursor-grab rounded-sm text-muted-foreground"
          aria-label={`Drag to reorder project ${index + 1}`}
          {...attributes}
          {...listeners}
        />
      </div>
      <FormField
        control={form.control}
        name={`projects.${index}.title`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Title</FormLabel>
            <FormControl>
              <Input {...field} placeholder="My Awesome Project" />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name={`projects.${index}.url`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>URL</FormLabel>
            <FormControl>
              <Input {...field} placeholder="https://github.com/..." />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <div className="grid grid-cols-2 gap-3">
        <FormField
          control={form.control}
          name={`projects.${index}.startDate`}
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
          name={`projects.${index}.endDate`}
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
        name={`projects.${index}.description`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl>
              <RichTextEditor value={field.value} onChange={field.onChange} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <Button
        variant="outline"
        size="sm"
        type="button"
        className="text-destructive hover:text-destructive"
        onClick={() => remove(index)}
      >
        <Trash2 className="size-4" />
        Remove
      </Button>
    </div>
  );
}

export default function ProjectsForm() {
  const { stepper, updateSection } = useEditorContext();
  if (stepper.current?.id !== "projects") return null;
  const projectsStep = stepper.steps.find((step) => step.id === "projects");
  if (!projectsStep) return null;
  return (
    <ProjectsFormFields
      data={projectsStep.data ?? { projects: [] }}
      onChange={updateSection}
    />
  );
}
