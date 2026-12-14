import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import type { Locale } from "../../site.config.ts";
import { passage } from "../bible/text.ts";
import { entryPath, href } from "../render/urls.ts";
import { renderMarkup, type MarkupContext } from "./markup.ts";
import { SECTION_GROUPS, SECTION_IDS, isSectionId, type SectionId } from "./sections.ts";

export const CONTENT_DIR = join(import.meta.dir, "../../content");

export interface Entry {
  id: string;
  file: string;
  section: SectionId;
  slug: string;
  title: string;
  deck: string;
  /** Main passage(s) the entry is about; shown as "Read …" with the full text. */
  passages: string[];
  /** The verse shown large at the top of the entry. */
  keyVerse: string;
  tags: string[];
  seeAlso: string[];
  order: number;
  /** Sub-heading within the section, for sections listed in SECTION_GROUPS. */
  group: string;
  sources: string[];
  html: string;
  /** seeAlso plus entries that link here, without duplicates. */
  related: Entry[];
}

export interface Page {
  slug: string;
  file: string;
  title: string;
  description: string;
  html: string;
}

export interface SiteContent {
  locale: Locale;
  entries: Entry[];
  byId: Map<string, Entry>;
  bySection: Map<SectionId, Entry[]>;
  tags: Map<string, Entry[]>;
  pages: Map<string, Page>;
  errors: string[];
}

interface Parsed {
  data: Record<string, unknown>;
  body: string;
}

export function parseFrontmatter(src: string, file: string): Parsed {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(src);
  if (!m) throw new Error(`${file}: missing frontmatter (--- … ---)`);
  let data: Record<string, unknown>;
  try {
    data = Bun.YAML.parse(m[1]!) as Record<string, unknown>;
  } catch (e) {
    throw new Error(`${file}: frontmatter ${(e as Error).message}`);
  }
  return { data: data ?? {}, body: m[2]!.replace(/\r\n/g, "\n") };
}

const KNOWN_KEYS = new Set([
  "title",
  "deck",
  "passage",
  "keyVerse",
  "tags",
  "seeAlso",
  "order",
  "group",
  "sources",
]);
const TAG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function list(v: unknown): string[] {
  if (v === undefined || v === null) return [];
  if (Array.isArray(v)) return v.map(String);
  return [String(v)];
}

const mdFiles = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith(".md"))
        .sort()
    : [];

export function loadContent(locale: Locale): SiteContent {
  const root = join(CONTENT_DIR, locale);
  const errors: string[] = [];
  const entries: Entry[] = [];
  const raws = new Map<Entry, string>();

  for (const section of readdirSync(root)) {
    if (section === "pages") continue;
    if (!isSectionId(section)) {
      errors.push(`content/${locale}/${section}: unknown section folder`);
      continue;
    }
    for (const f of mdFiles(join(root, section))) {
      const path = join(root, section, f);
      const file = relative(join(CONTENT_DIR, ".."), path).replace(/\\/g, "/");
      let parsed: Parsed;
      try {
        parsed = parseFrontmatter(readFileSync(path, "utf8"), file);
      } catch (e) {
        errors.push((e as Error).message);
        continue;
      }
      const { data, body } = parsed;
      for (const k of Object.keys(data))
        if (!KNOWN_KEYS.has(k)) errors.push(`${file}: unknown field "${k}"`);
      const slug = f.replace(/\.md$/, "");
      const entry: Entry = {
        id: `${section}/${slug}`,
        file,
        section,
        slug,
        title: String(data.title ?? ""),
        deck: String(data.deck ?? ""),
        passages: list(data.passage),
        keyVerse: typeof data.keyVerse === "string" ? data.keyVerse : "",
        tags: list(data.tags),
        seeAlso: list(data.seeAlso),
        order: typeof data.order === "number" ? data.order : 1000,
        group: typeof data.group === "string" ? data.group : "",
        sources: list(data.sources),
        html: "",
        related: [],
      };
      if (!entry.title) errors.push(`${file}: missing title`);
      if (!entry.deck) errors.push(`${file}: missing deck`);
      if (!entry.keyVerse) errors.push(`${file}: keyVerse must be a single reference`);
      const groups = SECTION_GROUPS[section];
      if (groups && !groups.includes(entry.group))
        errors.push(`${file}: group must be one of ${groups.join(", ")}`);
      if (!groups && entry.group) errors.push(`${file}: section "${section}" has no groups`);
      if (!TAG.test(slug)) errors.push(`${file}: file name must be lowercase-kebab-case`);
      for (const tag of entry.tags)
        if (!TAG.test(tag)) errors.push(`${file}: tag "${tag}" must be lowercase-kebab-case`);
      for (const ref of [...entry.passages, entry.keyVerse].filter(Boolean)) {
        try {
          passage(ref);
        } catch (e) {
          errors.push(`${file}: ${(e as Error).message}`);
        }
      }
      entries.push(entry);
      raws.set(entry, body);
    }
  }

  const byId = new Map(entries.map((e) => [e.id, e]));
  const links = new Map<Entry, Set<string>>();

  for (const entry of entries) {
    const ctx: MarkupContext = {
      file: entry.file,
      errors,
      links: new Set(),
      resolveLink: (id) => {
        const target = byId.get(id);
        return target ? { href: href(locale, entryPath(target.id)), title: target.title } : null;
      },
    };
    entry.html = renderMarkup(raws.get(entry)!, ctx);
    for (const id of entry.seeAlso)
      if (!byId.has(id)) errors.push(`${entry.file}: seeAlso "${id}" does not exist`);
    links.set(entry, new Set([...entry.seeAlso, ...ctx.links]));
  }

  // Related = own seeAlso first, then every entry that links here.
  for (const entry of entries) {
    const rel: Entry[] = entry.seeAlso.map((id) => byId.get(id)).filter((e): e is Entry => !!e);
    for (const other of entries) {
      if (other !== entry && links.get(other)!.has(entry.id) && !rel.includes(other))
        rel.push(other);
    }
    entry.related = rel.filter((e) => e !== entry);
  }

  const bySection = new Map<SectionId, Entry[]>(SECTION_IDS.map((s) => [s, []]));
  for (const e of entries) bySection.get(e.section)!.push(e);
  for (const list of bySection.values())
    list.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

  const tags = new Map<string, Entry[]>();
  for (const e of entries) for (const tag of e.tags) tags.set(tag, [...(tags.get(tag) ?? []), e]);
  for (const list of tags.values()) list.sort((a, b) => a.title.localeCompare(b.title));

  const pages = new Map<string, Page>();
  for (const f of mdFiles(join(root, "pages"))) {
    const path = join(root, "pages", f);
    const file = relative(join(CONTENT_DIR, ".."), path).replace(/\\/g, "/");
    try {
      const { data, body } = parseFrontmatter(readFileSync(path, "utf8"), file);
      const ctx: MarkupContext = {
        file,
        errors,
        links: new Set(),
        resolveLink: (id) => {
          const target = byId.get(id);
          return target ? { href: href(locale, entryPath(target.id)), title: target.title } : null;
        },
      };
      const slug = f.replace(/\.md$/, "");
      pages.set(slug, {
        slug,
        file,
        title: String(data.title ?? slug),
        description: String(data.description ?? ""),
        html: renderMarkup(body, ctx),
      });
    } catch (e) {
      errors.push((e as Error).message);
    }
  }

  return { locale, entries, byId, bySection, tags, pages, errors };
}
