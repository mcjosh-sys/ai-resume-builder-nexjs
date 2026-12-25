import type { TemplateResume } from "@/features/editor/components/templates/shared";
import { RESUME_TEMPLATES } from "@/features/editor/resource/templates";
import { ACTION_VERBS, CLICHES, FIRST_PERSON, WEAK_OPENERS } from "../resource/vocabulary";
import {
  parseJobDescription,
  resumeHasKeyword,
  type JobKeywordKind,
} from "./job-description";
import {
  buildStemIndex,
  hasPhrase,
  normalizeText,
  plainText,
  richTextBlocks,
  sentences,
  stem,
  stems,
  wordCount,
} from "./text";

export type AtsStatus = "pass" | "warn" | "fail" | "info";
export type AtsCategoryId = "contact" | "structure" | "experience" | "writing" | "match";
export type AtsStepId = "header" | "summary" | "experience" | "education" | "skills";

export type AtsCheck = {
  id: string;
  category: AtsCategoryId;
  status: AtsStatus;
  title: string;
  detail: string;
  points: number;
  maxPoints: number;
  /** The editor step where this gets fixed. */
  stepId?: AtsStepId;
};

export type AtsKeywordResult = {
  term: string;
  kind: JobKeywordKind;
  importance: "core" | "bonus";
  matched: boolean;
};

export type AtsCategory = { id: AtsCategoryId; label: string; points: number; maxPoints: number };

export type AtsReport = {
  /** 0 to 100. */
  score: number;
  categories: AtsCategory[];
  checks: AtsCheck[];
  /** Present when a job description was given. */
  job: {
    title: string | null;
    keywords: AtsKeywordResult[];
    /** Weighted share of the posting's terms found in the resume, 0 to 1. */
    coverage: number;
  } | null;
};

export type AtsOptions = {
  jobDescription?: string | null;
  templateId?: string | null;
  /** Reference time for date checks; defaults to now. */
  now?: Date;
};

const CATEGORY_LABELS: Record<AtsCategoryId, string> = {
  contact: "Contact details",
  structure: "Sections and layout",
  experience: "Experience",
  writing: "Writing",
  match: "Job match",
};

const PLACEHOLDER_PHOTO = "/images/template-avatar.svg";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const URL_LIKE = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/i;
const METRIC_WORDS =
  /\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|hundred|hundreds|thousand|thousands|million|millions|billion|dozens?|twice|doubled|tripled|halved)\b/i;

const ACTION_STEMS = new Set(ACTION_VERBS.map((v) => stem(normalizeText(v))));
// Hyphen and space are interchangeable, so "results driven" and "results-driven" are one phrase.
const CLICHE_PATTERNS = CLICHES.filter(
  (c, i) => CLICHES.findIndex((other) => other.replace(/-/g, " ") === c.replace(/-/g, " ")) === i,
).map((c) => ({
  text: c,
  re: new RegExp(`(?<![a-z])${c.replace(/[-\s]/g, "[-\\s]")}(?![a-z])`, "i"),
}));
const FIRST_PERSON_SET = new Set(FIRST_PERSON);

const round1 = (n: number) => Math.round(n * 10) / 10;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const quote = (text: string, max = 48) => `“${text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text}”`;
const listOf = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

function toDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function hasMetric(line: string): boolean {
  const withoutYears = line.replace(/\b(19|20)\d{2}\b/g, "");
  return /\d/.test(withoutYears) || /[%$£€₦¥]/.test(line) || METRIC_WORDS.test(line);
}

function normalizedWords(line: string): string[] {
  return normalizeText(line).split(" ").filter(Boolean);
}

function startsWithAction(line: string): boolean {
  const words = normalizedWords(line);
  if (words.length === 0) return false;
  // Allow one adverb first: "Successfully launched…".
  const first = words[0].endsWith("ly") && words.length > 1 ? words[1] : words[0];
  return ACTION_STEMS.has(stem(first));
}

function weakOpener(line: string): string | null {
  const text = normalizeText(line);
  return WEAK_OPENERS.find((w) => text === w || text.startsWith(`${w} `)) ?? null;
}

type Role = {
  label: string;
  lines: string[];
  bulletCount: number;
  hasDescription: boolean;
  start?: Date;
  end?: Date;
  current: boolean;
  missing: string[];
};

/**
 * Scores a resume the way applicant tracking systems read it: contact details
 * they extract, sections and layout they parse, experience entries they
 * structure, writing quality, and (with a job description) keyword and title
 * match. Rule-based and deterministic, so it runs live and on the server.
 */
export function analyzeResume(resume: TemplateResume, options: AtsOptions = {}): AtsReport {
  const now = options.now ?? new Date();
  const checks: AtsCheck[] = [];
  const add = (check: AtsCheck) =>
    checks.push({ ...check, points: round1(Math.max(0, Math.min(check.points, check.maxPoints))) });

  const enabled = new Set(resume.sections.map((s) => s.id));
  const experience = enabled.has("experience") ? resume.experience : [];
  const education = enabled.has("education") ? resume.education : [];
  const skills = enabled.has("skills") ? resume.skills.filter((s) => s.name?.trim()) : [];
  const summary = enabled.has("summary") ? plainText(resume.summary) : "";
  const titles = (resume.jobTitle ?? []).map((t) => t.trim()).filter(Boolean);

  // ---------- Contact details ----------
  const first = resume.firstName?.trim();
  const last = resume.lastName?.trim();
  add(
    first && last
      ? { id: "name", category: "contact", status: "pass", title: "Full name", detail: "Your name sits at the top, where an ATS looks for it.", points: 4, maxPoints: 4, stepId: "header" }
      : first || last
        ? { id: "name", category: "contact", status: "warn", title: "Full name", detail: "Add both your first and last name. ATS file applications under the full name they read at the top.", points: 2, maxPoints: 4, stepId: "header" }
        : { id: "name", category: "contact", status: "fail", title: "Full name", detail: "Add your first and last name. ATS file applications under the name they read at the top.", points: 0, maxPoints: 4, stepId: "header" },
  );

  const email = resume.email?.trim();
  add(
    !email
      ? { id: "email", category: "contact", status: "fail", title: "Email address", detail: "Add an email address. Recruiters reply by email, and many ATS won't accept an application without one.", points: 0, maxPoints: 5, stepId: "header" }
      : EMAIL.test(email)
        ? { id: "email", category: "contact", status: "pass", title: "Email address", detail: `${email} is in a format an ATS can read.`, points: 5, maxPoints: 5, stepId: "header" }
        : { id: "email", category: "contact", status: "warn", title: "Email address", detail: `${quote(email)} doesn't look like a complete email address. Check for a missing @ or domain.`, points: 2, maxPoints: 5, stepId: "header" },
  );

  const phoneDigits = (resume.phone ?? "").replace(/\D/g, "").length;
  add(
    phoneDigits === 0
      ? { id: "phone", category: "contact", status: "warn", title: "Phone number", detail: "Add a phone number. Most application forms ask for one, and recruiters often call before they email.", points: 0, maxPoints: 4, stepId: "header" }
      : phoneDigits < 7
        ? { id: "phone", category: "contact", status: "warn", title: "Phone number", detail: "Your phone number looks incomplete. Include the country code if you apply abroad.", points: 2, maxPoints: 4, stepId: "header" }
        : { id: "phone", category: "contact", status: "pass", title: "Phone number", detail: "Your phone number is there for recruiters who call first.", points: 4, maxPoints: 4, stepId: "header" },
  );

  const hasLocation = Boolean(resume.city?.trim() || resume.country?.trim());
  add(
    hasLocation
      ? { id: "location", category: "contact", status: "pass", title: "Location", detail: "Recruiters can filter you by location.", points: 3, maxPoints: 3, stepId: "header" }
      : { id: "location", category: "contact", status: "warn", title: "Location", detail: "Add your city and country. Recruiters filter candidates by location, and an ATS can't guess it.", points: 0, maxPoints: 3, stepId: "header" },
  );

  add(
    titles.length > 0
      ? { id: "headline", category: "contact", status: "pass", title: "Job title", detail: `Your header names your role: ${titles.join(" · ")}.`, points: 4, maxPoints: 4, stepId: "header" }
      : { id: "headline", category: "contact", status: "warn", title: "Job title", detail: "Add a job title under your name. Recruiters search ATS databases by title first.", points: 0, maxPoints: 4, stepId: "header" },
  );

  const links = (resume.links ?? []).filter((l) => l.url?.trim());
  if (links.length > 0) {
    const broken = links.filter((l) => !URL_LIKE.test(l.url.trim()));
    add(
      broken.length === 0
        ? { id: "links", category: "contact", status: "pass", title: "Links", detail: `${plural(links.length, "link")}, all valid web addresses.`, points: 2, maxPoints: 2, stepId: "header" }
        : { id: "links", category: "contact", status: "warn", title: "Links", detail: `Fix ${listOf(broken.slice(0, 3).map((l) => quote(l.name || l.url, 30)))}: ${broken.length === 1 ? "it doesn't" : "they don't"} look like a web address.`, points: 2 * (1 - broken.length / links.length), maxPoints: 2, stepId: "header" },
    );
  }

  // ---------- Sections and layout ----------
  add(
    experience.length > 0
      ? { id: "experience-section", category: "structure", status: "pass", title: "Work experience", detail: `${plural(experience.length, "role")} listed.`, points: 6, maxPoints: 6, stepId: "experience" }
      : { id: "experience-section", category: "structure", status: "fail", title: "Work experience", detail: "Add your work history. ATS rank candidates on experience first; internships, freelance and volunteer roles all count.", points: 0, maxPoints: 6, stepId: "experience" },
  );

  add(
    education.length > 0
      ? { id: "education-section", category: "structure", status: "pass", title: "Education", detail: `${plural(education.length, "entry", "entries")} listed.`, points: 4, maxPoints: 4, stepId: "education" }
      : { id: "education-section", category: "structure", status: "warn", title: "Education", detail: "Add your education. Many ATS filters check for a degree or qualification even when the posting doesn't stress it.", points: 0, maxPoints: 4, stepId: "education" },
  );

  add(
    skills.length === 0
      ? { id: "skills-section", category: "structure", status: "fail", title: "Skills", detail: "Add a skills section with 6 to 15 specific skills: tools, methods, certifications. ATS keyword searches lean on it.", points: 0, maxPoints: 5, stepId: "skills" }
      : skills.length < 5
        ? { id: "skills-section", category: "structure", status: "warn", title: "Skills", detail: `Only ${plural(skills.length, "skill")} listed. Add more specific ones you have, such as tools, methods and certifications.`, points: 2, maxPoints: 5, stepId: "skills" }
        : skills.length > 30
          ? { id: "skills-section", category: "structure", status: "warn", title: "Skills", detail: `${skills.length} skills is a lot, and long lists read as keyword stuffing. Keep the 15 to 25 most relevant.`, points: 3, maxPoints: 5, stepId: "skills" }
          : { id: "skills-section", category: "structure", status: "pass", title: "Skills", detail: `${skills.length} skills listed.`, points: 5, maxPoints: 5, stepId: "skills" },
  );

  const summaryWords = wordCount(summary);
  add(
    summaryWords === 0
      ? { id: "summary", category: "structure", status: "warn", title: "Summary", detail: "Add a 2 to 4 sentence summary. It's the first text an ATS and a recruiter read, and a natural place for your title and core skills.", points: 0, maxPoints: 3, stepId: "summary" }
      : summaryWords < 15
        ? { id: "summary", category: "structure", status: "warn", title: "Summary", detail: `Your summary is ${plural(summaryWords, "word")}. Aim for 30 to 80 so it can name your role, strengths and focus.`, points: 1.5, maxPoints: 3, stepId: "summary" }
        : summaryWords > 120
          ? { id: "summary", category: "structure", status: "warn", title: "Summary", detail: `Your summary runs ${summaryWords} words. Cut it to 30 to 80 so the key points are read.`, points: 1.5, maxPoints: 3, stepId: "summary" }
          : { id: "summary", category: "structure", status: "pass", title: "Summary", detail: `${summaryWords} words, a readable length.`, points: 3, maxPoints: 3, stepId: "summary" },
  );

  const template = RESUME_TEMPLATES.find((t) => t.id === options.templateId);
  if (template) {
    add(
      "layout" in template && template.layout === "columns"
        ? { id: "layout", category: "structure", status: "warn", title: "Layout", detail: `${template.name} puts content in two columns. Current ATS usually read that fine, but some older ones read straight across both columns and jumble the lines. For company application portals, a single-column template such as Aurora or Slate is the safer choice.`, points: 2, maxPoints: 4 }
        : { id: "layout", category: "structure", status: "pass", title: "Layout", detail: `${template.name} is a single-column layout, so ATS read it in the order you wrote it.`, points: 4, maxPoints: 4 },
    );
  }

  add({ id: "pdf-text", category: "structure", status: "pass", title: "Readable PDF", detail: "Your PDF exports real, selectable text, not an image, so an ATS can extract every word.", points: 2, maxPoints: 2 });

  if (template && "supportsPhoto" in template && template.supportsPhoto && resume.photoUrl && resume.photoUrl !== PLACEHOLDER_PHOTO) {
    add({ id: "photo", category: "structure", status: "info", title: "Photo", detail: "Photos are standard in much of Europe, Africa and Asia. Leave it off for jobs in the US, UK, Canada and Australia, where many employers screen out photos to avoid bias.", points: 0, maxPoints: 0, stepId: "header" });
  }

  // ---------- Experience ----------
  const roles: Role[] = experience.map((item, i) => {
    const position = item.position?.trim();
    const company = item.company?.trim();
    const label = position && company ? `${position}, ${company}` : position || company || `Role ${i + 1}`;
    const blocks = richTextBlocks(item.description);
    const lines = blocks.bullets.length > 0 ? blocks.bullets : sentences(blocks.paragraphs);
    const missing: string[] = [];
    if (!position) missing.push("a job title");
    if (!company) missing.push("the company");
    if (!toDate(item.startDate)) missing.push("a start date");
    return {
      label,
      lines,
      bulletCount: blocks.bullets.length,
      hasDescription: blocks.bullets.length + blocks.paragraphs.length > 0,
      start: toDate(item.startDate),
      end: toDate(item.endDate),
      current: Boolean(item.isCurrent),
      missing,
    };
  });

  if (roles.length === 0) {
    add({ id: "experience-detail", category: "experience", status: "fail", title: "Role details", detail: "Once you add a role, this checks its dates, bullet points, numbers and verbs.", points: 0, maxPoints: 35, stepId: "experience" });
  } else {
    const incomplete = roles.filter((r) => r.missing.length > 0);
    add(
      incomplete.length === 0
        ? { id: "role-basics", category: "experience", status: "pass", title: "Title, company and start date", detail: "Every role has the three fields ATS use to build your work history.", points: 8, maxPoints: 8, stepId: "experience" }
        : { id: "role-basics", category: "experience", status: incomplete.length === roles.length ? "fail" : "warn", title: "Title, company and start date", detail: `ATS build your work history from these fields. ${incomplete.slice(0, 3).map((r) => `${r.label}: add ${listOf(r.missing)}.`).join(" ")}`, points: 8 * (1 - incomplete.length / roles.length), maxPoints: 8, stepId: "experience" },
    );

    const dateIssues: string[] = [];
    let badDates = 0;
    for (const role of roles) {
      const issues: string[] = [];
      if (!role.end && !role.current) issues.push("add an end date or mark it as current");
      if (role.start && role.end && role.end < role.start) issues.push("the end date is before the start date");
      if (role.start && role.start.getTime() > now.getTime() + 31 * 86400000) issues.push("the start date is in the future");
      if (issues.length > 0) {
        badDates++;
        dateIssues.push(`${role.label}: ${issues.join("; ")}.`);
      }
    }
    add(
      badDates === 0
        ? { id: "role-dates", category: "experience", status: "pass", title: "Dates", detail: "Every role has a clear end date or is marked current.", points: 5, maxPoints: 5, stepId: "experience" }
        : { id: "role-dates", category: "experience", status: "warn", title: "Dates", detail: `ATS calculate your years of experience from these. ${dateIssues.slice(0, 3).join(" ")}`, points: 5 * (1 - badDates / roles.length), maxPoints: 5, stepId: "experience" },
    );

    const dated = roles.filter((r) => r.start);
    const outOfOrder = dated.some((r, i) => i > 0 && (r.start as Date) > (dated[i - 1].start as Date) && !dated[i - 1].current);
    add(
      outOfOrder
        ? { id: "chronology", category: "experience", status: "warn", title: "Order", detail: "List roles newest first. ATS and recruiters read the top role as your current level.", points: 1, maxPoints: 3, stepId: "experience" }
        : { id: "chronology", category: "experience", status: "pass", title: "Order", detail: "Roles run newest first.", points: 3, maxPoints: 3, stepId: "experience" },
    );

    const bulletIssues: string[] = [];
    let bulletScore = 0;
    for (const role of roles) {
      if (!role.hasDescription) bulletIssues.push(`${role.label}: add 2 to 6 bullet points on what you did and achieved.`);
      else if (role.bulletCount === 0) {
        bulletIssues.push(`${role.label}: break the paragraph into bullet points.`);
        bulletScore += 0.4;
      } else if (role.bulletCount === 1) {
        bulletIssues.push(`${role.label}: add at least one more bullet.`);
        bulletScore += 0.6;
      } else if (role.bulletCount > 8) {
        bulletIssues.push(`${role.label}: ${role.bulletCount} bullets; keep the 6 strongest.`);
        bulletScore += 0.7;
      } else bulletScore += 1;
    }
    add(
      bulletIssues.length === 0
        ? { id: "bullets", category: "experience", status: "pass", title: "Bullet points", detail: "Each role has 2 to 8 bullets, which ATS split into clean lines.", points: 6, maxPoints: 6, stepId: "experience" }
        : { id: "bullets", category: "experience", status: bulletScore / roles.length < 0.5 ? "fail" : "warn", title: "Bullet points", detail: bulletIssues.slice(0, 3).join(" "), points: (6 * bulletScore) / roles.length, maxPoints: 6, stepId: "experience" },
    );

    const lines = roles.flatMap((r) => r.lines.map((line) => ({ line, role: r.label })));
    if (lines.length === 0) {
      add({ id: "bullet-quality", category: "experience", status: "fail", title: "Bullet quality", detail: "No bullet points to check yet. Describe what you did in each role, starting with a verb and ending with a result.", points: 0, maxPoints: 13, stepId: "experience" });
    } else {
      const withNumbers = lines.filter((l) => hasMetric(l.line)).length;
      const numberShare = withNumbers / lines.length;
      add(
        numberShare >= 0.4
          ? { id: "metrics", category: "experience", status: "pass", title: "Numbers and results", detail: `${withNumbers} of ${lines.length} bullets include a number, which makes results concrete.`, points: 6, maxPoints: 6, stepId: "experience" }
          : { id: "metrics", category: "experience", status: numberShare < 0.15 ? "fail" : "warn", title: "Numbers and results", detail: `${withNumbers} of ${lines.length} bullets include a number. Add figures where you have them: amounts, percentages, time saved, team size or volume. Aim for at least 4 in 10.`, points: 6 * Math.min(1, numberShare / 0.4), maxPoints: 6, stepId: "experience" },
      );

      const actionCount = lines.filter((l) => startsWithAction(l.line)).length;
      const actionShare = actionCount / lines.length;
      const weak = lines
        .map((l) => ({ ...l, opener: weakOpener(l.line) }))
        .filter((l): l is { line: string; role: string; opener: string } => l.opener !== null);
      const weakNote = weak.length > 0
        ? ` Rewrite openings like ${listOf(weak.slice(0, 2).map((w) => quote(`${w.opener[0].toUpperCase()}${w.opener.slice(1)}…`, 30)))} to start with what you did.`
        : "";
      add(
        actionShare >= 0.7 && weak.length === 0
          ? { id: "action-verbs", category: "experience", status: "pass", title: "Action verbs", detail: `${actionCount} of ${lines.length} bullets open with a strong verb.`, points: 4, maxPoints: 4, stepId: "experience" }
          : { id: "action-verbs", category: "experience", status: actionShare < 0.35 ? "fail" : "warn", title: "Action verbs", detail: `${actionCount} of ${lines.length} bullets open with a strong verb such as led, built, cut or launched.${weakNote}`, points: 4 * Math.min(1, actionShare / 0.7) - (weak.length > 0 ? 0.5 : 0), maxPoints: 4, stepId: "experience" },
      );

      const long = lines.filter((l) => wordCount(l.line) > 35);
      const short = lines.filter((l) => wordCount(l.line) < 6);
      const okShare = 1 - (long.length + short.length) / lines.length;
      const lengthNotes = [
        ...long.slice(0, 2).map((l) => `A bullet in ${l.role} runs ${wordCount(l.line)} words; split it.`),
        ...(short.length > 0 ? [`${plural(short.length, "bullet")} ${short.length === 1 ? "is" : "are"} under 6 words; say what changed as a result.`] : []),
      ];
      add(
        lengthNotes.length === 0
          ? { id: "bullet-length", category: "experience", status: "pass", title: "Bullet length", detail: "Bullets run 6 to 35 words: long enough to show a result, short enough to scan.", points: 3, maxPoints: 3, stepId: "experience" }
          : { id: "bullet-length", category: "experience", status: "warn", title: "Bullet length", detail: lengthNotes.join(" "), points: 3 * okShare, maxPoints: 3, stepId: "experience" },
      );
    }
  }

  // ---------- Writing ----------
  const allText = [
    first, last, ...titles, resume.city, resume.country, summary,
    ...experience.flatMap((e) => [e.position, e.company, plainText(e.description)]),
    ...education.flatMap((e) => [e.degree, e.school, plainText(e.description)]),
    ...skills.map((s) => s.name),
    ...(enabled.has("projects") ? resume.projects.flatMap((p) => [p.title, plainText(p.description)]) : []),
    ...(enabled.has("certifications") ? resume.certifications.flatMap((c) => [c.name, c.issuer]) : []),
    ...(enabled.has("awards") ? resume.awards.flatMap((a) => [a.title, a.issuer, plainText(a.description)]) : []),
    ...(enabled.has("languages") ? resume.languages.map((l) => l.name) : []),
    ...resume.otherFields
      .filter((o) => enabled.has(o.id))
      .flatMap((o) => [o.title, o.subtitle, plainText(o.description)]),
  ]
    .filter(Boolean)
    .join("\n");
  const totalWords = wordCount(allText);

  add(
    totalWords < 150
      ? { id: "length", category: "writing", status: "fail", title: "Length", detail: `${totalWords} words so far. That's too thin for an ATS to match much; most one-page resumes run 350 to 700 words.`, points: (6 * totalWords) / 300, maxPoints: 6 }
      : totalWords < 300
        ? { id: "length", category: "writing", status: "warn", title: "Length", detail: `${totalWords} words. Most one-page resumes run 350 to 700; add detail to your recent roles.`, points: 3 + (3 * (totalWords - 150)) / 150, maxPoints: 6 }
        : totalWords <= 1000
          ? { id: "length", category: "writing", status: "pass", title: "Length", detail: `${totalWords} words, a comfortable length.`, points: 6, maxPoints: 6 }
          : { id: "length", category: "writing", status: "warn", title: "Length", detail: `${totalWords} words, well over two pages. Trim older roles to their 2 or 3 strongest bullets.`, points: totalWords > 1400 ? 2 : 4, maxPoints: 6 },
  );

  const proseLines = [summary, ...roles.flatMap((r) => r.lines)];
  const proseText = proseLines.join("\n");
  // With almost no prose there is nothing to judge yet, so these checks wait.
  if (wordCount(proseText) >= 20) {
    const pronounCount = proseLines.reduce(
      (n, line) => n + normalizedWords(line).filter((w) => FIRST_PERSON_SET.has(w)).length,
      0,
    );
    add(
      pronounCount === 0
        ? { id: "pronouns", category: "writing", status: "pass", title: "No first person", detail: "No “I” or “my”, as resume convention expects.", points: 4, maxPoints: 4, stepId: "experience" }
        : { id: "pronouns", category: "writing", status: "warn", title: "No first person", detail: `“I” or “my” appears ${plural(pronounCount, "time")}. Resume lines drop the pronoun: “Led the audit”, not “I led the audit”.`, points: pronounCount <= 2 ? 2 : 0, maxPoints: 4, stepId: "experience" },
    );

    const cliches = CLICHE_PATTERNS.filter((c) => c.re.test(proseText)).map((c) => c.text);
    add(
      cliches.length === 0
        ? { id: "cliches", category: "writing", status: "pass", title: "Filler phrases", detail: "No stock phrases like “team player” or “results-driven”.", points: 4, maxPoints: 4, stepId: "summary" }
        : { id: "cliches", category: "writing", status: "warn", title: "Filler phrases", detail: `Cut ${listOf(cliches.slice(0, 4).map((c) => `“${c}”`))}. Show the quality with a result instead; filler tells an ATS and a recruiter nothing.`, points: cliches.length <= 2 ? 2 : 0, maxPoints: 4, stepId: "summary" },
    );
  }

  const allLines = roles.flatMap((r) => r.lines);
  if (allLines.length >= 6) {
    const counts = new Map<string, { word: string; n: number }>();
    for (const line of allLines) {
      const word = line.trim().split(/\s+/)[0]?.replace(/[^\p{L}-]/gu, "");
      if (!word || !startsWithAction(line)) continue;
      const key = stem(normalizeText(word));
      const entry = counts.get(key);
      if (entry) entry.n++;
      else counts.set(key, { word, n: 1 });
    }
    const repeated = [...counts.values()].filter((c) => c.n > 3).sort((a, b) => b.n - a.n);
    add(
      repeated.length === 0
        ? { id: "repetition", category: "writing", status: "pass", title: "Varied verbs", detail: "No opening verb is overused.", points: 3, maxPoints: 3, stepId: "experience" }
        : { id: "repetition", category: "writing", status: "warn", title: "Varied verbs", detail: `${quote(repeated[0].word)} opens ${repeated[0].n} bullets. Vary the verbs so each line reads as a distinct achievement.`, points: 1.5, maxPoints: 3, stepId: "experience" },
    );
  }

  if (skills.length > 0) {
    const lumped = skills.filter((s) => /[,;/|]| and /.test(s.name) || s.name.trim().split(/\s+/).length > 4);
    add(
      lumped.length === 0
        ? { id: "skill-format", category: "writing", status: "pass", title: "Skill entries", detail: "One skill per entry, which is how ATS match them.", points: 3, maxPoints: 3, stepId: "skills" }
        : { id: "skill-format", category: "writing", status: "warn", title: "Skill entries", detail: `Split ${listOf(lumped.slice(0, 2).map((s) => quote(s.name, 36)))} into separate skills. ATS match one skill per entry.`, points: 3 * (1 - lumped.length / skills.length), maxPoints: 3, stepId: "skills" },
    );
  }

  // ---------- Job match ----------
  let job: AtsReport["job"] = null;
  const jobDescription = options.jobDescription?.trim();
  if (jobDescription) {
    const parsed = parseJobDescription(jobDescription);
    const corpus = [
      ...titles,
      summary,
      ...experience.flatMap((e) => [e.position, e.company, plainText(e.description)]),
      ...education.flatMap((e) => [e.degree, e.school, plainText(e.description)]),
      ...skills.flatMap((s) => [s.name, s.category]),
      ...(enabled.has("projects") ? resume.projects.flatMap((p) => [p.title, plainText(p.description)]) : []),
      ...(enabled.has("certifications") ? resume.certifications.flatMap((c) => [c.name, c.issuer]) : []),
      ...(enabled.has("awards") ? resume.awards.flatMap((a) => [a.title, plainText(a.description)]) : []),
      ...(enabled.has("languages") ? resume.languages.map((l) => l.name) : []),
      ...resume.otherFields.filter((o) => enabled.has(o.id)).flatMap((o) => [o.title, o.subtitle, plainText(o.description)]),
    ]
      .filter((t): t is string => Boolean(t))
      .flatMap((t) => [...stems(t), "|"]);
    const index = buildStemIndex(corpus);

    const keywords: AtsKeywordResult[] = parsed.keywords.map((k) => ({
      term: k.term,
      kind: k.kind,
      importance: k.importance,
      matched: resumeHasKeyword(index, k),
    }));
    const weightOf = (k: AtsKeywordResult) => (k.kind === "soft" ? 0.5 : k.importance === "core" ? 2 : 1);
    const totalWeight = keywords.reduce((n, k) => n + weightOf(k), 0);
    const matchedWeight = keywords.filter((k) => k.matched).reduce((n, k) => n + weightOf(k), 0);
    const coverage = totalWeight > 0 ? matchedWeight / totalWeight : 0;
    job = { title: parsed.title, keywords, coverage };

    if (keywords.length < 3) {
      add({ id: "keywords", category: "match", status: "info", title: "Job keywords", detail: "Couldn't pick out enough specific skills from this job description. Paste the full posting, including its requirements.", points: 0, maxPoints: 0 });
    } else {
      const missingCore = keywords.filter((k) => !k.matched && k.importance === "core");
      const missing = keywords.filter((k) => !k.matched);
      const matched = keywords.length - missing.length;
      const missingList = (missingCore.length > 0 ? missingCore : missing).slice(0, 5).map((k) => k.term);
      add(
        coverage >= 0.8
          ? { id: "keywords", category: "match", status: "pass", title: "Job keywords", detail: `Your resume uses ${matched} of the ${keywords.length} terms this posting asks for.${missing.length > 0 ? ` Still missing: ${listOf(missingList)}.` : ""}`, points: 40, maxPoints: 40, stepId: "skills" }
          : { id: "keywords", category: "match", status: coverage < 0.5 ? "fail" : "warn", title: "Job keywords", detail: `Your resume uses ${matched} of the ${keywords.length} terms this posting asks for. Missing${missingCore.length > 0 ? " core terms" : ""}: ${listOf(missingList)}. Add the ones you genuinely have, in your skills and in the bullets where you used them.`, points: 40 * Math.min(1, coverage / 0.8), maxPoints: 40, stepId: "skills" },
      );
    }

    if (parsed.title && parsed.titleStems && parsed.titleStems.length > 0) {
      const titleStems = parsed.titleStems;
      const inHeadline = titles.some((t) => hasPhrase(buildStemIndex(stems(t)), titleStems));
      const inExperience = experience.some((e) => e.position && hasPhrase(buildStemIndex(stems(e.position)), titleStems));
      add(
        inHeadline
          ? { id: "job-title", category: "match", status: "pass", title: "Job title match", detail: `Your header title matches the role: ${parsed.title}.`, points: 6, maxPoints: 6, stepId: "header" }
          : inExperience
            ? { id: "job-title", category: "match", status: "warn", title: "Job title match", detail: `The posting is for ${quote(parsed.title)}, which appears in your experience but not your header. Add it to your job title; recruiters filter ATS results by title.`, points: 3, maxPoints: 6, stepId: "header" }
            : { id: "job-title", category: "match", status: "warn", title: "Job title match", detail: `The posting is for ${quote(parsed.title)}. If that describes you, add it to your job title; recruiters filter ATS results by title.`, points: 0, maxPoints: 6, stepId: "header" },
      );
    }

    if (parsed.minYears !== null) {
      const intervals = roles
        .filter((r) => r.start)
        .map((r) => [r.start!.getTime(), (r.current || !r.end ? now : r.end).getTime()] as const)
        .filter(([a, b]) => b > a)
        .sort((a, b) => a[0] - b[0]);
      let months = 0;
      let cursor = -Infinity;
      for (const [a, b] of intervals) {
        const from = Math.max(a, cursor);
        if (b > from) months += (b - from) / (30.44 * 86400000);
        cursor = Math.max(cursor, b);
      }
      const years = Math.floor(months / 12);
      const enough = months / 12 >= parsed.minYears;
      add({
        id: "years",
        category: "match",
        status: "info",
        title: "Years of experience",
        detail: enough
          ? `The posting asks for ${parsed.minYears}+ years; your listed roles add up to about ${plural(years, "year")}.`
          : `The posting asks for ${parsed.minYears}+ years; your listed roles add up to about ${plural(years, "year")}. If you have relevant experience that isn't listed, such as freelance work or internships, add it.`,
        points: 0,
        maxPoints: 0,
        stepId: "experience",
      });
    }
  }

  // ---------- Score ----------
  const categories: AtsCategory[] = (Object.keys(CATEGORY_LABELS) as AtsCategoryId[])
    .map((id) => {
      const inCategory = checks.filter((c) => c.category === id);
      return {
        id,
        label: CATEGORY_LABELS[id],
        points: round1(inCategory.reduce((n, c) => n + c.points, 0)),
        maxPoints: inCategory.reduce((n, c) => n + c.maxPoints, 0),
      };
    })
    .filter((c) => c.maxPoints > 0);
  const earned = categories.reduce((n, c) => n + c.points, 0);
  const possible = categories.reduce((n, c) => n + c.maxPoints, 0);

  return {
    score: possible > 0 ? Math.round((100 * earned) / possible) : 0,
    categories,
    checks,
    job,
  };
}

/**
 * Checks the AI can act on by editing text it is given (the summary, bullets and
 * skills). Contact details, dates and layout are left to the user, and so are
 * missing numbers and bullets: the AI would have to invent them.
 */
const AI_FIXABLE = new Set([
  "summary",
  "action-verbs",
  "bullet-length",
  "pronouns",
  "cliches",
  "repetition",
  "skill-format",
]);

/** The findings worth handing to the AI when it reviews the resume against a job. */
export function atsFindingsForAI(report: AtsReport): { missingKeywords: string[]; issues: string[] } {
  const missingKeywords = (report.job?.keywords ?? [])
    .filter((k) => !k.matched && k.kind !== "soft")
    .sort((a, b) => (a.importance === "core" ? 0 : 1) - (b.importance === "core" ? 0 : 1))
    .slice(0, 12)
    .map((k) => k.term);
  const issues = report.checks
    .filter((c) => (c.status === "fail" || c.status === "warn") && AI_FIXABLE.has(c.id))
    .sort((a, b) => b.maxPoints - b.points - (a.maxPoints - a.points))
    .slice(0, 8)
    .map((c) => `${c.title}: ${c.detail}`);
  return { missingKeywords, issues };
}
