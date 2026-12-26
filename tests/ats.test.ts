import { describe, expect, test } from "bun:test";
import { analyzeResume, atsFindingsForAI } from "@/features/ats/engine/analyze";
import { parseJobDescription } from "@/features/ats/engine/job-description";
import { emptyResume, fullResume } from "./fixtures-resume";

const now = new Date("2026-12-01T00:00:00Z");
const statusOf = (report: ReturnType<typeof analyzeResume>, id: string) =>
  report.checks.find((c) => c.id === id)?.status;

const JOB = [
  "Senior Software Engineer",
  "",
  "Requirements:",
  "- 5+ years of experience with Kubernetes",
  "- Strong React and TypeScript skills",
  "- Kubernetes in production",
  "",
  "Nice to have:",
  "- GraphQL",
  "- AWS",
  "- Strong communication skills",
].join("\n");

describe("analyzeResume", () => {
  test("an empty resume scores low and says what's missing", () => {
    const report = analyzeResume(emptyResume, { now });
    expect(report.score).toBeLessThan(20);
    expect(statusOf(report, "name")).toBe("fail");
    expect(statusOf(report, "email")).toBe("fail");
    expect(statusOf(report, "experience-section")).toBe("fail");
    expect(report.job).toBeNull();
  });

  test("a complete resume scores high", () => {
    const report = analyzeResume(fullResume, { now });
    expect(report.score).toBeGreaterThan(80);
    for (const id of ["name", "email", "phone", "location", "headline", "bullets", "metrics", "action-verbs"]) {
      expect(statusOf(report, id)).toBe("pass");
    }
  });

  test("half-filled contact details are warnings", () => {
    const report = analyzeResume({ ...fullResume, lastName: "", email: "ada@" }, { now });
    expect(statusOf(report, "name")).toBe("warn");
    expect(statusOf(report, "email")).toBe("warn");
  });

  test("a disabled section is ignored even when it has entries", () => {
    const sections = fullResume.sections.filter((s) => s.id !== "experience");
    const report = analyzeResume({ ...fullResume, sections }, { now });
    expect(statusOf(report, "experience-section")).toBe("fail");
    expect(report.score).toBeLessThan(analyzeResume(fullResume, { now }).score);
  });

  test("points stay within each check's maximum, and the score is 0 to 100", () => {
    for (const resume of [emptyResume, fullResume]) {
      const report = analyzeResume(resume, { now, jobDescription: JOB });
      expect(report.score).toBeGreaterThanOrEqual(0);
      expect(report.score).toBeLessThanOrEqual(100);
      for (const check of report.checks) {
        expect(check.points).toBeGreaterThanOrEqual(0);
        expect(check.points).toBeLessThanOrEqual(check.maxPoints);
      }
    }
  });

  test("the same input gives the same report", () => {
    expect(analyzeResume(fullResume, { now, jobDescription: JOB })).toEqual(
      analyzeResume(fullResume, { now, jobDescription: JOB }),
    );
  });
});

describe("job match", () => {
  test("parseJobDescription weights required skills above nice-to-haves", () => {
    const parsed = parseJobDescription(JOB);
    const importance = Object.fromEntries(parsed.keywords.map((k) => [k.term, k.importance]));
    expect(importance).toMatchObject({ Kubernetes: "core", React: "core", TypeScript: "core", GraphQL: "bonus", AWS: "bonus" });
    expect(parsed.title).toBe("Senior Software Engineer");
    expect(parsed.minYears).toBe(5);
  });

  test("keywords in the resume are matched, missing ones aren't", () => {
    const { job } = analyzeResume(fullResume, { now, jobDescription: JOB });
    const matched = Object.fromEntries(job!.keywords.map((k) => [k.term, k.matched]));
    expect(matched).toMatchObject({ React: true, TypeScript: true, GraphQL: true, Kubernetes: false, AWS: false });
    expect(job!.coverage).toBeGreaterThan(0);
    expect(job!.coverage).toBeLessThan(1);
  });

  test("the AI is given missing hard skills, required ones first, never soft skills", () => {
    const { missingKeywords } = atsFindingsForAI(analyzeResume(fullResume, { now, jobDescription: JOB }));
    expect(missingKeywords[0]).toBe("Kubernetes");
    expect(missingKeywords).toContain("AWS");
    expect(missingKeywords).not.toContain("React");
    expect(missingKeywords.map((k) => k.toLowerCase())).not.toContain("communication");
  });
});
