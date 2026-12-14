/**
 * Generates data/webbe/paragraphs.txt from the WEBBE USFM edition (eBible.org, eng-webbe_usfm.zip).
 * The verse text itself comes from the verse-per-line file; this only records where the
 * translators' paragraphs, poetry lines and stanza breaks begin.
 *
 *   bun run scripts/paragraphs.ts <folder with the extracted .usfm files>
 *
 * Output lines: "<BOOK> <chapter>:<verse> <kind>", where kind is
 *   p  a prose paragraph starts at this verse
 *   q  a poetry line starts at this verse (same stanza)
 *   s  a poetry line starts at this verse and begins a new stanza
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bible } from "../src/bible/text.ts";

const dir = process.argv[2];
if (!dir) {
  console.error("Usage: bun run scripts/paragraphs.ts <usfm folder>");
  process.exit(1);
}

const PROSE = new Set(["p", "m", "pi1", "mi", "li1", "cls", "pc", "d"]);

const files = readdirSync(dir)
  .filter((f) => f.endsWith(".usfm"))
  .sort()
  .filter((f) => !/^\d+-(FRT|GLO)/.test(f));
const codes = [...bible().keys()];
if (files.length !== codes.length)
  throw new Error(`${files.length} USFM books, ${codes.length} in the verse file`);

const out: string[] = [];
let checked = 0;

files.forEach((file, i) => {
  const code = codes[i]!;
  const verses = new Set(
    bible()
      .get(code)!
      .map((v) => `${v.chapter}:${v.verse}`),
  );
  const seen = new Set<string>();
  let chapter = 0;
  // Pending block marker: set by a paragraph/poetry marker, consumed by the next verse.
  let pending: "p" | "q" | "s" | null = null;
  let stanza = true;
  let inVerse = false;

  const tokens = readFileSync(join(dir, file), "utf8").matchAll(/\\([a-z]+\d?)\*?(?:\s+(\d+))?/g);
  for (const [, marker = "", num] of tokens) {
    if (marker === "c") {
      chapter = Number(num);
      pending = null;
      stanza = true;
      inVerse = false;
    } else if (marker === "b" || marker === "s1" || marker === "ms1") {
      stanza = true;
    } else if (PROSE.has(marker)) {
      pending = "p";
      stanza = true;
    } else if (marker === "q1") {
      // A q1 line opening a verse starts a new poetry line; q2/q3 continue the verse.
      pending = stanza ? "s" : "q";
    } else if (marker === "v") {
      const key = `${chapter}:${num}`;
      seen.add(key);
      const kind = pending ?? (inVerse ? null : "p");
      if (kind && verses.has(key)) out.push(`${code} ${key} ${kind}`);
      if (kind === "s") stanza = false;
      if (kind === "p") stanza = true;
      pending = null;
      inVerse = true;
    }
  }
  for (const v of verses)
    if (!seen.has(v)) throw new Error(`${code} ${v} is in the verse file but not in ${file}`);
  checked += verses.size;
});

writeFileSync(join(import.meta.dir, "../data/webbe/paragraphs.txt"), out.join("\n") + "\n");
console.log(`Wrote ${out.length} block starts for ${checked} verses.`);
