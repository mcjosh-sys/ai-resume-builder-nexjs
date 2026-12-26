import { describe, expect, test } from "bun:test";
import {
  attachmentDisposition,
  filenameFromDisposition,
  resumePdfFilename,
} from "@/lib/filename";

describe("resumePdfFilename", () => {
  test("name and job titles", () => {
    expect(resumePdfFilename({ firstName: "Ada", lastName: "Okafor", jobTitle: ["Engineer", "Writer"] })).toBe(
      "Ada Okafor - Engineer_Writer.pdf",
    );
  });

  test("missing parts are left out, never printed as null", () => {
    expect(resumePdfFilename({ firstName: null, lastName: undefined, jobTitle: null })).toBe("Resume.pdf");
    expect(resumePdfFilename({ firstName: "Ada", jobTitle: [null, "", " "] })).toBe("Ada - Resume.pdf");
  });

  test("characters that aren't allowed in file names are dropped", () => {
    expect(resumePdfFilename({ firstName: 'A/d\\a:*?"<>|', lastName: "O\u0007k", jobTitle: ["C/C++"] })).toBe(
      "Ada Ok - CC++.pdf",
    );
  });
});

describe("attachmentDisposition", () => {
  const names = [
    "Ada Okafor - Engineer.pdf",
    "Olúwaṣọlá Adébáyọ̀ - Ònkọ̀wé.pdf",
    "李小龙 - 工程师.pdf",
    `Quote "and" back\\slash (1) it's 100%.pdf`,
  ];

  test("every name can be set as a header (Latin-1 only)", () => {
    for (const name of names) {
      expect(() => new Headers().set("Content-Disposition", attachmentDisposition(name))).not.toThrow();
    }
  });

  test("filename* round-trips the exact name", () => {
    for (const name of names) {
      expect(filenameFromDisposition(attachmentDisposition(name))).toBe(name);
    }
  });

  test("the plain filename is an ASCII copy", () => {
    expect(attachmentDisposition("Olúwaṣọlá Adébáyọ̀ - Ònkọ̀wé.pdf")).toStartWith(
      `attachment; filename="Oluwasola Adebayo - Onkowe.pdf"; filename*=UTF-8''`,
    );
    // Nothing ASCII but the extension: no bare "- " left at the front.
    expect(attachmentDisposition("李小龙 - 工程师.pdf")).toStartWith(`attachment; filename=".pdf";`);
    expect(attachmentDisposition("李小龙")).toStartWith(`attachment; filename="resume.pdf";`);
  });
});

describe("filenameFromDisposition", () => {
  test("prefers filename*, falls back to filename", () => {
    expect(filenameFromDisposition(`attachment; filename="a.pdf"; filename*=UTF-8''b%20c.pdf`)).toBe("b c.pdf");
    expect(filenameFromDisposition(`attachment; filename="a.pdf"`)).toBe("a.pdf");
    expect(filenameFromDisposition(`attachment; filename=a.pdf`)).toBe("a.pdf");
  });

  test("malformed encoding falls back to the plain name", () => {
    expect(filenameFromDisposition(`attachment; filename="a.pdf"; filename*=UTF-8''%E0%A4%A.pdf`)).toBe("a.pdf");
  });

  test("no header, no name", () => {
    expect(filenameFromDisposition(null)).toBeNull();
    expect(filenameFromDisposition("inline")).toBeNull();
  });
});
