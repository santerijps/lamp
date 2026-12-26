import { site, type Locale } from "../../site.config.ts";
import { t } from "../i18n/index.ts";
import { asset, href } from "./urls.ts";
import { html, raw, type Raw } from "./html.ts";

export interface LayoutOptions {
  locale: Locale;
  /** Page title without the site name; omit on the home page. */
  title?: string;
  description?: string;
  /** Page path relative to the locale root, used for the canonical link. */
  path: string;
  body: Raw;
  /** Structured data, only written when the site's address is known. */
  data?: object;
  /** Keeps the page out of search results. */
  noindex?: boolean;
  cssVersion: string;
}

/** Runs before first paint so a saved theme choice never flashes. */
const THEME_INIT = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}})();`;

/** "<" is escaped so that no text can close the script element. */
const jsonLd = (data: object): Raw =>
  raw(
    `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`,
  );

export function layout(o: LayoutOptions): string {
  const s = t(o.locale);
  const title = o.title ? `${o.title} · ${site.name}` : `${site.name}: ${s.tagline}`;
  const description = o.description || s.description;
  const canonical = site.url && !o.noindex ? `${site.url}${href(o.locale, o.path)}` : "";

  return (
    "<!doctype html>\n" +
    html`<html lang="${o.locale}">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title}</title>
        <meta name="description" content="${description}" />
        ${o.noindex ? html`<meta name="robots" content="noindex" />` : ""}
        ${
          canonical
            ? html`<link rel="canonical" href="${canonical}" />
                <meta property="og:url" content="${canonical}" />`
            : ""
        }
        <meta property="og:type" content="${o.path === "" ? "website" : "article"}" />
        <meta property="og:site_name" content="${site.name}" />
        <meta property="og:title" content="${o.title ?? title}" />
        <meta property="og:description" content="${description}" />
        <meta name="twitter:card" content="summary" />
        ${canonical && o.data ? jsonLd(o.data) : ""}
        <meta name="color-scheme" content="light dark" />
        <link rel="icon" href="${asset("icon.svg")}" type="image/svg+xml" />
        <script>
          ${raw(THEME_INIT)};
        </script>
        <link rel="stylesheet" href="${asset(`site.css?v=${o.cssVersion}`)}" />
        <script src="${asset("site.js")}" defer></script>
      </head>
      <body>
        <a class="skip" href="#main">${s.skipToContent}</a>
        <header class="site-header">
          <div class="wrap header-row">
            <a class="brand" href="${href(o.locale)}"
              ><span class="flame" aria-hidden="true"></span>${site.name}</a
            >
            <div class="tools">
              <nav aria-label="${s.nav.label}">
                <ul>
                  <li><a href="${href(o.locale, "browse/")}">${s.nav.browse}</a></li>
                  <li><a href="${href(o.locale, "about/")}">${s.nav.about}</a></li>
                </ul>
              </nav>
              <button
                class="theme-toggle"
                type="button"
                hidden
                data-label-dark="${s.theme.toDark}"
                data-label-light="${s.theme.toLight}"
                data-text-dark="${s.theme.dark}"
                data-text-light="${s.theme.light}"
              >
                ${s.theme.dark}
              </button>
            </div>
          </div>
        </header>
        <main id="main" tabindex="-1">${o.body}</main>
        <footer class="site-footer">
          <div class="wrap">
            <p>${s.footer.scripture} ${s.footer.trademark}</p>
          </div>
        </footer>
      </body>
    </html> `.value
  );
}
