import { findBook, type Book } from "./books.ts";

export interface Point {
  chapter: number;
  verse: number | null; // null = whole chapter
}

export interface Ref {
  book: Book;
  start: Point;
  end: Point;
}

const DASH = /\s*[-–—]\s*/;

/**
 * Parses references such as "Luke 15:20", "Luke 15:11–32", "Genesis 1:1–2:3",
 * "Psalm 23" and "Psalm 151:1" (WEB numbering; the Psalm 151 book is mapped automatically).
 */
export function parseRef(input: string): Ref {
  const text = input.trim();
  const m = /^(.+?)\s+(\d+(?::\d+)?(?:\s*[-–—]\s*\d+(?::\d+)?)?)$/.exec(text);
  if (!m) throw new Error(`Cannot parse reference "${input}"`);
  const [, bookName = "", span = ""] = m;
  let book = findBook(bookName);
  if (!book) throw new Error(`Unknown book "${bookName}" in "${input}"`);

  const [a = "", b] = span.split(DASH);
  const start = parsePoint(a, null);
  const end = b === undefined ? { ...start } : parsePoint(b, start.chapter, start.verse !== null);

  if (book.code === "PSA" && start.chapter === 151) {
    book = findBook("PSX")!;
    start.chapter = 1;
    end.chapter = 1;
  }
  if (
    end.chapter < start.chapter ||
    (end.chapter === start.chapter && (end.verse ?? 0) < (start.verse ?? 0))
  ) {
    throw new Error(`Reference "${input}" ends before it starts`);
  }
  return { book, start, end };
}

function parsePoint(s: string, chapter: number | null, verseContext = false): Point {
  if (s.includes(":")) {
    const [c, v] = s.split(":").map(Number);
    return { chapter: c!, verse: v! };
  }
  const n = Number(s);
  // "15:11–32": a bare number after a verse is a verse in the same chapter.
  if (chapter !== null && verseContext) return { chapter, verse: n };
  return { chapter: n, verse: null };
}

/** Septuagint (LXX) Psalm number for a Hebrew/WEB Psalm chapter and verse. */
export function lxxPsalm(chapter: number, verse = 1): number {
  if (chapter <= 8 || chapter >= 148) return chapter;
  if (chapter === 9 || chapter === 10) return 9;
  if (chapter <= 113) return chapter - 1;
  if (chapter === 114 || chapter === 115) return 113;
  if (chapter === 116) return verse <= 9 ? 114 : 115;
  if (chapter <= 146) return chapter - 1;
  return verse <= 11 ? 146 : 147; // 147
}

/** Human-readable label, e.g. "Luke 15:11–32" or "Psalm 51:10 (LXX 50)". */
export function formatRef(ref: Ref): string {
  const { book, start, end } = ref;
  const p = (pt: Point) => (pt.verse === null ? `${pt.chapter}` : `${pt.chapter}:${pt.verse}`);
  if (book.code === "PSX") {
    const v =
      start.verse === null
        ? ""
        : `:${start.verse}${end.verse !== start.verse ? `–${end.verse}` : ""}`;
    return `Psalm 151${v}`;
  }
  let span = p(start);
  if (end.chapter !== start.chapter) span += `–${p(end)}`;
  else if (end.verse !== start.verse) span += `–${end.verse}`;
  let label = `${book.name} ${span}`;
  if (book.code === "PSA") {
    const lxx = lxxPsalm(start.chapter, start.verse ?? 1);
    if (lxx !== start.chapter) label += ` (LXX ${lxx})`;
  }
  return label;
}
