/**
 * The download name for a resume PDF: "First Last - Job title.pdf". Missing
 * parts are left out rather than printed as "null" or "undefined", and
 * characters that aren't allowed in file names are dropped.
 */
export function resumePdfFilename(resume: {
  firstName?: string | null;
  lastName?: string | null;
  jobTitle?: (string | null | undefined)[] | null;
}): string {
  const clean = (part: string | null | undefined) =>
    (part ?? "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim();
  const name = [resume.firstName, resume.lastName].map(clean).filter(Boolean).join(" ");
  const title = (resume.jobTitle ?? []).map(clean).filter(Boolean).join("_") || "Resume";
  return `${name ? `${name} - ` : ""}${title}.pdf`;
}

/**
 * A `Content-Disposition: attachment` value that works for any file name.
 *
 * Header values can only hold Latin-1, and setting one with, say, "ṣ" or "李"
 * throws. So the name goes in twice (RFC 6266): `filename*` carries it
 * percent-encoded as UTF-8, which browsers prefer, and `filename` carries a
 * plain-ASCII copy for anything that doesn't read `filename*`.
 */
export function attachmentDisposition(filename: string): string {
  const ascii =
    filename
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "") // accents and dots split off by NFKD
      .replace(/[^\x20-\x7e]/g, "")
      .replace(/["\\]/g, "")
      .replace(/\s+/g, " ")
      .replace(/^[\s-]+/, "") // a name with no ASCII leaves a bare "- "
      .trim() || "resume.pdf";
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

/** The file name from a `Content-Disposition` header, preferring `filename*`. */
export function filenameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const extended = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (extended) {
    try {
      return decodeURIComponent(extended[1].trim());
    } catch {
      // Malformed encoding: fall back to the plain name.
    }
  }
  return header.match(/filename\s*=\s*"?([^";]+)"?/i)?.[1] ?? null;
}
