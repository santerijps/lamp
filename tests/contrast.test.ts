import { describe, expect, test } from "bun:test";
import { contrast, DARK, LIGHT, type Palette } from "../src/theme.ts";

// WCAG 2.2: 1.4.6 Contrast (Enhanced, AAA) for text; 1.4.11 Non-text Contrast for control borders.
const TEXT_AAA = 7;
const NON_TEXT = 3;

describe.each([
  ["light", LIGHT],
  ["dark", DARK],
] as [string, Palette][])("%s theme", (_, p) => {
  test("body text meets AAA (7:1)", () => {
    expect(contrast(p.fg, p.bg)).toBeGreaterThanOrEqual(TEXT_AAA);
    expect(contrast(p.fg, p.soft)).toBeGreaterThanOrEqual(TEXT_AAA);
  });

  test("secondary text meets AAA (7:1)", () => {
    expect(contrast(p.muted, p.bg)).toBeGreaterThanOrEqual(TEXT_AAA);
  });

  test("control borders meet 3:1", () => {
    expect(contrast(p.line, p.bg)).toBeGreaterThanOrEqual(NON_TEXT);
  });

  test("hovered pills (inverted) keep text contrast", () => {
    expect(contrast(p.bg, p.fg)).toBeGreaterThanOrEqual(TEXT_AAA);
  });

  test("uses only grays", () => {
    for (const hex of Object.values(p)) {
      const [r, g, b] = [1, 3, 5].map((i) => hex.slice(i, i + 2));
      expect(r === g && g === b, hex).toBe(true);
    }
  });
});

test("contrast formula matches known values", () => {
  expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
  expect(contrast("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
});
