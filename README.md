# Lamp

_Scripture for what you are carrying today._

Lamp is a static website of Bible stories, parables, miracles, theophanies, prophecies and types, people, genealogies, end times, wisdom, the Christian life and needs, written from an Eastern Orthodox perspective.

- **Scripture:** World English Bible British Edition (WEBBE), public domain, in `data/webbe/`. The verse text is `eng-webbe_vpl.txt`. `paragraphs.txt` records where the translators' paragraphs and poetry lines begin. It was generated from the WEBBE USFM edition (`eng-webbe_usfm.zip` from eBible.org) with `bun run scripts/paragraphs.ts <extracted folder>`.
- **Build:** a small TypeScript static-site generator run by [Bun](https://bun.sh). No server, no client framework, one small optional script for the theme toggle.

## Commands

| Command             | What it does                                              |
| ------------------- | --------------------------------------------------------- |
| `bun install`       | Install dev dependencies (TypeScript, Prettier, fonts)    |
| `bun run dev`       | Build, serve at http://localhost:4321 and rebuild on save |
| `bun run build`     | Build the site into `dist/`                               |
| `bun test`          | Run all tests (builds into a temporary folder)            |
| `bun run typecheck` | Type-check with `tsc`                                     |
| `bun run format`    | Format everything with Prettier                           |
| `bun run check`     | Format check, typecheck, build and test: what CI runs     |

Environment variables for `build`:

- `BASE_PATH`: the path the site is served from, e.g. `/lamp/` for a GitHub Pages project site. Defaults to `/`.
- `SITE_URL`: the origin, e.g. `https://example.github.io`. Enables canonical links, structured data, `sitemap.xml`, `robots.txt` and `llms.txt`.

## Deploying to GitHub Pages

`.github/workflows/deploy.yml` checks and deploys every push to `main`. In the repository settings, under **Pages**, set **Source** to **GitHub Actions**. The workflow sets `BASE_PATH` and `SITE_URL` automatically.

## Writing content

Each entry is a Markdown file in `content/<locale>/<section>/<slug>.md`. The file name becomes the URL: `content/en/parables/the-prodigal-son.md` is served at `/parables/the-prodigal-son/`.

Sections: `stories`, `parables`, `miracles`, `theophanies`, `prophecies-and-types`, `people`, `genealogies`, `end-times`, `wisdom`, `the-way`, `needs`. Static pages such as About live in `content/<locale>/pages/`.

### Frontmatter

```yaml
---
title: The Prodigal Son
deck: A father who runs to meet the son who left him. # one-line summary
passage: Luke 15:11–32 # main passage(s); readers can expand the full text
keyVerse: Luke 15:20 # one verse (or short range), shown large at the top
tags: [repentance, mercy] # lowercase-kebab-case
seeAlso: [parables/the-good-samaritan] # other entries, by section/slug
order: 20 # position within the section (or within its group)
group: types # only in prophecies-and-types: prophecies or types
sources: # Fathers, services and other references (Markdown allowed)
  - St Athanasius the Great, *On the Incarnation*, 54.
---
```

Quote any value containing `: ` (colon and space), e.g. `deck: "First sign: water into wine."`

### Shortcodes

| Write                                                          | You get                                                  |
| -------------------------------------------------------------- | -------------------------------------------------------- |
| `{{verse John 11:35}}` (on its own line)                       | The verse text from the WEBBE, with its reference        |
| `{{q Luke 15:17 \| came to himself}}`                          | An inline quote, checked word for word against the WEBBE |
| `{{word grc \| ἀσώτως \| asōtōs \| recklessly \| Luke 15:13}}` | A Greek (`grc`), Hebrew (`hbo`) or Aramaic (`arc`) word  |
| `[[parables/the-good-samaritan]]`                              | A link to another entry, using its title                 |
| `[[parables/the-good-samaritan\|the Samaritan]]`               | A link with your own text                                |
| `:::father Name \| Work and section` … `:::`                   | A quotation from the Fathers with attribution            |

A `{{word}}` on its own line is shown as a card. A `{{q}}` phrase may skip words with `…`. Shortcodes that contain `|` should not go inside Markdown tables; write plain text there.

The build fails if a reference does not exist, a quote does not match the text, a link points to a missing entry, or Greek or Hebrew text is not marked with its language. Every entry linking to another also appears in that entry's **See also** list.

### References

Use English book names (`1 Corinthians 5:7`, `Psalm 119:105`, `Sirach 38:1–4`). Psalms use the English (Hebrew) numbering; the Septuagint number is added automatically, e.g. "Psalm 119:105 (LXX 118)".

## Translations

The site is ready for more languages. To add one, add the locale to `site.config.ts`, a strings file in `src/i18n/`, and content in `content/<locale>/`. Non-default locales are served under `/<locale>/`.

## Accessibility

The target is WCAG 2.2 AA, with AAA contrast for text. The tests check colour contrast for both themes, page language, the language of Greek and Hebrew words, titles, heading order, unique ids, link and button names, alt text and internal links on every built page.

## Licence of the text

The WEBBE is in the public domain. “World English Bible” is a trademark of eBible.org. The text is shown unchanged, as its publishers ask.
