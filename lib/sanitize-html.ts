/**
 * Cleans rich text before it's rendered as HTML: descriptions saved as HTML,
 * text the AI wrote (which can echo a pasted job description), and what the
 * Lexical editor exports.
 *
 * Only plain formatting survives: paragraphs, line breaks, bold, italic,
 * underline, strikethrough, lists, headings and http(s)/mailto/tel links,
 * plus a few layout styles. Scripts, event handlers, embeds, forms, images,
 * SVG and MathML are removed along with everything inside them. Any other tag
 * is unwrapped, so its text stays.
 *
 * It needs a DOM: the browser's, or the one `runWithDom` sets up for the PDF
 * route. The HTML is parsed inside a <template>, where nothing runs or loads.
 * Without a DOM it returns the text with the tags stripped and escaped.
 */

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

const ALLOWED_TAGS = new Set([
  "p", "br", "div", "span",
  "strong", "b", "em", "i", "u", "s", "strike", "del", "ins",
  "sub", "sup", "small", "mark", "code",
  "ul", "ol", "li",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "blockquote", "hr", "a",
]);

/** Removed with everything inside them. */
const DROPPED_TAGS = new Set([
  "script", "style", "template", "noscript", "noembed", "noframes",
  "iframe", "frame", "frameset", "object", "embed", "applet", "portal",
  "svg", "math", "title", "textarea", "select", "option", "xmp", "plaintext",
  "head", "meta", "link", "base", "form", "input", "button",
  "img", "picture", "source", "video", "audio", "track", "canvas", "map", "area",
]);

const TAG_ATTRIBUTES: Record<string, Set<string>> = {
  a: new Set(["href", "title"]),
  ol: new Set(["start", "type"]),
  li: new Set(["value"]),
};

/** Layout styles the editor writes. None of them can load anything. */
const ALLOWED_STYLES = new Set([
  "text-align",
  "padding-inline-start",
  "margin-inline-start",
  "white-space",
  "font-weight",
  "font-style",
  "text-decoration",
  "color",
  "background-color",
  "font-size",
]);

const LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

function safeHref(value: string): string | null {
  // Browsers ignore whitespace and control characters inside the scheme.
  const href = value.replace(/[\u0000- \u007f]+/g, "");
  try {
    return LINK_PROTOCOLS.has(new URL(href).protocol.toLowerCase()) ? href : null;
  } catch {
    return null; // Relative links have nothing to resolve against here.
  }
}

function safeStyle(value: string): string | null {
  const kept: string[] = [];
  for (const declaration of value.split(";")) {
    const colon = declaration.indexOf(":");
    if (colon < 0) continue;
    const property = declaration.slice(0, colon).trim().toLowerCase();
    const propertyValue = declaration.slice(colon + 1).trim();
    if (!ALLOWED_STYLES.has(property)) continue;
    // Keywords, lengths, numbers and colours only: no url(), escapes or quotes.
    if (!/^[#%(),.\w\s-]+$/.test(propertyValue)) continue;
    if (/url|expression|image|var\(/i.test(propertyValue)) continue;
    kept.push(`${property}: ${propertyValue}`);
  }
  return kept.length ? kept.join("; ") : null;
}

function cleanAttributes(element: Element, tag: string) {
  const allowed = TAG_ATTRIBUTES[tag];
  for (const { name, value } of Array.from(element.attributes)) {
    let kept: string | null = null;
    if (name === "dir") kept = /^(ltr|rtl|auto)$/i.test(value) ? value : null;
    else if (name === "style") kept = safeStyle(value);
    else if (allowed?.has(name)) {
      if (name === "href") kept = safeHref(value);
      else if (name === "start" || name === "value") kept = /^-?\d{1,6}$/.test(value) ? value : null;
      else if (name === "type") kept = /^[1aAiI]$/.test(value) ? value : null;
      else kept = value;
    }
    if (kept === null) element.removeAttribute(name);
    else if (kept !== value) element.setAttribute(name, kept);
  }
  if (tag === "a" && element.hasAttribute("href")) {
    element.setAttribute("rel", "noopener noreferrer nofollow");
    element.setAttribute("target", "_blank");
  }
}

function cleanChildren(parent: Node) {
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === TEXT_NODE) continue;
    if (node.nodeType !== ELEMENT_NODE) {
      node.parentNode?.removeChild(node); // comments, CDATA, processing instructions
      continue;
    }
    const element = node as Element;
    const tag = element.localName.toLowerCase();
    if (DROPPED_TAGS.has(tag)) {
      element.parentNode?.removeChild(element);
      continue;
    }
    cleanChildren(element);
    if (!ALLOWED_TAGS.has(tag)) {
      // Unwrap: keep the (already cleaned) children, drop the tag.
      while (element.firstChild) element.parentNode?.insertBefore(element.firstChild, element);
      element.parentNode?.removeChild(element);
      continue;
    }
    cleanAttributes(element, tag);
  }
}

function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function sanitizeRichHtml(html: string): string {
  if (!html) return "";
  if (typeof document === "undefined") {
    return escapeText(html.replace(/<[^>]*>?/g, ""));
  }
  const template = document.createElement("template");
  template.innerHTML = html;
  // Browsers parse into template.content. linkedom (the server DOM) keeps the
  // nodes on the template itself and hands out a copy as `content`.
  const root = template.childNodes.length ? template : template.content;
  cleanChildren(root);
  return template.innerHTML;
}
