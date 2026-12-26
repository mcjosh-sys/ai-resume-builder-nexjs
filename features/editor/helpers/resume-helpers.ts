import {
  editorStateToHtml,
  isSerializedRichText,
} from "@/components/editor/utils/rich-text-conversions";
import { AIResume } from "@/features/ai/prompts";
import type { RawResume } from "@/features/resume/actions/resume.actions";
import { $Enums, Prisma } from "@/lib/generated/prisma";
import { parseDateInput } from "@/lib/utils";
import { WithoutResume } from "@/types";
import { cloneDeep } from "lodash";
import { TemplateResume } from "../components/resume-template-renderer";
import { getIconById } from "../resource/icons";
import { DEFAULT_STEPS } from "../resource/steps";
import { EditorResume, Step } from "../types/editor-resume.type";

const SectionTypeMap: Record<string, $Enums.SectionType> = {
  education: "EDUCATION",
  experience: "WORK_EXPERIENCE",
  skills: "SKILLS",
  languages: "LANGUAGE",
  header: "HEADER",
  projects: "PROJECT",
  certifications: "CERTIFICATION",
  awards: "AWARD",
  summary: "SUMMARY",
};

export function parseResume(resume: RawResume): EditorResume {
  const steps = new Map<string, Step>();
  const addedStepIds = new Set<string>();
  // Work on copies. DEFAULT_STEPS is shared module state: writing into it carried
  // one resume's sections into the next resume parsed in the same process (the
  // next PDF rendered on the server, or the next resume opened in the browser).
  const defaults: Step[] = DEFAULT_STEPS.map((step) => ({ ...step }));

  // --- Summary (always first)
  const headerStep = defaults.find((s) => s.id === "header")!;
  const summaryStep = defaults.find((s) => s.id === "summary")!;
  summaryStep.data = {
    summary: resume?.summary ?? "",
  };
  headerStep.data = {
    jobTitle: resume?.jobTitle ?? [],
    firstName: resume?.firstName ?? "",
    lastName: resume?.lastName ?? "",
    city: resume?.city ?? "",
    country: resume?.country ?? "",
    photoUrl: resume?.photoUrl ?? "",
    phone: resume?.phone ?? "",
    email: resume?.email ?? "",
    links: (resume?.links as any) ?? [],
  };

  steps.set(headerStep.id, headerStep);
  addedStepIds.add(headerStep.id);

  steps.set(summaryStep.id, summaryStep);
  addedStepIds.add(summaryStep.id);

  const sortedSections = [...(resume?.sections ?? [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0),
  );

  for (const section of sortedSections) {
    let step: Step | null = null;

    switch (section.sectionType) {
      case "EDUCATION":
        step = defaults.find((s) => s.id === "education")!;
        step.data = {
          educations: (resume?.educations ?? []).map((edu) => ({
            ...edu,
            startDate: parseDateInput(edu.startDate),
            endDate: parseDateInput(edu.endDate),
          })),
        };
        break;

      case "WORK_EXPERIENCE":
        step = defaults.find((s) => s.id === "experience")!;
        step.data = {
          workExperiences: (resume?.workExperiences ?? []).map((exp) => ({
            ...exp,
            startDate: parseDateInput(exp.startDate),
            endDate: parseDateInput(exp.endDate),
          })),
        };
        break;

      case "SKILLS":
        step = defaults.find((s) => s.id === "skills")!;
        step.data = { skills: (resume?.skills as any) ?? [] };
        break;

      case "PROJECT":
        step = defaults.find((s) => s.id === "projects")!;
        step.data = {
          projects: (resume?.projects ?? []).map((p) => ({
            ...p,
            startDate: parseDateInput(p.startDate),
            endDate: parseDateInput(p.endDate),
          })),
        };
        break;

      case "CERTIFICATION":
        step = defaults.find((s) => s.id === "certifications")!;
        step.data = {
          certifications: (resume?.certifications ?? []).map((c) => ({
            ...c,
            issueDate: parseDateInput(c.issueDate),
            expiryDate: parseDateInput(c.expiryDate),
          })),
        };
        break;

      case "AWARD":
        step = defaults.find((s) => s.id === "awards")!;
        step.data = {
          awards: (resume?.awards ?? []).map((a) => ({
            ...a,
            date: parseDateInput(a.date),
          })),
        };
        break;

      case "LANGUAGE":
        step = defaults.find((s) => s.id === "languages")!;
        step.data = { languages: (resume?.languages as any) ?? [] };
        break;

      case "OTHER_FIELD":
        if (!section.otherFieldId) break;

        const otherStepId = `other-field-${section.otherFieldId}` as const;
        const data =
          resume?.otherFields?.find(
            (f) => (f as { id?: string }).id === section.otherFieldId,
          ) ?? {};
        step = {
          id: otherStepId,
          title: section.title ?? "",
          icon: getIconById(section.icon),
          sidebarDesc: section.sidebarDescription ?? "custom field",
          desc: section.description ?? "custom field",
          enabled: section.enabled ?? true,
          data: {
            ...data,
            startDate: parseDateInput(data.startDate),
            endDate: parseDateInput(data.endDate),
          },
        };
        break;
    }
    if (step) {
      if (!isOtherFieldStep(step)) {
        step.enabled = !!section.enabled;
        section.title && (step.title = section.title);
        section.sidebarDescription &&
          (step.sidebarDesc = section.sidebarDescription);
        section.description && (step.desc = section.description);
        section.icon && (step.icon = getIconById(section.icon));
      }
      steps.set(step.id, step);
      addedStepIds.add(step.id);
    }
  }

  for (const step of defaults) {
    if (!addedStepIds.has(step.id)) {
      steps.set(step.id, step);
    }
  }

  return {
    id: resume.id,
    steps: Array.from(steps.values()),
    metadata: {
      template: resume.template ?? "aurora",
      colorHex: resume.colorHex ?? "default",
      jobDescription: resume.jobDescription ?? "",
      atsScore: resume.atsScore ?? null,
      title: resume.title ?? "",
    },
  };
}

export function compileResume(editorResume: EditorResume) {
  const steps = editorResume.steps;
  const sectionData: WithoutResume<Prisma.SectionCreateManyInput>[] = [];
  const otherFields: WithoutResume<Prisma.OtherFieldCreateInput>[] = [];
  const resumeData: Partial<RawResume> = {};

  let order = 0;
  for (const step of steps) {
    const isOtherField = step.id.startsWith("other-field-");
    const otherFieldId = isOtherField
      ? step.id.replace("other-field-", "")
      : null;

    sectionData.push({
      sectionType: isOtherField ? "OTHER_FIELD" : SectionTypeMap[step.id],
      otherFieldId: isOtherField ? otherFieldId : undefined,
      title: step.title,
      description: step.desc,
      sidebarDescription: step.sidebarDesc,
      icon: step.icon?.id,
      enabled: step.enabled,
      order: order++,
    });
    switch (step.id) {
      case "header":
        resumeData.jobTitle = step.data?.jobTitle;
        resumeData.firstName = step.data?.firstName;
        resumeData.lastName = step.data?.lastName;
        resumeData.city = step.data?.city;
        resumeData.country = step.data?.country;
        resumeData.phone = step.data?.phone;
        resumeData.email = step.data?.email;
        resumeData.links = step.data?.links ?? [];
        resumeData.photo = step.data?.photo;
        break;
      case "summary":
        resumeData.summary = step.data?.summary;
        break;
      case "education":
        resumeData.educations = step.data?.educations.map(
          ({ resumeId, id, ...education }: any) => ({
            ...education,
            startDate: education.startDate
              ? new Date(education.startDate)
              : undefined,
            endDate: education.endDate
              ? new Date(education.endDate)
              : undefined,
          }),
        );
        break;
      case "experience":
        resumeData.workExperiences = step.data?.workExperiences.map(
          ({ resumeId, id, ...experience }: any) => ({
            ...experience,
            startDate: experience.startDate
              ? new Date(experience.startDate)
              : undefined,
            endDate: experience.endDate
              ? new Date(experience.endDate)
              : undefined,
          }),
        );
        break;
      case "skills":
        resumeData.skills = step.data?.skills.map(
          ({ resumeId, id, ...skill }: any) => ({
            ...skill,
          }),
        );
        break;
      case "languages":
        resumeData.languages = step.data?.languages.map(
          ({ resumeId, id, ...language }: any) => ({
            ...language,
          }),
        );
        break;
      case "projects":
        resumeData.projects = step.data?.projects.map(
          ({ resumeId, id, ...project }: any) => ({
            ...project,
            startDate: project.startDate
              ? new Date(project.startDate)
              : undefined,
            endDate: project.endDate ? new Date(project.endDate) : undefined,
          }),
        );
        break;
      case "certifications":
        resumeData.certifications = step.data?.certifications.map(
          ({ resumeId, id, ...cert }: any) => ({
            ...cert,
            issueDate: cert.issueDate ? new Date(cert.issueDate) : undefined,
            expiryDate: cert.expiryDate ? new Date(cert.expiryDate) : undefined,
          }),
        );
        break;
      case "awards":
        resumeData.awards = step.data?.awards.map(
          ({ resumeId, id, ...award }: any) => ({
            ...award,
            date: award.date ? new Date(award.date) : undefined,
          }),
        );
        break;
      default:
        if (isOtherField) {
          const { resumeId, id, ...otherFieldData } = step.data as any;
          otherFields.push({
            ...otherFieldData,
            startDate: otherFieldData.startDate || undefined,
            endDate: otherFieldData.endDate || undefined,
            id: otherFieldId!,
          });
        }
        break;
    }
  }
  resumeData.id = editorResume.id;
  resumeData.sections = sectionData;
  resumeData.otherFields = otherFields;
  resumeData.template = editorResume.metadata.template;
  resumeData.colorHex = editorResume.metadata.colorHex;
  resumeData.jobDescription = editorResume.metadata.jobDescription;
  resumeData.atsScore = editorResume.metadata.atsScore;

  return resumeData;
}

function isOtherFieldStep(
  step: Step,
): step is Step & { id: `other-field-${string}` } {
  return step.id.startsWith("other-field-");
}

export function stepsToTemplateResume(steps: Step[]): TemplateResume {
  const enabledSteps = steps.filter((s) => s.enabled !== false);

  const sections: TemplateResume["sections"] = enabledSteps
    .filter((s) => s.id !== "header")
    .map((s) => ({ id: s.id, title: s.title }));

  const headerStep = steps.find((s) => s.id === "header");
  const summaryStep = steps.find((s) => s.id === "summary");
  const experienceStep = steps.find((s) => s.id === "experience");
  const educationStep = steps.find((s) => s.id === "education");
  const skillsStep = steps.find((s) => s.id === "skills");
  const languagesStep = steps.find((s) => s.id === "languages");
  const projectsStep = steps.find((s) => s.id === "projects");
  const certificationsStep = steps.find((s) => s.id === "certifications");
  const awardsStep = steps.find((s) => s.id === "awards");

  return {
    // header
    photoUrl: headerStep?.data?.photoUrl ?? "/images/template-avatar.svg",
    firstName: headerStep?.data?.firstName,
    lastName: headerStep?.data?.lastName,
    jobTitle: headerStep?.data?.jobTitle,
    email: headerStep?.data?.email,
    phone: headerStep?.data?.phone,
    city: headerStep?.data?.city,
    country: headerStep?.data?.country,
    links: (headerStep?.data?.links ?? []).map((l: any) => ({
      name: l.name ?? "",
      url: l.url ?? "",
    })),

    // summary
    summary: summaryStep?.data?.summary ?? headerStep?.data?.summary,

    // sections
    experience: (experienceStep?.data?.workExperiences ?? []).map((e: any) => ({
      position: e.position,
      company: e.company,
      city: e.city,
      country: e.country,
      startDate: e.startDate,
      endDate: e.endDate,
      isCurrent: e.isCurrent,
      description: e.description,
    })),

    education: (educationStep?.data?.educations ?? []).map((e: any) => ({
      degree: e.degree,
      school: e.school,
      city: e.city,
      country: e.country,
      startDate: e.startDate,
      endDate: e.endDate,
      isCurrent: e.isCurrent,
      description: e.description,
    })),

    skills: (skillsStep?.data?.skills ?? []).map((s: any) => ({
      name: s.name,
      level: s.level,
      category: s.category,
    })),

    languages: (languagesStep?.data?.languages ?? []).map((l: any) => ({
      name: l.name,
      level: l.level,
    })),

    projects: (projectsStep?.data?.projects ?? []).map((p: any) => ({
      title: p.title,
      description: p.description,
      url: p.url,
      startDate: p.startDate,
      endDate: p.endDate,
    })),

    certifications: (certificationsStep?.data?.certifications ?? []).map(
      (c: any) => ({
        name: c.name,
        issuer: c.issuer,
        issueDate: c.issueDate,
        expiryDate: c.expiryDate,
        credentialUrl: c.credentialUrl,
      }),
    ),

    awards: (awardsStep?.data?.awards ?? []).map((a: any) => ({
      title: a.title,
      issuer: a.issuer,
      date: a.date,
      description: a.description,
    })),

    otherFields: steps
      .filter((s) => s.id.startsWith("other-field-"))
      .map((s) => {
        const d = s.data as any;
        return {
          id: s.id.replace("other-field-", ""),
          title: d?.title,
          subtitle: d?.subtitle,
          description: d?.description,
          startDate: d?.startDate,
          endDate: d?.endDate,
        };
      }),

    sections,
  };
}

export function parseResumeToTemplateResume(resume: RawResume): TemplateResume {
  const steps = parseResume(resume);
  return stepsToTemplateResume(steps.steps);
}

export function stepsToAIResume(steps: Step[]): AIResume {
  const formatItemDescription = (item: any) => {
    if (item && typeof item === "object") {
      // Convert any rich-text string fields on the object
      Object.keys(item).forEach((key) => {
        if (isSerializedRichText(item[key])) {
          item[key] = editorStateToHtml(item[key]);
        }
      });
    } else if (isSerializedRichText(item)) {
      return editorStateToHtml(item);
    }
    return item;
  };

  const RICH_TEXT_STEP_IDS = [
    "summary",
    "experience",
    "education",
    "projects",
    "certifications",
    "awards",
  ];

  return steps.map((step) => {
    const content = cloneDeep(step.data);
    if (
      content &&
      (RICH_TEXT_STEP_IDS.includes(step.id) ||
        step.id.startsWith("other-field-"))
    ) {
      Object.entries(content).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          (content as any)[key] = value.map(formatItemDescription);
        } else if (isSerializedRichText(value)) {
          (content as any)[key] = editorStateToHtml(value as string);
        }
      });
    }
    return {
      id: step.id,
      heading: step.title,
      content,
    };
  });
}
