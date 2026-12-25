/**
 * Text helpers for the ATS check. Everything here is pure so the same code
 * scores a resume in the browser and on the server.
 */

/**
 * Lowercases and strips accents, keeping the joiners that skill names rely on:
 * "c++", "c#", "node.js", ".net", "r&d", "bachelor's". Other punctuation
 * becomes a space, so "CI/CD" and "front-end" split into words.
 */
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/(?<=[a-z0-9])&(?=[a-z0-9])/g, "\u0001")
    .replace(/(?<=[a-z0-9])\.(?=[a-z0-9])/g, "\u0002")
    .replace(/(^|[^a-z0-9])\.(?=net\b)/g, "$1\u0002")
    .replace(/(?<=[a-z0-9])[+#]+/g, (m) => m.replace(/\+/g, "\u0003").replace(/#/g, "\u0004"))
    .replace(/[^a-z0-9'\u0001-\u0004]+/g, " ")
    .replace(/(^|\s)'+|'+(?=\s|$)/g, " ")
    .replace(/\u0001/g, "&")
    .replace(/\u0002/g, ".")
    .replace(/\u0003/g, "+")
    .replace(/\u0004/g, "#")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  const normalized = normalizeText(text);
  return normalized ? normalized.split(" ") : [];
}

/**
 * A light suffix stemmer: plurals, -ing, -ed and a final -e, so "forecasts",
 * "forecasting" and "forecast" meet, as do "manage" and "managed". Tokens with
 * digits or symbols are left alone.
 */
export function stem(token: string): string {
  let t = token.replace(/'s$/, "").replace(/'$/, "");
  if (!/^[a-z]+$/.test(t) || t.length <= 3) return t;
  if (t.endsWith("ies") && t.length > 4) t = `${t.slice(0, -3)}y`;
  else if (t.endsWith("sses")) t = t.slice(0, -2);
  else if (/(?:xes|ches|shes|zes)$/.test(t)) t = t.slice(0, -2);
  else if (t.endsWith("s") && !/(?:ss|us|is)$/.test(t)) t = t.slice(0, -1);

  let suffixed = false;
  if (t.endsWith("ing") && t.length > 5) {
    t = t.slice(0, -3);
    suffixed = true;
  } else if (t.endsWith("ed") && t.length > 4) {
    t = t.slice(0, -2);
    suffixed = true;
  }
  // "planning" -> "plan", but "installed" keeps its double l.
  if (suffixed && /([b-df-hj-km-np-rt-vxy])\1$/.test(t)) t = t.slice(0, -1);
  if (t.endsWith("e") && t.length > 3) t = t.slice(0, -1);
  return t;
}

export function stems(text: string): string[] {
  return tokenize(text).map(stem);
}

/** A searchable stem sequence with a first-token index for fast phrase lookup. */
export type StemIndex = { stems: string[]; positions: Map<string, number[]> };

export function buildStemIndex(sequence: string[]): StemIndex {
  const positions = new Map<string, number[]>();
  sequence.forEach((token, i) => {
    const list = positions.get(token);
    if (list) list.push(i);
    else positions.set(token, [i]);
  });
  return { stems: sequence, positions };
}

export function hasPhrase(index: StemIndex, phrase: string[]): boolean {
  if (phrase.length === 0) return false;
  for (const start of index.positions.get(phrase[0]) ?? []) {
    let ok = true;
    for (let k = 1; k < phrase.length; k++) {
      if (index.stems[start + k] !== phrase[k]) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  bull: "•",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

export type TextBlocks = { bullets: string[]; paragraphs: string[] };

const BULLET_MARK = /^[•·▪●◦‣\-–—*]\s+/;

function splitManualBullets(blocks: TextBlocks): TextBlocks {
  const bullets = [...blocks.bullets];
  const paragraphs: string[] = [];
  for (const line of blocks.paragraphs) {
    if (BULLET_MARK.test(line)) bullets.push(line.replace(BULLET_MARK, "").trim());
    else paragraphs.push(line);
  }
  return { bullets: bullets.filter(Boolean), paragraphs: paragraphs.filter(Boolean) };
}

type LexicalNode = { type?: string; text?: string; children?: LexicalNode[] };

function lexicalBlocks(root: LexicalNode): TextBlocks {
  const bullets: string[] = [];
  const paragraphs: string[] = [];
  const inline = (node: LexicalNode): string => {
    if (node.type === "text") return node.text ?? "";
    if (node.type === "linebreak") return "\n";
    if (node.type === "list") return "";
    return (node.children ?? []).map(inline).join("");
  };
  const walk = (node: LexicalNode) => {
    if (node.type === "list") {
      for (const item of node.children ?? []) {
        const text = inline(item).replace(/\s+/g, " ").trim();
        if (text) bullets.push(text);
        for (const child of item.children ?? []) if (child.type === "list") walk(child);
      }
      return;
    }
    if (node.type === "paragraph" || node.type === "heading" || node.type === "quote") {
      for (const line of inline(node).split("\n")) {
        const text = line.replace(/\s+/g, " ").trim();
        if (text) paragraphs.push(text);
      }
      return;
    }
    for (const child of node.children ?? []) walk(child);
  };
  walk(root);
  return { bullets, paragraphs };
}

function htmlBlocks(html: string): TextBlocks {
  const bullets = [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)]
    .map((m) => stripTags(m[1]))
    .filter(Boolean);
  const rest = html
    .replace(/<(ul|ol)\b[\s\S]*?<\/\1>/gi, "\n")
    .replace(/<\/(?:p|div|h[1-6]|blockquote)>|<br\s*\/?>/gi, "\n");
  const paragraphs = rest
    .split("\n")
    .map(stripTags)
    .filter(Boolean);
  return { bullets, paragraphs };
}

/**
 * Splits a rich-text field into bullets and plain paragraphs. Accepts the
 * editor's serialized Lexical JSON, HTML, or plain text.
 */
export function richTextBlocks(value?: string | null): TextBlocks {
  const raw = value?.trim();
  if (!raw) return { bullets: [], paragraphs: [] };
  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as { root?: LexicalNode };
      if (parsed.root?.type === "root") return splitManualBullets(lexicalBlocks(parsed.root));
    } catch {
      // Not JSON; fall through to HTML or plain text.
    }
  }
  if (/<[a-z][\s\S]*>/i.test(raw)) return splitManualBullets(htmlBlocks(raw));
  return splitManualBullets({
    bullets: [],
    paragraphs: raw.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()),
  });
}

export function plainText(value?: string | null): string {
  const { bullets, paragraphs } = richTextBlocks(value);
  return [...paragraphs, ...bullets].join("\n");
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Splits prose into sentences, for descriptions written as paragraphs. */
export function sentences(paragraphs: string[]): string[] {
  return paragraphs
    .flatMap((p) => p.split(/(?<=[.!?])\s+(?=[A-Z0-9])/))
    .map((s) => s.trim())
    .filter((s) => wordCount(s) > 0);
}
