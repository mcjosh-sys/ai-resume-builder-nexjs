import { beforeEach, describe, expect, mock, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

let signedIn = true;
let accessOk = true;
let providerCalls = 0;

mock.module("@/server/action", () => ({
  getUserId: async () => {
    if (!signedIn) throw Object.assign(new Error("Unauthorized"), { status: 401 });
    return "user_1";
  },
}));
mock.module("@/lib/subscription", () => ({
  checkAIAccess: async () => {
    if (!accessOk) throw new Error("upgrade required");
  },
  checkAIUsage: async () => {},
  incrementAIUsage: async () => {},
}));
mock.module("@/features/ai/providers/factory", () => ({
  getMultiProvider: () => ({
    generate: async () => {
      providerCalls++;
      return "<ul><li>One</li><li>Two</li></ul>";
    },
  }),
}));

const { runWithDom } = await import("@/lib/dom");
const { RichText } = await import("@/features/editor/components/templates/shared");
const { isHexColor } = await import("@/lib/validation");
const { convertToBullets } = await import("@/features/ai/actions/rewrite.action");

describe("RichText as the PDF route renders it", () => {
  const render = (html: string) =>
    runWithDom(() => renderToStaticMarkup(createElement(RichText, { html })));

  test("strips script, handlers and javascript: links from HTML descriptions", () => {
    const out = render(
      `<ul><li onclick="x()">Led <b>team</b></li></ul><script>alert(1)</script><a href="javascript:alert(1)">l</a><img src=x onerror=alert(1)>`,
    );
    expect(out).toContain("<ul><li>Led <b>team</b></li></ul>");
    expect(out).not.toMatch(/script|onclick|onerror|javascript:|<img/i);
  });

  test("Lexical JSON descriptions still render with formatting", () => {
    const text = { type: "text", version: 1, text: "Shipped <img src=x onerror=alert(1)>", format: 1, detail: 0, mode: "normal", style: "" };
    const paragraph = { type: "paragraph", version: 1, direction: "ltr", format: "", indent: 0, textFormat: 0, textStyle: "", children: [text] };
    const state = JSON.stringify({ root: { type: "root", version: 1, direction: "ltr", format: "", indent: 0, children: [paragraph] } });
    const out = render(state);
    expect(out).toContain("<b><strong");
    expect(out).toContain("Shipped &lt;img src=x onerror=alert(1)&gt;");
    expect(out).not.toMatch(/<img/i);
  });
});

describe("isHexColor", () => {
  test("accepts colour picker values and rejects CSS injection", () => {
    for (const ok of ["#fff", "#FFFF", "#1a2b3c", "#1a2b3c80"]) expect(isHexColor(ok)).toBe(true);
    for (const bad of ["default", "", "red", "#12345", "#ggg", "#fff;}body{display:none", "#fff</style><script>alert(1)</script>", " #fff", "#fff\n"]) {
      expect(isHexColor(bad)).toBe(false);
    }
  });
});

describe("convertToBullets", () => {
  beforeEach(() => {
    signedIn = true;
    accessOk = true;
    providerCalls = 0;
  });

  test("signed out: rejected before any AI call", async () => {
    signedIn = false;
    await expect(convertToBullets("text")).rejects.toThrow("Unauthorized");
    expect(providerCalls).toBe(0);
  });

  test("no access: rejected before any AI call", async () => {
    accessOk = false;
    await expect(convertToBullets("text")).rejects.toThrow("upgrade");
    expect(providerCalls).toBe(0);
  });

  test("too long or not a string: 400 with no AI call", async () => {
    await expect(convertToBullets("x".repeat(50_001))).rejects.toThrow("too long");
    await expect(convertToBullets(42 as unknown as string)).rejects.toThrow("Invalid description");
    expect(providerCalls).toBe(0);
  });

  test("signed in with access: converts", async () => {
    expect(await convertToBullets("One. Two.")).toContain("<li>One</li>");
    expect(providerCalls).toBe(1);
  });
});
