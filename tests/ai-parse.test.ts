import { describe, expect, test } from "bun:test";
import { parseAIHTML, parseAIJSON } from "@/lib/utils/ai.util";

describe("parseAIJSON", () => {
  test("plain JSON", () => {
    expect(parseAIJSON(`{"a":1}`)).toEqual({ a: 1 });
    expect(parseAIJSON(`[1,2]`)).toEqual([1, 2]);
  });

  test("a fenced code block", () => {
    expect(parseAIJSON("Here you go:\n```json\n{\"a\": [1, 2]}\n```\nDone.")).toEqual({ a: [1, 2] });
    expect(parseAIJSON("```\n[{\"x\": \"y\"}]\n```")).toEqual([{ x: "y" }]);
  });

  test("prose around the JSON", () => {
    expect(parseAIJSON(`Sure! {"title": "Engineer"} Hope that helps.`)).toEqual({ title: "Engineer" });
    expect(parseAIJSON(`Suggestions: [{"id": 1}, {"id": 2}] end`)).toEqual([{ id: 1 }, { id: 2 }]);
  });

  test("an object that holds an array is read as the object", () => {
    expect(parseAIJSON(`Result {"items": [1, 2]} ok`)).toEqual({ items: [1, 2] });
  });

  test("no JSON at all throws", () => {
    expect(() => parseAIJSON("Sorry, I can't help with that.")).toThrow();
    expect(() => parseAIJSON("")).toThrow();
  });
});

describe("parseAIHTML", () => {
  test("takes the list out of a fenced reply", () => {
    expect(parseAIHTML("```html\n<ul>\n  <li>One</li>\n  <li>Two</li>\n</ul>\n```")).toBe(
      "<ul> <li>One</li> <li>Two</li></ul>",
    );
  });

  test("loose list items are wrapped in a list", () => {
    expect(parseAIHTML("Here:\n<li>One</li>\n<li>Two</li>")).toBe("<ul><li>One</li><li>Two</li></ul>");
  });

  test("plain text becomes one escaped bullet", () => {
    expect(parseAIHTML("Cut costs <30% & more>")).toBe("<ul><li>Cut costs &lt;30% &amp; more&gt;</li></ul>");
  });

  test("empty stays empty", () => {
    expect(parseAIHTML("")).toBe("");
  });
});
