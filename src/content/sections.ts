/** The site's sections, in display order. Titles and descriptions live in src/i18n. */
export const SECTION_IDS = [
  "stories",
  "parables",
  "miracles",
  "theophanies",
  "types",
  "people",
  "genealogies",
  "end-times",
  "wisdom",
  "the-way",
  "needs",
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

export const isSectionId = (s: string): s is SectionId =>
  (SECTION_IDS as readonly string[]).includes(s);
