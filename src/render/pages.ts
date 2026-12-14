import type { Locale } from "../../site.config.ts";
import { blocks, excerptText, passage, type Verse } from "../bible/text.ts";
import { verseBlock } from "../content/markup.ts";
import type { Entry, Page, SiteContent } from "../content/load.ts";
import { SECTION_GROUPS, SECTION_IDS, type SectionId } from "../content/sections.ts";
import { t } from "../i18n/index.ts";
import { html, raw, type Raw } from "./html.ts";
import { entryPath, href, sectionPath, tagPath } from "./urls.ts";

const EPIGRAPH = "Psalm 119:105";

/** Renders a single line of Markdown (e.g. *italic* titles) without the wrapping paragraph. */
function inlineMarkdown(text: string): Raw {
  return raw(
    Bun.markdown
      .html(text)
      .trim()
      .replace(/^<p>|<\/p>$/g, ""),
  );
}

export function homePage(c: SiteContent): Raw {
  const s = t(c.locale);
  const needs = c.bySection.get("needs") ?? [];
  const verse = passage(EPIGRAPH);
  const sections = SECTION_IDS.filter((id) => id !== "needs");
  return html`<div class="wrap">
    <section class="ask" aria-labelledby="ask-h">
      <h1 id="ask-h">${s.home.ask}</h1>
      <ul class="pills" aria-label="${s.home.needsLabel}">
        ${needs.map((e) => html`<li><a href="${href(c.locale, entryPath(e.id))}">${e.title}</a></li>`)}
      </ul>
    </section>
    <figure class="epigraph">
      <blockquote><p>${excerptText(verse.ref)}</p></blockquote>
      <figcaption>${verse.label}</figcaption>
    </figure>
    <section aria-labelledby="explore-h">
      <h2 class="quiet" id="explore-h">${s.home.explore}</h2>
      <ul class="section-list">
        ${sections.map((id) => sectionItem(c, id))}
      </ul>
    </section>
  </div>`;
}

function sectionItem(c: SiteContent, id: SectionId): Raw {
  const s = t(c.locale);
  const n = c.bySection.get(id)?.length ?? 0;
  return html`<li>
    <a href="${href(c.locale, sectionPath(id))}">${s.sections[id].title}</a
    ><span class="count"><span class="visually-hidden">, </span>${s.section.count(n)}</span>
  </li>`;
}

export function browsePage(c: SiteContent): Raw {
  const s = t(c.locale);
  const tags = [...c.tags.keys()].sort();
  return html`<div class="wrap">
    <header class="page-head">
      <h1>${s.browse.title}</h1>
      <p class="deck">${s.browse.intro}</p>
    </header>
    <ul class="browse-list">
      ${SECTION_IDS.map(
        (id) =>
          html`<li>
            <h2><a href="${href(c.locale, sectionPath(id))}">${s.sections[id].title}</a></h2>
            <p>
              ${s.sections[id].description}
              <span class="count">${s.section.count(c.bySection.get(id)?.length ?? 0)}</span>
            </p>
          </li>`,
      )}
    </ul>
    <section aria-labelledby="tags-h">
      <h2 class="quiet" id="tags-h">${s.browse.tags}</h2>
      ${tagList(c, tags)}
    </section>
  </div>`;
}

function tagList(c: SiteContent, tags: string[]): Raw {
  return html`<ul class="tag-list">
    ${tags.map((tag) => html`<li><a href="${href(c.locale, tagPath(tag))}">${tag}</a></li>`)}
  </ul>`;
}

function entryList(c: SiteContent, entries: Entry[], showSection = false): Raw {
  const s = t(c.locale);
  return html`<ul class="entry-list">
    ${entries.map(
      (e) =>
        html`<li>
          <a href="${href(c.locale, entryPath(e.id))}">${e.title}</a>
          <p>
            ${showSection ? html`<span class="entry-section">${s.sections[e.section].title}.</span> ` : ""}${e.deck}
          </p>
        </li>`,
    )}
  </ul>`;
}

export function sectionPage(c: SiteContent, id: SectionId): Raw {
  const s = t(c.locale);
  const entries = c.bySection.get(id) ?? [];
  const groups = SECTION_GROUPS[id];
  const body = !entries.length
    ? html`<p>${s.section.empty}</p>`
    : groups
      ? groups.map((g) => {
          const label = s.sections[id].groups?.[g] ?? { title: g, description: "" };
          return html`<section class="entry-group" aria-labelledby="group-${g}">
            <h2 id="group-${g}">${label.title}</h2>
            ${label.description ? html`<p class="group-deck">${label.description}</p>` : ""}
            ${entryList(
              c,
              entries.filter((e) => e.group === g),
            )}
          </section>`;
        })
      : entryList(c, entries);
  return html`<div class="wrap">
    <header class="page-head">
      <h1>${s.sections[id].title}</h1>
      <p class="deck">${s.sections[id].description}</p>
    </header>
    ${body}
  </div>`;
}

export function tagsPage(c: SiteContent): Raw {
  const s = t(c.locale);
  return html`<div class="wrap">
    <header class="page-head">
      <h1>${s.tags.title}</h1>
      <p class="deck">${s.tags.intro}</p>
    </header>
    ${tagList(c, [...c.tags.keys()].sort())}
  </div>`;
}

export function tagPage(c: SiteContent, tag: string): Raw {
  const s = t(c.locale);
  const entries = c.tags.get(tag) ?? [];
  return html`<div class="wrap">
    <header class="page-head">
      <p class="kicker"><a href="${href(c.locale, "tags/")}">${s.tags.title}</a></p>
      <h1>${s.tags.tagged(tag)}</h1>
      <p class="deck">${s.tags.count(entries.length)}</p>
    </header>
    ${entryList(c, entries, true)}
  </div>`;
}

function passageDetails(ref: string, locale: Locale): Raw {
  const s = t(locale);
  const p = passage(ref);
  const multiChapter = p.ref.start.chapter !== p.ref.end.chapter;
  return html`<details class="passage">
    <summary>${s.entry.readPassage(p.label)}</summary>
    <div class="passage-text">
      ${blocks(p.verses).map((b) => {
        const verse = (v: Verse) =>
          html`<sup class="vn">${multiChapter ? `${v.chapter}:${v.verse}` : String(v.verse)}</sup
            >${v.text}`;
        return b.kind === "poetry"
          ? html`<p class="poetry">
              ${b.verses.map((v) => html`<span class="line">${verse(v)}</span>`)}
            </p>`
          : html`<p>${b.verses.map((v) => html`${verse(v)} `)}</p>`;
      })}
    </div>
  </details>`;
}

function verseFigure(ref: string, cls: string): Raw {
  return raw(verseBlock(ref, cls));
}

export function entryPage(c: SiteContent, e: Entry): Raw {
  const s = t(c.locale);
  const siblings = c.bySection.get(e.section) ?? [];
  const i = siblings.indexOf(e);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  const kicker = [s.sections[e.section].title, ...e.passages.map((p) => passage(p).label)].join(
    " · ",
  );

  return html`<div class="wrap">
    <article class="entry">
      <header class="entry-head">
        <a class="back" href="${href(c.locale, sectionPath(e.section))}"
          ><span aria-hidden="true">← </span>${s.sections[e.section].title}</a
        >
        <p class="kicker">${kicker}</p>
        <h1>${e.title}</h1>
        <p class="deck">${e.deck}</p>
      </header>
      ${e.keyVerse ? verseFigure(e.keyVerse, "feature") : ""}
      ${e.passages.map((p) => passageDetails(p, c.locale))}
      <div class="prose">${raw(e.html)}</div>
      ${
        e.sources.length
          ? html`<section class="sources" aria-labelledby="src-h">
              <h2 id="src-h">${s.entry.sources}</h2>
              <ul>
                ${e.sources.map((x) => html`<li>${inlineMarkdown(x)}</li>`)}
              </ul>
            </section>`
          : ""
      }
      <footer class="entry-foot">
        ${
          e.related.length
            ? html`<h2>${s.entry.seeAlso}</h2>
                <ul class="related">
                  ${e.related.map(
                    (r) =>
                      html`<li>
                        <a href="${href(c.locale, entryPath(r.id))}">${r.title}</a>
                        <span class="entry-section">${s.sections[r.section].title}</span>
                      </li>`,
                  )}
                </ul>`
            : ""
        }
        ${
          e.tags.length
            ? html`<h2>${s.entry.tags}</h2>
                ${tagList(c, e.tags)}`
            : ""
        }
      </footer>
      ${
        prev || next
          ? html`<nav class="pager" aria-label="${s.entry.pager}">
              ${prev ? html`<a class="prev" href="${href(c.locale, entryPath(prev.id))}" rel="prev"><span class="pager-label">${s.entry.previous}</span>${prev.title}</a>` : raw("<span></span>")}
              ${next ? html`<a class="next" href="${href(c.locale, entryPath(next.id))}" rel="next"><span class="pager-label">${s.entry.next}</span>${next.title}</a>` : ""}
            </nav>`
          : ""
      }
    </article>
  </div>`;
}

export function staticPage(p: Page): Raw {
  return html`<div class="wrap">
    <article class="entry">
      <header class="page-head">
        <h1>${p.title}</h1>
        ${p.description ? html`<p class="deck">${p.description}</p>` : ""}
      </header>
      <div class="prose">${raw(p.html)}</div>
    </article>
  </div>`;
}

export function notFoundPage(locale: Locale): Raw {
  const s = t(locale);
  return html`<div class="wrap">
    <header class="page-head">
      <h1>${s.notFound.title}</h1>
      <p class="deck">${s.notFound.body}</p>
    </header>
    <p><a href="${href(locale)}">${s.notFound.home}</a></p>
  </div>`;
}
