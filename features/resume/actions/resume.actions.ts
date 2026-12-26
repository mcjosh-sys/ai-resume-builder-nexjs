"use server";
import { prisma } from "@/lib/db";
import { AppError, UpgradeRequiredError } from "@/lib/errors";
import { BorderStyle, Prisma } from "@/lib/generated/prisma";
import {
  FREE_BORDER_STYLE,
  FREE_COLOR,
  FREE_TEMPLATES,
} from "@/lib/plans";
import {
  checkResumeLimit,
  getUserPlan,
} from "@/lib/subscription";
import { isHexColor } from "@/lib/validation";
import { getUserId } from "@/server/action";
import { deletePhoto, uploadPhoto } from "@/server/images";
import { analyzeResume } from "@/features/ats/engine/analyze";
import { parseResumeToTemplateResume } from "@/features/editor/helpers/resume-helpers";

export type RawResume = {
  id?: string;
  photo?: File | null;
  photoUrl?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  jobDescription?: string | null;
  atsScore?: number | null;
  colorHex?: string;
  borderStyle?: BorderStyle;
  template?: string;
  title?: string | null;
  summary?: string | null;
  jobTitle?: string[];
  city?: string | null;
  country?: string | null;
  phone?: string | null;
  email?: string | null;
  workExperiences?: Prisma.WorkExperienceCreateManyResumeInput[];
  educations?: Prisma.EducationCreateManyResumeInput[];
  otherFields?: Prisma.OtherFieldCreateManyResumeInput[];
  sections?: Prisma.SectionCreateManyResumeInput[];
  links?: Prisma.LinkCreateManyResumeInput[];
  skills?: Prisma.SkillCreateManyResumeInput[];
  projects?: Prisma.ProjectCreateManyResumeInput[];
  certifications?: Prisma.CertificationCreateManyResumeInput[];
  awards?: Prisma.AwardCreateManyResumeInput[];
  languages?: Prisma.LanguageCreateManyResumeInput[];
  updatedAt?: Date;
  createdAt?: Date;
};

/** A resume the user owns. Deleted resumes count as not found. */
export async function getResume(id: string) {
  const userId = await getUserId();

  const resume = await prisma.resume.findUnique({
    where: { id, userId, isDeleted: false },
    include: {
      workExperiences: true,
      educations: true,
      otherFields: {
        orderBy: { order: "asc" },
      },
      sections: {
        orderBy: { order: "asc" },
      },
      links: true,
      skills: true,
      projects: {
        orderBy: { order: "asc" },
      },
      certifications: {
        orderBy: { order: "asc" },
      },
      awards: {
        orderBy: { order: "asc" },
      },
      languages: {
        orderBy: { order: "asc" },
      },
    },
  });
  return resume;
}

/**
 * The ATS readiness score saved with the resume, computed from the same data
 * the templates render. The editor shows the same number live.
 */
function scoreResume(data: Partial<RawResume>): number {
  try {
    return analyzeResume(parseResumeToTemplateResume(data as RawResume), {
      templateId: data.template,
      jobDescription: data.jobDescription,
    }).score;
  } catch (error) {
    console.error("[ats] Could not score resume", error);
    return 0;
  }
}

/**
 * The resume columns a client may set. Everything else (owner, photo URL,
 * score, deletion flag, timestamps) is decided here on the server.
 */
const CLIENT_FIELDS = [
  "title",
  "firstName",
  "lastName",
  "jobTitle",
  "summary",
  "city",
  "country",
  "phone",
  "email",
  "jobDescription",
  "template",
  "colorHex",
  "borderStyle",
] as const satisfies readonly (keyof RawResume)[];

type ClientFields = Pick<RawResume, (typeof CLIENT_FIELDS)[number]>;

function pickClientFields(data: RawResume): ClientFields {
  const picked: ClientFields = {};
  for (const key of CLIENT_FIELDS) {
    if (data[key] !== undefined) (picked as Record<string, unknown>)[key] = data[key];
  }
  return picked;
}

/** Stores a new resume. Only saveResume calls this, after its checks. */
async function insertResume(
  userId: string,
  data: RawResume,
  photoUrl: string | null | undefined,
) {
  const {
    workExperiences,
    educations,
    otherFields,
    links,
    skills,
    sections,
    projects,
    certifications,
    awards,
    languages,
  } = data;

  return await prisma.resume.create({
    data: {
      ...pickClientFields(data),
      photoUrl,
      atsScore: scoreResume({ ...data, photoUrl }),
      userId,
      workExperiences: {
        create: workExperiences,
      },
      educations: {
        create: educations,
      },
      otherFields: {
        create: otherFields,
      },
      links: {
        create: links?.filter((link) => link.name && link.url) as any,
      },
      sections: {
        create: sections ?? [],
      },
      skills: {
        create: skills ?? [],
      },
      projects: {
        create: projects ?? [],
      },
      certifications: {
        create: certifications ?? [],
      },
      awards: {
        create: awards ?? [],
      },
      languages: {
        create: languages ?? [],
      },
    },
  });
}

/**
 * Overwrites a resume the user owns. Only saveResume calls this, after its
 * checks. `photoUrl` undefined leaves the stored photo as it is. Fails if the
 * resume was deleted meanwhile, so a late save can't attach a photo to it.
 */
async function overwriteResume(
  userId: string,
  id: string,
  data: RawResume,
  photoUrl: string | null | undefined,
  currentPhotoUrl: string | null | undefined,
) {
  const {
    workExperiences,
    educations,
    otherFields,
    links,
    skills,
    sections,
    projects,
    certifications,
    awards,
    languages,
  } = data;

  return await prisma.resume.update({
    where: { id, userId, isDeleted: false },
    data: {
      ...pickClientFields(data),
      photoUrl,
      atsScore: scoreResume({
        ...data,
        photoUrl: photoUrl === undefined ? currentPhotoUrl : photoUrl,
      }),
      links: {
        deleteMany: {},
        create: links?.filter((link) => link.name && link.url) as any,
      },
      workExperiences: {
        deleteMany: {},
        create: workExperiences,
      },
      educations: {
        deleteMany: {},
        create: educations,
      },
      otherFields: {
        deleteMany: {},
        create: otherFields,
      },
      sections: {
        deleteMany: {},
        create: sections ?? [],
      },
      skills: {
        deleteMany: {},
        create: skills ?? [],
      },
      projects: {
        deleteMany: {},
        create: projects ?? [],
      },
      certifications: {
        deleteMany: {},
        create: certifications ?? [],
      },
      awards: {
        deleteMany: {},
        create: awards ?? [],
      },
      languages: {
        deleteMany: {},
        create: languages ?? [],
      },
    },
  });
}

/**
 * Deletes a photo no resume shows any more. A duplicate shares its source's
 * photo, so the file stays while any resume that isn't deleted points at it.
 */
async function releasePhoto(url: string | null | undefined) {
  if (!url) return;
  const stillUsed = await prisma.resume.count({ where: { photoUrl: url, isDeleted: false } });
  if (stillUsed > 0) return;
  try {
    await deletePhoto(url);
  } catch (error) {
    // The resume change is already saved; a leftover file is not worth failing over.
    console.error("[resume] Could not delete a photo", error);
  }
}

/** A plan limit stops the action; the message is safe to show the user. */
export type ResumeCreationResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

async function resumeLimitError(userId: string): Promise<string | null> {
  try {
    await checkResumeLimit(userId);
    return null;
  } catch (error) {
    if (error instanceof UpgradeRequiredError) return error.message;
    throw error;
  }
}

/** Starts a blank resume from the dashboard. */
export async function createResume(input: {
  title: string;
  description?: string;
}): Promise<ResumeCreationResult> {
  const userId = await getUserId();

  const title = typeof input?.title === "string" ? input.title.trim().slice(0, 120) : "";
  if (!title) throw new AppError("A title is required", { status: 400 });
  const description =
    typeof input?.description === "string"
      ? input.description.trim().slice(0, 500) || undefined
      : undefined;

  const limitError = await resumeLimitError(userId);
  if (limitError) return { ok: false, error: limitError };

  const resume = await prisma.resume.create({
    data: { userId, title, description, atsScore: scoreResume({ title }) },
    select: { id: true },
  });
  return { ok: true, id: resume.id };
}

export async function getUserResumes(limit?: number) {
  const userId = await getUserId();
  return prisma.resume.findMany({
    where: { userId, isDeleted: false },
    orderBy: { updatedAt: "desc" },
    ...(limit ? { take: limit } : {}),
    select: {
      id: true,
      title: true,
      description: true,
      template: true,
      photoUrl: true,
      firstName: true,
      lastName: true,
      updatedAt: true,
      createdAt: true,
      atsScore: true,
    },
  });
}

/** Removes a resume from the user's list, along with its photo. */
export async function deleteResume(id: string) {
  const userId = await getUserId();
  const deleted = await prisma.resume.update({
    where: { id, userId },
    data: { isDeleted: true },
  });
  // Saves stop once a resume is deleted, so this is its last photo.
  if (deleted.photoUrl) {
    await prisma.resume.update({ where: { id, userId }, data: { photoUrl: null } });
    await releasePhoto(deleted.photoUrl);
  }
  return { ...deleted, photoUrl: null };
}

export async function cloneResume(id: string): Promise<ResumeCreationResult> {
  const userId = await getUserId();

  const source = await prisma.resume.findUnique({
    where: { id, userId, isDeleted: false },
    include: {
      workExperiences: true,
      educations: true,
      otherFields: { orderBy: { order: "asc" } },
      sections: { orderBy: { order: "asc" } },
      links: true,
      skills: true,
      projects: { orderBy: { order: "asc" } },
      certifications: { orderBy: { order: "asc" } },
      awards: true,
      languages: { orderBy: { order: "asc" } },
    },
  });

  if (!source) throw new AppError("Resume not found", { status: 404 });

  const limitError = await resumeLimitError(userId);
  if (limitError) return { ok: false, error: limitError };

  const strip = <T extends { id: string; resumeId: string }>(
    items: T[],
  ): Omit<T, "id" | "resumeId">[] =>
    items.map(({ id: _id, resumeId: _rid, ...rest }) => rest as Omit<T, "id" | "resumeId">);

  const clone = await prisma.resume.create({
    select: { id: true },
    data: {
      userId,
      title: `Copy of ${source.title ?? "Untitled Resume"}`,
      description: source.description,
      template: source.template,
      colorHex: source.colorHex,
      borderStyle: source.borderStyle,
      atsScore: source.atsScore,
      photoUrl: source.photoUrl,
      firstName: source.firstName,
      lastName: source.lastName,
      jobTitle: source.jobTitle,
      summary: source.summary,
      city: source.city,
      country: source.country,
      phone: source.phone,
      email: source.email,
      jobDescription: source.jobDescription,
      workExperiences: { create: strip(source.workExperiences) },
      educations: { create: strip(source.educations) },
      otherFields: { create: strip(source.otherFields) },
      sections: { create: strip(source.sections) },
      links: { create: strip(source.links) },
      skills: { create: strip(source.skills) },
      projects: { create: strip(source.projects) },
      certifications: { create: strip(source.certifications) },
      awards: { create: strip(source.awards) },
      languages: { create: strip(source.languages) },
    },
  });
  return { ok: true, id: clone.id };
}

export async function renameResume(id: string, title: string) {
  const userId = await getUserId();
  // Same rules as createResume.
  const cleanTitle = typeof title === "string" ? title.trim().slice(0, 120) : "";
  if (!cleanTitle) throw new AppError("A title is required", { status: 400 });
  return prisma.resume.update({
    where: { id, userId },
    data: { title: cleanTitle },
  });
}

export async function saveResume(data: RawResume) {
  const { id, photo: sentPhoto, ...rest } = data;
  let photo = sentPhoto;
  const userId = await getUserId();
  if (!userId) throw new AppError("Unauthorized", { status: 401 });

  const existing = id ? await getResume(id) : null;

  if (id && !existing) {
    throw new AppError("Resume not found", { status: 404 });
  }

  // ── Plan gates (creation only) ──────────────────────────────────────────────
  if (!id) {
    await checkResumeLimit(userId);
  }

  // ── Cosmetic gates (creation + updates) ─────────────────────────────────────
  const plan = await getUserPlan(userId);
  if (plan === "FREE") {
    // Block Pro-only templates
    if (
      rest.template &&
      !FREE_TEMPLATES.includes(rest.template as (typeof FREE_TEMPLATES)[number])
    ) {
      throw new UpgradeRequiredError(
        `The "${rest.template}" template requires a Pro plan.`,
        { feature: "templates", requiredPlan: "PRO" },
      );
    }
    // Lock colour to default
    if (rest.colorHex && rest.colorHex !== FREE_COLOR) {
      rest.colorHex = FREE_COLOR;
    }
    // Lock border style to Squircle
    if (rest.borderStyle && rest.borderStyle !== FREE_BORDER_STYLE) {
      rest.borderStyle = BorderStyle[FREE_BORDER_STYLE as keyof typeof BorderStyle];
    }
    // No free template shows a photo, so don't upload one (removing is fine)
    if (photo instanceof File) {
      photo = undefined;
    }
  }

  // The colour is written into a <style> tag when the resume renders.
  if (rest.colorHex && rest.colorHex !== FREE_COLOR && !isHexColor(rest.colorHex)) {
    rest.colorHex = FREE_COLOR;
  }

  // ── Photo handling ──────────────────────────────────────────────────────────
  // The photo URL is only ever set here, from an upload. A URL sent by the
  // client is ignored: it could point at someone else's file, which would then
  // be deleted when this resume's photo is replaced.
  let photoUrl: string | null | undefined; // undefined: leave it as it is
  if (photo instanceof File) {
    photoUrl = await uploadPhoto(photo);
  } else if (photo === null) {
    photoUrl = null;
  }

  let saved;
  try {
    saved = id
      ? await overwriteResume(userId, id, rest, photoUrl, existing?.photoUrl)
      : await insertResume(userId, rest, photoUrl ?? null);
  } catch (error) {
    // Nothing points at the new upload (the resume may have been deleted
    // meanwhile), so don't leave the file behind.
    await releasePhoto(photoUrl);
    throw error;
  }

  // Delete the old photo only once the resume no longer points at it.
  if (photoUrl !== undefined && existing?.photoUrl && existing.photoUrl !== photoUrl) {
    await releasePhoto(existing.photoUrl);
  }

  return saved;
}
