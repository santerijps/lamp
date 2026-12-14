import { describe, expect, test } from "bun:test";
import { site } from "../site.config.ts";
import { loadContent } from "../src/content/load.ts";
import { renderMarkup, type MarkupContext } from "../src/content/markup.ts";
import { SECTION_IDS } from "../src/content/sections.ts";

const ctx = (): MarkupContext => ({
  file: "test.md",
  errors: [],
  links: new Set(),
  resolveLink: (id) => (id === "a/b" ? { href: "/a/b/", title: "B" } : null),
});

describe("markup", () => {
  test("renders verses from the WEBBE", () => {
    const c = ctx();
    const html = renderMarkup("{{verse John 11:35}}", c);
    expect(c.errors).toEqual([]);
    expect(html).toContain("Jesus wept.");
    expect(html).toContain("<figcaption>John 11:35</figcaption>");
  });

  test("marks Greek and Hebrew words with their language", () => {
    const c = ctx();
    const html = renderMarkup(
      "A {{word grc | λόγος | logos | word}} and\n\n{{word hbo | עֶבֶד | eved | servant | Isaiah 52:13}}",
      c,
    );
    expect(c.errors).toEqual([]);
    expect(html).toContain('<span lang="grc" class="orig">λόγος</span>');
    expect(html).toContain('lang="hbo" dir="rtl"');
    expect(html).toContain('class="word-card"');
  });

  test("reports misquotes, unknown links, languages and shortcodes", () => {
    const c = ctx();
    renderMarkup(
      "{{q John 11:35 | Jesus laughed}} [[nope/missing]] {{word xx | a | b | c}} {{verse Luke 99:1}}\n\n{{nonsense}}",
      c,
    );
    expect(c.errors.join("\n")).toContain('quote "Jesus laughed" not found');
    expect(c.errors.join("\n")).toContain("unknown entry [[nope/missing]]");
    expect(c.errors.join("\n")).toContain('unknown language "xx"');
    expect(c.errors.join("\n")).toContain("unrecognised shortcode {{nonsense}}");
  });

  test("resolves entry links and records them", () => {
    const c = ctx();
    const html = renderMarkup("See [[a/b]] and [[a/b|this]].", c);
    expect(html).toContain('<a href="/a/b/">B</a>');
    expect(html).toContain('<a href="/a/b/">this</a>');
    expect([...c.links]).toEqual(["a/b"]);
  });

  test("renders Fathers quotations with attribution", () => {
    const c = ctx();
    const html = renderMarkup(
      ":::father St Athanasius | On the Incarnation 54\nHe was made man.\n:::",
      c,
    );
    expect(html).toContain('<figure class="father">');
    expect(html).toContain("<cite>On the Incarnation 54</cite>");
  });
});

describe("content", () => {
  for (const locale of site.locales) {
    const c = loadContent(locale);

    test(`${locale}: has no content errors`, () => {
      expect(c.errors).toEqual([]);
    });

    test(`${locale}: every section has at least two entries`, () => {
      for (const id of SECTION_IDS) expect(c.bySection.get(id)!.length).toBeGreaterThanOrEqual(2);
    });

    test(`${locale}: every entry has a key verse and a tag`, () => {
      for (const e of c.entries) {
        expect(e.keyVerse, e.file).not.toBe("");
        expect(e.tags.length, e.file).toBeGreaterThan(0);
      }
    });

    test(`${locale}: has an About page`, () => {
      expect(c.pages.has("about")).toBe(true);
    });
  }
});
