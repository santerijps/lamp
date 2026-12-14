import type { Locale } from "../../site.config.ts";
import { en, type Strings } from "./en.ts";

const STRINGS: Record<Locale, Strings> = { en };

export function t(locale: Locale): Strings {
  return STRINGS[locale];
}

export type { Strings };
