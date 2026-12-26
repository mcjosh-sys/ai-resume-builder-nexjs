import { JOB_TITLE_GROUPS } from "@/features/editor/resource/job-titles";
import { SKILLS, type SkillKind } from "../resource/skills";
import { ACRONYM_STOPLIST } from "../resource/vocabulary";
import { buildStemIndex, hasPhrase, stems, type StemIndex } from "./text";

export type JobKeywordKind = SkillKind | "acronym";

export type JobKeyword = {
  /** Display form, e.g. "Power BI". */
  term: string;
  kind: JobKeywordKind;
  /** "core" when the posting requires it or repeats it. */
  importance: "core" | "bonus";
  weight: number;
  /** Stemmed phrases that count as a match in the resume. */
  phrases: string[][];
};

export type ParsedJobDescription = {
  keywords: JobKeyword[];
  /** The role being hired for, when it can be found, e.g. "Senior Data Analyst". */
  title: string | null;
  /** Stems of the title without its level word, for matching against the resume. */
  titleStems: string[] | null;
  /** The smallest "N+ years" asked for, if any. */
  minYears: number | null;
};

const KEYWORD_LIMIT = 30;

type Section = "required" | "preferred" | "neutral" | "ignore";

const SECTION_WEIGHT: Record<Section, number> = { required: 3, neutral: 2, preferred: 1, ignore: 0 };

const IGNORE_HEADING =
  /\b(benefits|perks|what we offer|we offer|about (us|the company|the team)|our (company|mission|values|story)|who we are|compensation|salary|pay range|equal opportunit|eeo|how to apply|application process|working hours|location)\b/i;
const PREFERRED_HEADING =
  /\b(nice[ -]to[ -]haves?|preferred|bonus|desirable|good to have|ideally|extra credit|plus points)\b/i;
const REQUIRED_HEADING =
  /\b(requirements?|qualifications?|what you('|’)?ll need|what we('|’)?re looking for|must[ -]haves?|required|you (have|bring|are)|about you|who you are|skills|experience|essential|key competencies)\b/i;
const NEUTRAL_HEADING =
  /\b(responsibilities|what you('|’)?ll do|the role|role overview|duties|day[ -]to[ -]day|your impact|overview|summary)\b/i;
const PREFERRED_INLINE =
  /\b(preferred|nice to have|is a plus|a plus|a bonus|desirable|ideally|advantageous)\b/i;

const LIST_ITEM = /^(?:[-•*·▪●◦‣–—]|\d{1,2}[.)])\s+/;

function matchesHeadingPattern(text: string): boolean {
  return (
    IGNORE_HEADING.test(text) ||
    PREFERRED_HEADING.test(text) ||
    REQUIRED_HEADING.test(text) ||
    NEUTRAL_HEADING.test(text)
  );
}

/** The section a heading opens; null for a heading we don't recognise ("The team"). */
function classifyHeading(text: string): Section | null {
  if (IGNORE_HEADING.test(text)) return "ignore";
  if (PREFERRED_HEADING.test(text)) return "preferred";
  if (NEUTRAL_HEADING.test(text)) return "neutral";
  if (REQUIRED_HEADING.test(text)) return "required";
  return null;
}

/**
 * Whether a whole line is a section heading. Pasted postings often lose their
 * bullet marks, so a short line that merely mentions "experience" only counts
 * as a heading when it names no skill ("Experience in SQL" is content).
 */
function isHeadingLine(line: string, mentionsSkill: boolean): boolean {
  if (LIST_ITEM.test(line)) return false;
  const text = line.replace(/^[#*\s]+|[*:\s]+$/g, "");
  if (!text || text.length > 60 || /[.!?,;]$/.test(text)) return false;
  const words = text.split(/\s+/).length;
  if (words > 6) return false;
  if (/:\s*$/.test(line) || /^#+\s/.test(line)) return true;
  if (/[A-Z]/.test(text) && text === text.toUpperCase()) return true;
  return words <= 4 && !mentionsSkill && matchesHeadingPattern(text);
}

type Compiled = {
  term: string;
  kind: SkillKind;
  /** Every alias, stemmed: what counts as a match in the resume. */
  phrases: string[][];
  /** Aliases that may match the job description in any casing. */
  jobPhrases: string[][];
  /** Case-sensitive aliases ("React", "Go"), matched against the original text. */
  exact: RegExp[];
};

let compiled: Compiled[] | null = null;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getCompiled(): Compiled[] {
  if (!compiled) {
    compiled = SKILLS.map((entry) => ({
      term: entry.name,
      kind: entry.kind,
      phrases: entry.aliases.map((a) => stems(a.text)).filter((p) => p.length > 0),
      jobPhrases: entry.aliases
        .filter((a) => !a.caseSensitive)
        .map((a) => stems(a.text))
        .filter((p) => p.length > 0),
      exact: entry.aliases
        .filter((a) => a.caseSensitive)
        .map((a) => new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(a.text)}(?![A-Za-z0-9+#])`)),
    }));
  }
  return compiled;
}

type Tally = { term: string; kind: JobKeywordKind; score: number; first: number; phrases: string[][] };

const LEVEL_WORDS = /^(senior|sr|junior|jr|lead|principal|staff|head|associate|assistant|graduate|entry[- ]level|mid[- ]level)$/i;

let titleIndex: { title: string; stems: string[] }[] | null = null;

function getTitleIndex() {
  if (!titleIndex) {
    titleIndex = JOB_TITLE_GROUPS.flatMap((g) => g.titles)
      .map((title) => ({ title, stems: stems(title) }))
      .filter((t) => t.stems.length > 0)
      .sort((a, b) => b.stems.length - a.stems.length);
  }
  return titleIndex;
}

function findTitle(text: string): { title: string; titleStems: string[] } | null {
  const words = text.split(/\s+/).filter(Boolean);
  const index = buildStemIndex(stems(text));
  for (const candidate of getTitleIndex()) {
    if (!hasPhrase(index, candidate.stems)) continue;
    // Keep a level word written just before the title ("Senior Data Analyst").
    const first = candidate.title.split(" ")[0].toLowerCase();
    const at = words.findIndex((w) => w.toLowerCase().replace(/[^a-z]/g, "") === first);
    const before = at > 0 ? words[at - 1].replace(/[^A-Za-z-]/g, "") : "";
    const level = LEVEL_WORDS.test(before) ? `${before[0].toUpperCase()}${before.slice(1).toLowerCase()} ` : "";
    return { title: `${level}${candidate.title}`, titleStems: candidate.stems };
  }
  return null;
}

function detectTitle(text: string): { title: string; titleStems: string[] } | null {
  const explicit = text.match(/^\s*(?:job\s*title|title|position|role)\s*[:\-–]\s*(.{3,80})$/im);
  if (explicit) {
    const value = explicit[1].replace(/\(.*?\)|[|–-].*$/g, "").trim();
    return findTitle(value) ?? (value ? { title: value, titleStems: stems(value).filter((s) => !LEVEL_WORDS.test(s)) } : null);
  }
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 3)
    .filter((l) => l.length <= 80);
  for (const line of lines) {
    const found = findTitle(line);
    if (found) return found;
  }
  const lead = text.slice(0, 800).match(/\b(?:hiring|looking for|seeking|recruiting)\s+(?:an?\s+)?((?:\S+\s+){0,6})/i);
  return lead ? findTitle(lead[1]) : null;
}

function detectMinYears(text: string): number | null {
  const found: number[] = [];
  const patterns = [
    /(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*)?(?:years?|yrs?)\b[^.\n]{0,60}?\bexperience/gi,
    /\b(?:minimum|at least|min\.?)\s+(?:of\s+)?(\d{1,2})\s*\+?\s*(?:years?|yrs?)/gi,
    /\bexperience\s*(?:of|:)?\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)/gi,
  ];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const n = Number(match[1]);
      if (n >= 1 && n <= 30) found.push(n);
    }
  }
  return found.length > 0 ? Math.min(...found) : null;
}

/**
 * Reads a pasted job description: the skills and terms it asks for (weighted
 * by where they appear), the job title, and any years-of-experience floor.
 */
export function parseJobDescription(text: string): ParsedJobDescription {
  const tallies = new Map<string, Tally>();
  let section: Section = "neutral";
  let position = 0;
  const kept: string[] = [];

  const add = (term: string, kind: JobKeywordKind, weight: number, phrases: string[][]) => {
    const key = term.toLowerCase();
    const tally = tallies.get(key);
    if (tally) tally.score += weight;
    else tallies.set(key, { term, kind, score: weight, first: position, phrases });
  };

  const skillsIn = (content: string): Compiled[] => {
    const index = buildStemIndex(stems(content));
    return getCompiled().filter(
      (entry) =>
        entry.jobPhrases.some((p) => hasPhrase(index, p)) || entry.exact.some((re) => re.test(content)),
    );
  };

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    position++;
    if (!line) continue;

    let content = line.replace(LIST_ITEM, "");
    let lineSection = section;
    let matches: Compiled[] | null = null;

    // "Requirements: SQL, Python" sets the section for this line only;
    // a bare "Requirements:" opens a section for the lines that follow.
    const inline = LIST_ITEM.test(line) ? null : line.match(/^([^:]{2,40}):\s*(.*)$/);
    if (inline && inline[1].split(/\s+/).length <= 5 && matchesHeadingPattern(inline[1])) {
      const heading = classifyHeading(inline[1]) ?? "neutral";
      if (!inline[2].trim()) {
        section = heading;
        continue;
      }
      lineSection = heading;
      content = inline[2];
    } else {
      matches = skillsIn(content);
      if (isHeadingLine(line, matches.length > 0)) {
        section = classifyHeading(line.replace(/^[#*\s]+|[*:\s]+$/g, "")) ?? "neutral";
        continue;
      }
    }
    if (lineSection === "ignore") continue;
    kept.push(content);

    if (lineSection !== "preferred" && PREFERRED_INLINE.test(content)) lineSection = "preferred";
    const weight = SECTION_WEIGHT[lineSection];
    const lineSkills = matches ?? skillsIn(content);
    for (const entry of lineSkills) add(entry.term, entry.kind, weight, entry.phrases);

    // Uppercase terms the dictionary doesn't know (GAAP-style acronyms).
    const letters = content.replace(/[^A-Za-z]/g, "");
    const upperShare = letters ? letters.replace(/[^A-Z]/g, "").length / letters.length : 0;
    if (upperShare < 0.5) {
      for (const match of content.matchAll(/(?<![A-Za-z0-9])([A-Z][A-Z0-9&]{1,5})(?![A-Za-z0-9])/g)) {
        const acronym = match[1];
        if (ACRONYM_STOPLIST.has(acronym) || /^\d+$/.test(acronym)) continue;
        const phrase = stems(acronym);
        // Skip acronyms the dictionary knows, or that belong to a skill on this line ("BI" in "Power BI").
        const known =
          getCompiled().some((e) => e.phrases.some((p) => p.length === 1 && p[0] === phrase[0])) ||
          lineSkills.some((e) => e.phrases.some((p) => p.includes(phrase[0])));
        if (!known && phrase.length > 0) add(acronym, "acronym", weight, [phrase]);
      }
    }
  }

  const keywords: JobKeyword[] = [...tallies.values()]
    .map((t) => {
      const importance: JobKeyword["importance"] = t.kind !== "soft" && t.score >= 3 ? "core" : "bonus";
      const weight = t.kind === "soft" ? 0.5 : importance === "core" ? 2 : 1;
      return { tally: t, keyword: { term: t.term, kind: t.kind, importance, weight, phrases: t.phrases } };
    })
    .sort(
      (a, b) =>
        (a.keyword.importance === "core" ? 0 : 1) - (b.keyword.importance === "core" ? 0 : 1) ||
        b.tally.score - a.tally.score ||
        a.tally.first - b.tally.first,
    )
    .slice(0, KEYWORD_LIMIT)
    .map((x) => x.keyword);

  const title = detectTitle(text);
  return {
    keywords,
    title: title?.title ?? null,
    titleStems: title?.titleStems ?? null,
    minYears: detectMinYears(kept.join("\n")),
  };
}

/** True when any of the keyword's phrases appears in the resume. */
export function resumeHasKeyword(index: StemIndex, keyword: JobKeyword): boolean {
  return keyword.phrases.some((p) => hasPhrase(index, p));
}
