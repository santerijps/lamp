/** The site's sections, in display order. Titles and descriptions live in src/i18n. */
export const SECTION_IDS = [
  "stories",
  "parables",
  "miracles",
  "theophanies",
  "prophecies-and-types",
  "people",
  "genealogies",
  "end-times",
  "wisdom",
  "the-way",
  "needs",
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

/**
 * Sections whose entries are listed under sub-headings, in display order.
 * Every entry in such a section must set `group` to one of these ids.
 */
export const SECTION_GROUPS: Partial<Record<SectionId, readonly string[]>> = {
  "prophecies-and-types": ["prophecies", "types"],
};

export const isSectionId = (s: string): s is SectionId =>
  (SECTION_IDS as readonly string[]).includes(s);
