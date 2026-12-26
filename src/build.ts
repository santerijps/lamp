import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { site, type Locale } from "../site.config.ts";
import { loadContent, type SiteContent } from "./content/load.ts";
import { SECTION_IDS } from "./content/sections.ts";
import { t } from "./i18n/index.ts";
import { layout } from "./render/layout.ts";
import type { Raw } from "./render/html.ts";
import {
  browsePage,
  entryPage,
  homePage,
  notFoundPage,
  sectionPage,
  staticPage,
  tagPage,
  tagsPage,
} from "./render/pages.ts";
import { entryData, homeData, llmsTxt } from "./render/seo.ts";
import { entryPath, href, localePrefix, sectionPath, tagPath } from "./render/urls.ts";
import { DARK, LIGHT, paletteCss } from "./theme.ts";

const ROOT = join(import.meta.dir, "..");
export const DIST = join(ROOT, "dist");

/** Font subsets to ship. Greek and Hebrew are needed for the linguistics notes. */
const FONT_SOURCES = [
  {
    css: "node_modules/@fontsource-variable/eb-garamond/wght.css",
    subsets: ["latin", "latin-ext", "greek", "greek-ext"],
  },
  {
    css: "node_modules/@fontsource-variable/eb-garamond/wght-italic.css",
    subsets: ["latin", "latin-ext", "greek", "greek-ext"],
  },
  { css: "node_modules/@fontsource/noto-serif-hebrew/hebrew-400.css", subsets: ["hebrew"] },
];

function fontFaces(out: string): string {
  const faces: string[] = [];
  for (const src of FONT_SOURCES) {
    const css = readFileSync(join(ROOT, src.css), "utf8");
    const dir = dirname(join(ROOT, src.css));
    for (const block of css.split(/(?=\/\* )/)) {
      const name = /^\/\* ([^ ]+) \*\//.exec(block)?.[1];
      if (!name || !src.subsets.some((s) => name.includes(`-${s}-`))) continue;
      const face = block.replace(/url\(\.\/files\/([^)]+)\)/g, (_, file: string) => {
        copyFileSync(join(dir, "files", file), join(out, "assets/fonts", file));
        return `url(fonts/${file})`;
      });
      faces.push(face.trim());
    }
  }
  return faces.join("\n");
}

function buildCss(out: string): string {
  const css = [
    fontFaces(out),
    `:root { ${paletteCss(LIGHT)} }`,
    `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ${paletteCss(DARK)} } }`,
    `:root[data-theme="dark"] { ${paletteCss(DARK)} }`,
    readFileSync(join(ROOT, "styles/site.css"), "utf8"),
  ].join("\n\n");
  writeFileSync(join(out, "assets/site.css"), css);
  return Bun.hash(css).toString(36).slice(0, 8);
}

function write(out: string, path: string, content: string) {
  const file = join(out, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

export interface BuildResult {
  errors: string[];
  pages: string[];
}

export function build(out = DIST): BuildResult {
  // Empty the folder rather than deleting it: on Windows a running dev server keeps it locked.
  if (existsSync(out)) {
    for (const name of readdirSync(out)) {
      rmSync(join(out, name), { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    }
  }
  mkdirSync(join(out, "assets/fonts"), { recursive: true });

  const cssVersion = buildCss(out);
  copyFileSync(join(ROOT, "src/client/site.js"), join(out, "assets/site.js"));
  copyFileSync(join(ROOT, "src/client/icon.svg"), join(out, "assets/icon.svg"));
  writeFileSync(join(out, ".nojekyll"), "");

  const errors: string[] = [];
  const pages: string[] = [];

  for (const locale of site.locales as readonly Locale[]) {
    const c: SiteContent = loadContent(locale);
    errors.push(...c.errors);
    const s = t(locale);
    const prefix = localePrefix(locale);
    const page = (path: string, body: Raw, title?: string, description?: string, data?: object) => {
      write(
        out,
        `${prefix}${path}index.html`,
        layout({ locale, path, body, title, description, data, cssVersion }),
      );
      pages.push(href(locale, path));
    };

    try {
      page("", homePage(c), undefined, undefined, homeData(locale));
      page("browse/", browsePage(c), s.browse.title, s.browse.intro);
      page("tags/", tagsPage(c), s.tags.title, s.tags.intro);
      for (const id of SECTION_IDS)
        page(sectionPath(id), sectionPage(c, id), s.sections[id].title, s.sections[id].description);
      for (const [tag, entries] of c.tags)
        page(
          tagPath(tag),
          tagPage(c, tag),
          s.tags.tagged(tag),
          s.tags.description(
            tag,
            entries.map((e) => e.title),
          ),
        );
      for (const e of c.entries)
        page(entryPath(e.id), entryPage(c, e), e.title, e.deck, entryData(locale, e));
      for (const p of c.pages.values()) page(`${p.slug}/`, staticPage(p), p.title, p.description);
      write(
        out,
        `${prefix}404.html`,
        layout({
          locale,
          path: "404.html",
          body: notFoundPage(locale),
          title: s.notFound.title,
          noindex: true,
          cssVersion,
        }),
      );
      if (site.url) write(out, `${prefix}llms.txt`, llmsTxt(c));
    } catch (e) {
      errors.push((e as Error).message);
    }
  }

  if (site.url) {
    const urls = pages.map((p) => `<url><loc>${site.url}${p}</loc></url>`).join("");
    write(
      out,
      "sitemap.xml",
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`,
    );
    write(
      out,
      "robots.txt",
      `User-agent: *\nAllow: /\nSitemap: ${site.url}${site.basePath}sitemap.xml\n`,
    );
  }

  return { errors, pages };
}

if (import.meta.main) {
  const started = performance.now();
  const { errors, pages } = build();
  if (errors.length) {
    console.error(`\n${errors.length} content error(s):\n`);
    for (const e of errors) console.error(`  • ${e}`);
    process.exit(1);
  }
  console.log(
    `Built ${pages.length} pages to dist/ in ${Math.round(performance.now() - started)} ms (base path ${site.basePath}).`,
  );
}
