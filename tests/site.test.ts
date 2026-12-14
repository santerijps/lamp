/**
 * Builds the site into a temporary folder and checks every page for broken links and
 * common accessibility failures (WCAG 2.2: 1.3.1, 2.4.1, 2.4.2, 2.4.4, 3.1.1, 3.1.2, 4.1.2).
 */
import { beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { site } from "../site.config.ts";
import { build } from "../src/build.ts";

interface PageInfo {
  file: string;
  lang: string | null;
  title: string;
  headings: number[];
  ids: string[];
  links: { href: string; text: string }[];
  images: (string | null)[];
  buttons: string[];
  unmarkedScript: string[];
}

const out = mkdtempSync(join(tmpdir(), "lamp-test-"));
const pages: PageInfo[] = [];

const GREEK = /[Ͱ-Ͽἀ-῿]/;
const HEBREW = /[֐-׿]/;

async function inspect(file: string): Promise<PageInfo> {
  const info: PageInfo = {
    file: relative(out, file).replace(/\\/g, "/"),
    lang: null,
    title: "",
    headings: [],
    ids: [],
    links: [],
    images: [],
    buttons: [],
    unmarkedScript: [],
  };
  const langStack: string[] = [];
  let currentLink: { href: string; text: string } | null = null;
  let currentButton: { text: string } | null = null;
  let inTitle = false;

  await new HTMLRewriter()
    .on("html", { element: (el) => void (info.lang = el.getAttribute("lang")) })
    .on("title", {
      element: (el) => {
        inTitle = true;
        el.onEndTag(() => void (inTitle = false));
      },
    })
    .on("h1, h2, h3, h4, h5, h6", {
      element: (el) => void info.headings.push(Number(el.tagName[1])),
    })
    .on("[id]", { element: (el) => void info.ids.push(el.getAttribute("id")!) })
    .on("img", { element: (el) => void info.images.push(el.getAttribute("alt")) })
    .on("a[href]", {
      element: (el) => {
        const link = { href: el.getAttribute("href")!, text: el.getAttribute("aria-label") ?? "" };
        info.links.push(link);
        currentLink = link;
        el.onEndTag(() => void (currentLink = null));
      },
    })
    .on("button", {
      element: (el) => {
        const b = { text: el.getAttribute("aria-label") ?? "" };
        currentButton = b;
        el.onEndTag(() => {
          info.buttons.push(b.text.trim());
          currentButton = null;
        });
      },
    })
    .on("[lang]", {
      element: (el) => {
        if (el.tagName === "html") return;
        langStack.push(el.getAttribute("lang")!);
        el.onEndTag(() => void langStack.pop());
      },
    })
    .on("body *", {
      text: (t) => {
        const s = t.text;
        if (currentLink) currentLink.text += s;
        if (currentButton) currentButton.text += s;
        const lang = langStack.at(-1) ?? "";
        if (GREEK.test(s) && !lang.startsWith("grc")) info.unmarkedScript.push(s.trim());
        if (HEBREW.test(s) && !/^(hbo|arc)/.test(lang)) info.unmarkedScript.push(s.trim());
      },
    })
    .on("title", { text: (t) => void (inTitle && (info.title += t.text)) })
    .transform(new Response(readFileSync(file, "utf8")))
    .text();

  return info;
}

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return name.endsWith(".html") ? [p] : [];
  });
}

function resolve(href: string): string | null {
  const path = href.split(/[?#]/)[0]!;
  if (!path.startsWith(site.basePath)) return null;
  const rel = path.slice(site.basePath.length);
  const file = join(out, rel);
  if (existsSync(file) && statSync(file).isFile()) return file;
  if (existsSync(join(file, "index.html"))) return join(file, "index.html");
  return null;
}

beforeAll(async () => {
  const { errors } = build(out);
  expect(errors).toEqual([]);
  for (const f of htmlFiles(out)) pages.push(await inspect(f));
});

describe("built site", () => {
  test("produced pages", () => {
    expect(pages.length).toBeGreaterThan(50);
  });

  test("every page declares its language (3.1.1)", () => {
    for (const p of pages) expect(p.lang, p.file).toBe("en");
  });

  test("every page has a unique, descriptive title (2.4.2)", () => {
    const titles = pages.map((p) => p.title.trim());
    for (const p of pages) expect(p.title.trim().length, p.file).toBeGreaterThan(3);
    expect(new Set(titles).size).toBe(titles.length);
  });

  test("every page has exactly one h1 and no skipped heading levels (1.3.1)", () => {
    for (const p of pages) {
      expect(p.headings.filter((h) => h === 1).length, p.file).toBe(1);
      expect(p.headings[0], p.file).toBe(1);
      for (let i = 1; i < p.headings.length; i++) {
        expect(p.headings[i]! - p.headings[i - 1]!, `${p.file} heading ${i}`).toBeLessThanOrEqual(
          1,
        );
      }
    }
  });

  test("ids are unique and the skip link has a target (2.4.1, 4.1.1)", () => {
    for (const p of pages) {
      expect(new Set(p.ids).size, p.file).toBe(p.ids.length);
      expect(p.ids, p.file).toContain("main");
      expect(p.links[0]?.href, p.file).toBe("#main");
    }
  });

  test("every link and button has an accessible name (2.4.4, 4.1.2)", () => {
    for (const p of pages) {
      for (const l of p.links)
        expect(l.text.trim().length, `${p.file} → ${l.href}`).toBeGreaterThan(0);
      for (const b of p.buttons) expect(b.length, p.file).toBeGreaterThan(0);
    }
  });

  test("images have alt text (1.1.1)", () => {
    for (const p of pages) for (const alt of p.images) expect(alt, p.file).not.toBeNull();
  });

  test("Greek and Hebrew text is marked with its language (3.1.2)", () => {
    for (const p of pages) expect(p.unmarkedScript, p.file).toEqual([]);
  });

  test("every internal link resolves", () => {
    const broken: string[] = [];
    for (const p of pages) {
      for (const { href } of p.links) {
        if (href.startsWith("#")) {
          if (!p.ids.includes(href.slice(1))) broken.push(`${p.file} → ${href}`);
          continue;
        }
        if (/^(https?:|mailto:)/.test(href)) continue;
        if (!resolve(href)) broken.push(`${p.file} → ${href}`);
      }
    }
    expect(broken).toEqual([]);
  });

  test("entries show one key verse at the top and no Key verses list", () => {
    const read = (p: string) => readFileSync(join(out, p, "index.html"), "utf8");
    for (const page of ["parables/the-prodigal-son", "miracles/the-raising-of-lazarus"]) {
      const html = read(page);
      expect(html.match(/class="feature"/g), page).toHaveLength(1);
      expect(html, page).not.toContain("Key verses");
    }
  });

  test("ships fonts, styles, script and 404 page", () => {
    for (const f of [
      "assets/site.css",
      "assets/site.js",
      "assets/icon.svg",
      "404.html",
      ".nojekyll",
    ]) {
      expect(existsSync(join(out, f)), f).toBe(true);
    }
    const css = readFileSync(join(out, "assets/site.css"), "utf8");
    for (const m of css.matchAll(/url\((fonts\/[^)]+)\)/g))
      expect(existsSync(join(out, "assets", m[1]!)), m[1]).toBe(true);
    expect(css).toContain("greek-ext");
    expect(css).toContain("hebrew");
  });
});
