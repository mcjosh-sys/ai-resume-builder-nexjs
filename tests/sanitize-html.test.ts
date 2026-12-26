import { describe, expect, test } from "bun:test";
import { runWithDom } from "@/lib/dom";
import { sanitizeRichHtml } from "@/lib/sanitize-html";

/** [name, input, check(output)]: check returns true, or the output to show on failure. */
type Case = [string, string, (out: string) => boolean | string];

/** No tag, attribute, URL or CSS that can run script or load anything. */
const noActive = (out: string) =>
  !/<\s*(script|style|iframe|object|embed|svg|math|img|form|input|button|meta|link|base|template|noscript|textarea|video|audio|frame)/i.test(out) &&
  !/\son[a-z]+\s*=/i.test(out) &&
  !/javascript:|vbscript:|data:text/i.test(out) &&
  !/url\s*\(/i.test(out);

const cases: Case[] = [
  ["script tag removed with content", `<p>a</p><script>alert(1)</script>`, (o) => o === "<p>a</p>" || o],
  ["onerror img removed", `<img src=x onerror=alert(1)>hi`, (o) => o === "hi" || o],
  ["event handler attr removed", `<p onclick="alert(1)" onmouseover=alert(2)>x</p>`, (o) => o === "<p>x</p>" || o],
  ["javascript: href dropped", `<a href="javascript:alert(1)">x</a>`, (o) => (noActive(o) && !/href/.test(o)) || o],
  ["obfuscated javascript: href", `<a href="  jav&#x09;ascript:alert(1)">x</a><a href="JaVaScRiPt:alert(1)">y</a><a href="java\u0000script:alert(1)">z</a>`, (o) => (noActive(o) && !/href/.test(o)) || o],
  ["data: href dropped", `<a href="data:text/html,<script>alert(1)</script>">x</a>`, (o) => (noActive(o) && !/href/.test(o)) || o],
  ["https link kept with rel", `<a href="https://example.com/a?b=1">x</a>`, (o) => (/href="https:\/\/example\.com\/a\?b=1"/.test(o) && /rel="noopener noreferrer nofollow"/.test(o)) || o],
  ["mailto kept", `<a href="mailto:a@b.co">m</a>`, (o) => /href="mailto:a@b.co"/.test(o) || o],
  ["relative href dropped", `<a href="/admin">x</a>`, (o) => !/href/.test(o) || o],
  ["svg onload removed", `<svg onload=alert(1)><circle/></svg>ok`, (o) => o === "ok" || o],
  ["svg/math mXSS classic", `<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>`, (o) => noActive(o) || o],
  ["noscript mXSS", `<noscript><p title="</noscript><img src=x onerror=alert(1)>">`, (o) => noActive(o) || o],
  ["style mXSS", `<svg></p><style><a id="</style><img src=1 onerror=alert(1)>">`, (o) => noActive(o) || o],
  ["iframe srcdoc removed", `<iframe srcdoc="<script>alert(1)</script>"></iframe>x`, (o) => o === "x" || o],
  ["form/button removed", `<form action="https://evil"><button formaction="javascript:alert(1)">b</button></form>t`, (o) => o === "t" || o],
  ["style url dropped", `<p style="background:url(https://evil/x); color: red">x</p>`, (o) => (o.includes("color: red") && noActive(o)) || o],
  ["style expression dropped", `<p style="color: expression(alert(1)); text-align: center">x</p>`, (o) => (o.includes("text-align: center") && !/expression/.test(o)) || o],
  ["style escape dropped", `<p style="color: \\75 rl(x)">x</p>`, (o) => !/style/.test(o) || o],
  ["unknown tags unwrapped, text kept", `<custom-el>keep <blink>me</blink></custom-el>`, (o) => o === "keep me" || o],
  ["comments removed", `a<!-- <script>alert(1)</script> -->b`, (o) => o === "ab" || o],
  ["meta refresh removed", `<meta http-equiv="refresh" content="0;url=javascript:alert(1)">x`, (o) => o === "x" || o],
  ["base href removed", `<base href="javascript:alert(1)//">x`, (o) => o === "x" || o],
  ["text escaped", `1 &lt; 2 &amp; <b>3 &gt; 2</b>`, (o) => o === "1 &lt; 2 &amp; <b>3 &gt; 2</b>" || o],
  ["ol start/li value kept, junk dropped", `<ol start="3" type="a" reversed onclick="x"><li value="3">t</li><li value="x">u</li></ol>`, (o) => o === `<ol start="3" type="a"><li value="3">t</li><li>u</li></ol>` || o],
  ["class/id dropped", `<p class="x" id="y" data-a="1">t</p>`, (o) => o === "<p>t</p>" || o],
  ["dir kept, bad dir dropped", `<p dir="rtl">a</p><p dir="evil">b</p>`, (o) => o === `<p dir="rtl">a</p><p>b</p>` || o],
  ["AI bullets kept", `<ul><li>Led <strong>migration</strong> to Postgres</li><li>Cut costs 30%</li></ul>`, (o) => o === `<ul><li>Led <strong>migration</strong> to Postgres</li><li>Cut costs 30%</li></ul>` || o],
  ["Lexical export kept", `<p dir="ltr" style="padding-inline-start:40px;text-align:center"><b><strong style="white-space:pre-wrap">Bold</strong></b><i><em style="white-space:pre-wrap"> italic</em></i><u><span style="white-space:pre-wrap"> under</span></u><s><span style="white-space:pre-wrap"> strike</span></s><span style="color:red;font-size:20px;white-space:pre-wrap"> colored</span></p><ul><li dir="ltr"><a dir="ltr" rel="noreferrer" href="https://example.com"><span style="white-space:pre-wrap">link</span></a></li></ul><ol start="3"><li dir="ltr"><span style="white-space:pre-wrap">three</span></li></ol>`,
    (o) => (o.includes(`style="padding-inline-start: 40px; text-align: center"`) && o.includes("<b><strong") && o.includes("<u><span") && o.includes("<s><span") && o.includes("color: red; font-size: 20px") && o.includes(`href="https://example.com"`) && o.includes(`<ol start="3">`)) || o],
  ["empty", ``, (o) => o === "" || o],
];

// The PDF route renders under linkedom; the browser editor uses the real DOM.
describe("sanitizeRichHtml under linkedom (server, PDF route)", () => {
  for (const [name, input, check] of cases) {
    test(name, () => {
      expect(check(runWithDom(() => sanitizeRichHtml(input)))).toBe(true);
    });
  }
});

describe("sanitizeRichHtml without a DOM", () => {
  test("strips tags and escapes the text", () => {
    expect(
      sanitizeRichHtml(`<p>a & b</p><script>alert(1)</script><img src=x onerror=alert(1)>`),
    ).toBe("a &amp; balert(1)");
  });
});
