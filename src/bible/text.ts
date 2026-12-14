import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseRef, formatRef, type Ref } from "./refs.ts";

/** Where the translators start a new block: prose paragraph, poetry line, or new stanza. */
export type BlockKind = "p" | "q" | "s";

export interface Verse {
  chapter: number;
  verse: number;
  text: string;
  /** Set when a paragraph, poetry line or stanza begins at this verse (data/webbe/paragraphs.txt). */
  block?: BlockKind;
}

export interface Passage {
  ref: Ref;
  label: string;
  verses: Verse[];
}

const DATA = join(import.meta.dir, "../../data/webbe/eng-webbe_vpl.txt");
const PARAGRAPHS = join(import.meta.dir, "../../data/webbe/paragraphs.txt");

let cache: Map<string, Verse[]> | null = null;

/** Loads the World English Bible British Edition, grouped by book code. */
export function bible(): Map<string, Verse[]> {
  if (cache) return cache;
  cache = new Map();
  const raw = readFileSync(DATA, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const m = /^(\w{3}) (\d+):(\d+) (.*)$/.exec(line);
    if (!m) continue;
    const [, code = "", c, v, text = ""] = m;
    let list = cache.get(code);
    if (!list) cache.set(code, (list = []));
    list.push({ chapter: Number(c), verse: Number(v), text: text.trim() });
  }
  if (existsSync(PARAGRAPHS)) {
    const starts = new Map<string, BlockKind>();
    for (const line of readFileSync(PARAGRAPHS, "utf8").split(/\r?\n/)) {
      const [code, cv, kind] = line.split(" ");
      if (code && cv && kind) starts.set(`${code} ${cv}`, kind as BlockKind);
    }
    for (const [code, list] of cache) {
      for (const v of list) {
        const kind = starts.get(`${code} ${v.chapter}:${v.verse}`);
        if (kind) v.block = kind;
      }
    }
  }
  return cache;
}

export interface Block {
  kind: "prose" | "poetry";
  verses: Verse[];
}

/**
 * Groups a passage into the translators' paragraphs. Prose verses join one paragraph until the
 * next paragraph start; poetry verses each start a line, and a stanza break starts a new block.
 */
export function blocks(verses: Verse[]): Block[] {
  const out: Block[] = [];
  for (const v of verses) {
    const kind = v.block === "q" || v.block === "s" ? "poetry" : "prose";
    const last = out.at(-1);
    const startsNew =
      !last || v.block === "p" || v.block === "s" || (v.block === "q" && last.kind !== "poetry");
    if (startsNew) out.push({ kind, verses: [v] });
    else last.verses.push(v);
  }
  return out;
}

const key = (c: number, v: number) => c * 1000 + v;

/** Returns the verses of a reference. Throws if the reference names verses that do not exist. */
export function passage(input: string | Ref): Passage {
  const ref = typeof input === "string" ? parseRef(input) : input;
  const all = bible().get(ref.book.code) ?? [];
  const from = key(ref.start.chapter, ref.start.verse ?? 0);
  const to = key(ref.end.chapter, ref.end.verse ?? 999);
  const verses = all.filter(
    (x) => key(x.chapter, x.verse) >= from && key(x.chapter, x.verse) <= to,
  );
  const label = formatRef(ref);
  if (verses.length === 0) throw new Error(`No verses found for "${label}"`);
  const exists = (c: number, v: number | null) =>
    v === null
      ? all.some((x) => x.chapter === c)
      : all.some((x) => x.chapter === c && x.verse === v);
  if (!exists(ref.start.chapter, ref.start.verse) || !exists(ref.end.chapter, ref.end.verse)) {
    throw new Error(`Reference "${label}" points past the end of the chapter or book`);
  }
  return { ref, label, verses };
}

/** The passage as one string, verses joined by spaces. */
export function passageText(input: string | Ref): string {
  return passage(input)
    .verses.map((v) => v.text)
    .join(" ");
}

/**
 * Text for a quoted excerpt. A verse can open or close a speech that starts or ends in another
 * verse, leaving an unmatched “ or ”. When the excerpt is shown on its own, that dangling outer
 * mark is dropped, as is usual when quoting. The words themselves are never changed.
 */
export function excerptText(input: string | Ref): string {
  let text = passageText(input);
  const opens = (text.match(/“/g) ?? []).length;
  const closes = (text.match(/”/g) ?? []).length;
  if (opens > closes && text.startsWith("“")) text = text.slice(1);
  else if (closes > opens && text.endsWith("”")) text = text.slice(0, -1);
  return text;
}

/** Normalises quote marks and spacing so phrase checks ignore typographic differences. */
export function normalise(s: string): string {
  return s.replace(/[“”"]/g, '"').replace(/[‘’']/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
}
