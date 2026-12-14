/** Site-wide settings. BASE_PATH and SITE_URL can be overridden at build time (see README). */

function normaliseBase(base: string): string {
  let b = base.trim() || "/";
  if (!b.startsWith("/")) b = `/${b}`;
  if (!b.endsWith("/")) b = `${b}/`;
  return b;
}

export const site = {
  name: "Lamp",
  /** Path the site is served from, e.g. "/" or "/lamp/" for a GitHub Pages project site. */
  basePath: normaliseBase(process.env.BASE_PATH ?? "/"),
  /** Origin only, e.g. "https://example.github.io". Used for canonical links and the sitemap. Optional. */
  url: (process.env.SITE_URL ?? "").replace(/\/$/, ""),
  defaultLocale: "en",
  /** Locales to build. Content lives in content/<locale>/, strings in src/i18n/<locale>.ts. */
  locales: ["en"] as const,
};

export type Locale = (typeof site.locales)[number];
