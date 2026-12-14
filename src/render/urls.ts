import { site, type Locale } from "../../site.config.ts";

/** Path inside the output folder for a locale, e.g. "" for the default locale or "fi/". */
export function localePrefix(locale: Locale): string {
  return locale === site.defaultLocale ? "" : `${locale}/`;
}

/** Site-relative URL for a page path such as "parables/the-prodigal-son/" or "" (home). */
export function href(locale: Locale, path = ""): string {
  return `${site.basePath}${localePrefix(locale)}${path}`;
}

export function asset(path: string): string {
  return `${site.basePath}assets/${path}`;
}

export const entryPath = (id: string) => `${id}/`;
export const sectionPath = (section: string) => `${section}/`;
export const tagPath = (tag: string) => `tags/${tag}/`;
