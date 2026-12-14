/**
 * Lamp's Markdown extensions. Content is written in Markdown plus these shortcodes:
 *
 *   {{verse Luke 15:20}}                          (own line) the verse text, quoted from the WEBBE
 *   {{q Luke 15:17 | came to himself}}            an inline quote, checked against the WEBBE text
 *   {{word grc | ἀσώτως | asōtōs | without saving | Luke 15:13}}
 *                                                 a Greek (grc), Hebrew (hbo) or Aramaic (arc) word;
 *                                                 on its own line it renders as a card
 *   [[parables/the-prodigal-son]]                 a link to another entry (title used as text)
 *   [[parables/the-prodigal-son|the father]]      a link with custom text
 *   :::father St Athanasius | On the Incarnation 54
 *   Quoted or paraphrased text (Markdown).
 *   :::                                           a quotation from the Fathers, with attribution
 *
 * Shortcodes containing "|" should not be used inside Markdown tables (Prettier treats the pipe
 * as a column separator); write plain text there instead.
 *
 * Every reference, quote and link is validated; problems are pushed to `ctx.errors`
 * and fail the build.
 */
import { esc } from "../render/html.ts";
import { excerptText, normalise, passage, passageText } from "../bible/text.ts";

export interface LinkTarget {
  href: string;
  title: string;
}

export interface MarkupContext {
  file: string;
  resolveLink: (target: string) => LinkTarget | null;
  errors: string[];
  /** Entry ids this document links to (filled in while rendering). */
  links: Set<string>;
}

const LANGS: Record<string, { name: string; dir?: "rtl" }> = {
  grc: { name: "Greek" },
  hbo: { name: "Hebrew", dir: "rtl" },
  arc: { name: "Aramaic", dir: "rtl" },
};

const fail = (ctx: MarkupContext, msg: string) => ctx.errors.push(`${ctx.file}: ${msg}`);

const args = (s: string) => s.split("|").map((x) => x.trim());

/** Checks that `phrase` (gaps marked with …) occurs in the passage. */
export function phraseInPassage(ref: string, phrase: string): boolean {
  const hay = normalise(passageText(ref));
  let from = 0;
  for (const part of phrase
    .split(/…|\.\.\./)
    .map(normalise)
    .filter(Boolean)) {
    const at = hay.indexOf(part, from);
    if (at < 0) return false;
    from = at + part.length;
  }
  return true;
}

export function verseBlock(ref: string, cls = "verse"): string {
  const p = passage(ref);
  const text = esc(excerptText(p.ref));
  return `<figure class="${cls}"><blockquote><p>${text}</p></blockquote><figcaption>${esc(p.label)}</figcaption></figure>`;
}

function word(ctx: MarkupContext, body: string, block: boolean): string {
  const [lang = "", original = "", translit = "", gloss = "", ref] = args(body);
  const info = LANGS[lang];
  if (!info) {
    fail(ctx, `unknown language "${lang}" in {{word ${body}}} (use grc, hbo or arc)`);
    return esc(original);
  }
  if (!original || !translit || !gloss)
    fail(ctx, `{{word ${body}}} needs language | original | transliteration | meaning`);
  let refLabel = "";
  if (ref) {
    try {
      refLabel = passage(ref).label;
    } catch (e) {
      fail(ctx, (e as Error).message);
    }
  }
  const dir = info.dir ? ` dir="${info.dir}"` : "";
  const orig = `<span lang="${lang}"${dir} class="orig">${esc(original)}</span>`;
  const tr = `<i lang="${lang}-Latn">${esc(translit)}</i>`;
  if (block) {
    const meta = [info.name, refLabel].filter(Boolean).map(esc).join(" · ");
    return `<div class="word-card">${orig}<p class="word-meta">${tr} · ${meta}</p><p class="word-gloss">“${esc(gloss)}”</p></div>`;
  }
  return `<span class="word">${orig} (${tr}), “${esc(gloss)}”</span>`;
}

function inline(ctx: MarkupContext, text: string): string {
  return text
    .replace(/\{\{q ([^}|]+)\|([^}]+)\}\}/g, (_, ref: string, phrase: string) => {
      const r = ref.trim();
      const ph = phrase.trim();
      try {
        if (!phraseInPassage(r, ph)) fail(ctx, `quote "${ph}" not found in ${r}`);
      } catch (e) {
        fail(ctx, (e as Error).message);
      }
      return `“${esc(ph)}”`;
    })
    .replace(/\{\{word ([^}]+)\}\}/g, (_, body: string) => word(ctx, body, false))
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target: string, label?: string) => {
      const id = target.trim();
      const hit = ctx.resolveLink(id);
      if (!hit) {
        fail(ctx, `link to unknown entry [[${id}]]`);
        return esc(label ?? id);
      }
      ctx.links.add(id);
      return `<a href="${esc(hit.href)}">${esc(label?.trim() ?? hit.title)}</a>`;
    });
}

/** Expands shortcodes, then renders Markdown to HTML. */
export function renderMarkup(src: string, ctx: MarkupContext): string {
  // Block-level :::father directives (may contain Markdown).
  let text = src.replace(
    /^:::father ([^\n]+)\n([\s\S]*?)\n:::[ \t]*$/gm,
    (_, head: string, inner: string) => {
      const [who = "", work = ""] = args(head);
      if (!who || !work) fail(ctx, `:::father needs "Name | Work and section", got "${head}"`);
      const body = renderMarkup(inner, ctx);
      return `\n<figure class="father"><blockquote>\n${body}\n</blockquote><figcaption>${esc(who)}, <cite>${esc(work)}</cite></figcaption></figure>\n`;
    },
  );

  text = text
    .split("\n")
    .map((line) => {
      const v = /^\{\{verse ([^}]+)\}\}\s*$/.exec(line);
      if (v) {
        try {
          return `\n${verseBlock(v[1]!.trim())}\n`;
        } catch (e) {
          fail(ctx, (e as Error).message);
          return "";
        }
      }
      const w = /^\{\{word ([^}]+)\}\}\s*$/.exec(line);
      if (w) return `\n${word(ctx, w[1]!, true)}\n`;
      return inline(ctx, line);
    })
    .join("\n");

  for (const m of text.matchAll(/\{\{[^}]*\}\}/g)) fail(ctx, `unrecognised shortcode ${m[0]}`);

  return Bun.markdown
    .html(text, { headings: { ids: true } } as never)
    .replace(
      /<table>/g,
      '<div class="table-scroll" role="region" aria-label="Table" tabindex="0"><table>',
    )
    .replace(/<\/table>/g, "</table></div>");
}
