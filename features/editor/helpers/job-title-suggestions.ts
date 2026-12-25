import { JOB_TITLE_GROUPS } from "../resource/job-titles";

export type JobTitleSuggestionGroup = {
  key: "experience" | "related" | "matches";
  label: string;
  items: string[];
};

export type JobTitleSuggestions = {
  groups: JobTitleSuggestionGroup[];
  /** The typed text is new: offer to add it as written. */
  canAdd: boolean;
  /** The typed text matches a title that is already on the resume. */
  alreadyAdded: boolean;
};

const MATCH_LIMIT = 8;
const EXPERIENCE_LIMIT = 5;
const RELATED_LIMIT = 6;

const STOP_WORDS = new Set(["a", "an", "and", "at", "for", "in", "of", "the", "to"]);

/** British spellings, matched against the American spelling the list uses. */
const SPELLING: Record<string, string> = {
  analyse: "analyze",
  behaviour: "behavior",
  centre: "center",
  colour: "color",
  counsellor: "counselor",
  defence: "defense",
  labourer: "laborer",
  licence: "license",
  organisation: "organization",
  organiser: "organizer",
  programme: "program",
};

/** Shorthand people type for words in job titles. */
const ABBREVIATIONS: Record<string, readonly string[]> = {
  acct: ["accountant", "account"],
  asst: ["assistant"],
  be: ["backend"],
  biz: ["business"],
  fe: ["frontend"],
  hr: ["human resources"],
  jr: ["junior"],
  mgmt: ["management"],
  mgr: ["manager"],
  ops: ["operations"],
  sde: ["software developer", "software engineer"],
  snr: ["senior"],
  sr: ["senior"],
  swe: ["software engineer"],
};

/** A leading level word turns "senior data" into "Senior Data Analyst" and so on. */
const LEVELS: Record<string, string> = {
  assistant: "Assistant",
  associate: "Associate",
  graduate: "Graduate",
  jr: "Junior",
  junior: "Junior",
  lead: "Lead",
  principal: "Principal",
  senior: "Senior",
  snr: "Senior",
  sr: "Senior",
  staff: "Staff",
  trainee: "Trainee",
};

/** Titles that start with one of these already carry a level, so they get no variants. */
const LEVELLED_WORDS = new Set([
  ...Object.keys(LEVELS),
  "apprentice",
  "chief",
  "director",
  "head",
  "intern",
  "managing",
  "president",
  "vice",
  "vp",
]);

type Entry = {
  title: string;
  /** Normalized title, stop words included, for whole-query prefix checks. */
  norm: string;
  /** Normalized words without stop words. */
  words: string[];
  /** Words joined together, so "frontend" also finds "Front End". */
  compact: string;
  /** Offsets in `compact` where a word starts. */
  starts: Set<number>;
  initials: string;
  /** Position in the source list; lower means more common. */
  order: number;
  /** Index into JOB_TITLE_GROUPS, or -1 for the user's own titles. */
  group: number;
  /** A level variant ("Senior …") may be generated from this title. */
  levelable: boolean;
};

type Query = {
  norm: string;
  required: string[];
  /** A trailing stop word ("head of") counts when it matches and is ignored otherwise. */
  optional: string | null;
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9+#.]+/g, " ")
    .replace(/\.(?=\s|$)/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((word) => SPELLING[word] ?? word)
    .join(" ");
}

/** Tidies a title for display and storage: trimmed, single spaces. */
export function cleanJobTitle(title: string): string {
  return title.trim().replace(/\s+/g, " ");
}

/** Case-insensitive comparison used to avoid duplicate titles. */
export function isSameJobTitle(a: string, b: string): boolean {
  return cleanJobTitle(a).toLowerCase() === cleanJobTitle(b).toLowerCase();
}

function toEntry(title: string, order: number, group: number, levels: boolean): Entry {
  const norm = normalize(title);
  const words = norm.split(" ").filter((word) => word && !STOP_WORDS.has(word));
  const starts = new Set<number>();
  let compact = "";
  for (const word of words) {
    starts.add(compact.length);
    compact += word;
  }
  return {
    title,
    norm,
    words,
    compact,
    starts,
    initials: words.map((word) => word[0]).join(""),
    order,
    group,
    levelable: levels && words.length > 0 && !LEVELLED_WORDS.has(words[0]),
  };
}

let listIndex: Entry[] | null = null;

function getListIndex(): Entry[] {
  if (!listIndex) {
    const entries: Entry[] = [];
    JOB_TITLE_GROUPS.forEach((group, groupIndex) => {
      for (const title of group.titles) {
        entries.push(toEntry(title, entries.length, groupIndex, group.seniority !== false));
      }
    });
    listIndex = entries;
  }
  return listIndex;
}

function parseQuery(words: string[]): Query {
  const norm = words.join(" ");
  const content = words.filter((word) => !STOP_WORDS.has(word));
  const last = words[words.length - 1];
  if (content.length === 0) {
    // The query is only a stop word, such as "a" on the way to "Accountant".
    return { norm, required: last ? [last] : [], optional: null };
  }
  return {
    norm,
    required: content,
    optional: last && STOP_WORDS.has(last) ? last : null,
  };
}

function wordLevel(token: string, entry: Entry): number {
  // Initials: "pm" finds Product Manager, "ceo" finds Chief Executive Officer.
  if (token.length >= 2 && token === entry.initials) return 6;
  let level = 0;
  for (const word of entry.words) {
    if (word === token) return 4;
    if (word.startsWith(token)) level = 3;
  }
  if (level) return level;
  if (token.length >= 2 && token.length <= 5 && entry.initials.includes(token)) return 2.5;
  if (token.length >= 3) {
    // "frontend" also finds "Front End …", so a run may span words but must start on one.
    for (const start of entry.starts) {
      if (entry.compact.startsWith(token, start)) return 2;
    }
    if (entry.words.some((word) => word.includes(token))) return 1;
  }
  return 0;
}

function tokenLevel(token: string, entry: Entry): number {
  let best = wordLevel(token, entry);
  for (const expansion of ABBREVIATIONS[token] ?? []) {
    const level = Math.min(...expansion.split(" ").map((part) => wordLevel(part, entry)));
    best = Math.max(best, level);
  }
  return best;
}

function scoreEntry(entry: Entry, query: Query): number | null {
  if (query.required.length === 0) return null;
  const prefix = entry.norm.startsWith(query.norm);
  let score = 0;
  for (const token of query.required) {
    const level = tokenLevel(token, entry);
    // A whole-query prefix ("head o" in "head of marketing") passes even when a
    // half-typed word matches nothing by itself.
    if (!level && !prefix) return null;
    score += level;
  }
  if (query.optional) score += tokenLevel(query.optional, entry) > 0 ? 1 : 0;
  if (entry.norm === query.norm) score += 10;
  else if (prefix) score += 2;
  // Prefer shorter, more general titles when matches are otherwise equal.
  return score - 0.15 * Math.max(0, entry.words.length - query.required.length);
}

type Ranked = { title: string; score: number; order: number };

function byRank(a: Ranked, b: Ranked): number {
  return b.score - a.score || a.order - b.order || a.title.length - b.title.length;
}

function rankEntries(entries: Entry[], query: Query): Ranked[] {
  const ranked: Ranked[] = [];
  for (const entry of entries) {
    const score = scoreEntry(entry, query);
    if (score !== null) ranked.push({ title: entry.title, score, order: entry.order });
  }
  return ranked.sort(byRank);
}

function rankLevelVariants(words: string[]): Ranked[] {
  const level = LEVELS[words[0]];
  if (!level || words.length < 2) return [];
  const rest = parseQuery(words.slice(1));
  const ranked: Ranked[] = [];
  for (const entry of getListIndex()) {
    if (!entry.levelable) continue;
    const score = scoreEntry(entry, rest);
    if (score !== null) {
      ranked.push({ title: `${level} ${entry.title}`, score: score + 0.5, order: entry.order });
    }
  }
  return ranked;
}

function uniqueTitles(ranked: Ranked[], skip: (title: string) => boolean, limit: number): string[] {
  const titles: string[] = [];
  for (const { title } of ranked) {
    if (titles.length >= limit) break;
    if (skip(title) || titles.some((kept) => isSameJobTitle(kept, title))) continue;
    titles.push(title);
  }
  return titles;
}

/** The list group that best matches a title, used to find related roles. */
function groupFor(title: string): number | null {
  let words = normalize(title).split(" ").filter(Boolean);
  if (LEVELS[words[0]] && words.length > 1) words = words.slice(1);
  const best = rankEntries(getListIndex(), parseQuery(words))[0];
  if (!best) return null;
  const group = getListIndex()[best.order].group;
  return JOB_TITLE_GROUPS[group].related === false ? null : group;
}

function relatedTitles(anchors: string[], skip: (title: string) => boolean): string[] {
  const groups: number[] = [];
  for (const anchor of anchors) {
    const group = groupFor(anchor);
    if (group !== null && !groups.includes(group)) groups.push(group);
  }
  const titles: string[] = [];
  for (const group of groups) {
    for (const title of JOB_TITLE_GROUPS[group].titles) {
      if (titles.length >= RELATED_LIMIT) return titles;
      if (!skip(title) && !titles.some((kept) => isSameJobTitle(kept, title))) titles.push(title);
    }
  }
  return titles;
}

/**
 * Suggestions for the job title field.
 *
 * With an empty query: titles from the experience section and roles related
 * to what is already on the resume. While typing: ranked matches from the
 * experience section and the common title list, including generated level
 * variants ("sr data" gives "Senior Data Analyst").
 */
export function suggestJobTitles({
  query,
  selected,
  experienceTitles,
}: {
  query: string;
  selected: readonly string[];
  experienceTitles: readonly string[];
}): JobTitleSuggestions {
  const typed = cleanJobTitle(query);
  const isSelected = (title: string) => selected.some((s) => isSameJobTitle(s, title));

  const experience: string[] = [];
  for (const raw of experienceTitles) {
    const title = cleanJobTitle(raw);
    if (!title || isSelected(title) || experience.some((t) => isSameJobTitle(t, title))) continue;
    experience.push(title);
  }
  const inExperience = (title: string) => experience.some((t) => isSameJobTitle(t, title));

  const groups: JobTitleSuggestionGroup[] = [];

  if (!typed) {
    if (experience.length > 0) {
      groups.push({
        key: "experience",
        label: "From your experience",
        items: experience.slice(0, EXPERIENCE_LIMIT),
      });
    }
    const related = relatedTitles(
      [...selected, ...experience],
      (title) => isSelected(title) || inExperience(title),
    );
    if (related.length > 0) {
      groups.push({ key: "related", label: "Related roles", items: related });
    }
    return { groups, canAdd: false, alreadyAdded: false };
  }

  const words = normalize(typed).split(" ").filter(Boolean);
  const parsed = parseQuery(words);

  const experienceMatches = uniqueTitles(
    rankEntries(
      experience.map((title, i) => toEntry(title, i, -1, false)),
      parsed,
    ),
    () => false,
    EXPERIENCE_LIMIT,
  );
  const listMatches = uniqueTitles(
    [...rankEntries(getListIndex(), parsed), ...rankLevelVariants(words)].sort(byRank),
    (title) => isSelected(title) || experienceMatches.some((t) => isSameJobTitle(t, title)),
    MATCH_LIMIT,
  );

  if (experienceMatches.length > 0) {
    groups.push({ key: "experience", label: "From your experience", items: experienceMatches });
  }
  if (listMatches.length > 0) {
    groups.push({ key: "matches", label: "Suggestions", items: listMatches });
  }

  const alreadyAdded = isSelected(typed);
  const listed = [...experienceMatches, ...listMatches].some((t) => isSameJobTitle(t, typed));
  return { groups, canAdd: !alreadyAdded && !listed, alreadyAdded };
}

export type HighlightPart = { text: string; match: boolean };

/** Splits a title so the parts matching the typed words can be emphasized. */
export function highlightJobTitle(title: string, query: string): HighlightPart[] {
  const tokens = normalize(query)
    .split(" ")
    .filter(Boolean)
    .flatMap((token) => [token, ...(ABBREVIATIONS[token] ?? []).flatMap((e) => e.split(" "))])
    .sort((a, b) => b.length - a.length);
  if (tokens.length === 0) return [{ text: title, match: false }];

  const parts: HighlightPart[] = [];
  const push = (text: string, match: boolean) => {
    if (!text) return;
    const last = parts[parts.length - 1];
    if (last && last.match === match) last.text += text;
    else parts.push({ text, match });
  };

  for (const piece of title.split(/([\p{L}\p{N}+#]+)/u)) {
    const plain = piece.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const token = /[\p{L}\p{N}]/u.test(piece) ? tokens.find((t) => plain.startsWith(t)) : undefined;
    if (token && plain.length === piece.length) {
      push(piece.slice(0, token.length), true);
      push(piece.slice(token.length), false);
    } else {
      push(piece, false);
    }
  }
  return parts;
}
