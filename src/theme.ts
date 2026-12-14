/**
 * Colour tokens for both themes. Only grays. The contrast test (tests/contrast.test.ts)
 * checks every text/background and control/background pair against WCAG 2.2.
 */
export interface Palette {
  /** Page background. */
  bg: string;
  /** Body text. */
  fg: string;
  /** Secondary text (captions, references). Must still meet 7:1 (AAA). */
  muted: string;
  /** Borders of interactive controls (pills, buttons, cards). Must meet 3:1. */
  line: string;
  /** Decorative separators only. No contrast requirement. */
  hair: string;
  /** Subtle surface (hover, code). */
  soft: string;
}

export const LIGHT: Palette = {
  bg: "#fafafa",
  fg: "#141414",
  muted: "#545454",
  line: "#858585",
  hair: "#d6d6d6",
  soft: "#ededed",
};

export const DARK: Palette = {
  bg: "#121212",
  fg: "#e8e8e8",
  muted: "#a6a6a6",
  line: "#707070",
  hair: "#2e2e2e",
  soft: "#1e1e1e",
};

export function paletteCss(p: Palette): string {
  return Object.entries(p)
    .map(([k, v]) => `--${k}: ${v};`)
    .join(" ");
}

/** WCAG 2.x relative luminance and contrast ratio. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
