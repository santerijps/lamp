/** Structured data (schema.org) and llms.txt, for search engines and AI assistants. */
import { site, type Locale } from "../../site.config.ts";
import type { Entry, SiteContent } from "../content/load.ts";
import { SECTION_IDS } from "../content/sections.ts";
import { t } from "../i18n/index.ts";
import { entryPath, href, sectionPath } from "./urls.ts";

type JsonLd = Record<string, unknown>;

const absolute = (locale: Locale, path = "") => `${site.url}${href(locale, path)}`;

function website(locale: Locale): JsonLd {
  return {
    "@type": "WebSite",
    name: site.name,
    url: absolute(locale),
    description: t(locale).description,
    inLanguage: locale,
  };
}

function breadcrumbs(items: { name: string; url: string }[]): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

const graph = (...items: JsonLd[]): JsonLd => ({
  "@context": "https://schema.org",
  "@graph": items,
});

export const homeData = (locale: Locale) => graph(website(locale));

export function entryData(locale: Locale, e: Entry): JsonLd {
  const url = absolute(locale, entryPath(e.id));
  const publisher = { "@type": "Organization", name: site.name, url: absolute(locale) };
  return graph(
    {
      "@type": "Article",
      headline: e.title,
      description: e.deck,
      url,
      mainEntityOfPage: url,
      inLanguage: locale,
      keywords: e.tags,
      isPartOf: website(locale),
      author: publisher,
      publisher,
    },
    breadcrumbs([
      { name: site.name, url: absolute(locale) },
      {
        name: t(locale).sections[e.section].title,
        url: absolute(locale, sectionPath(e.section)),
      },
      { name: e.title, url },
    ]),
  );
}

/** A plain list of every entry (see llmstxt.org). */
export function llmsTxt(c: SiteContent): string {
  const s = t(c.locale);
  const link = (title: string, path: string, note: string) =>
    `- [${title}](${absolute(c.locale, path)}): ${note}`;
  const sections = SECTION_IDS.map((id) => {
    const entries = c.bySection.get(id) ?? [];
    return [
      `## ${s.sections[id].title}`,
      "",
      ...entries.map((e) => link(e.title, entryPath(e.id), e.deck)),
    ].join("\n");
  });
  const pages = [...c.pages.values()].map((p) => link(p.title, `${p.slug}/`, p.description));
  return [
    `# ${site.name}`,
    `> ${s.description}`,
    [s.footer.scripture, ...pages].join("\n\n"),
    ...sections,
  ]
    .join("\n\n")
    .concat("\n");
}
