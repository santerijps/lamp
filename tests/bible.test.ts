import { describe, expect, test } from "bun:test";
import { formatRef, lxxPsalm, parseRef } from "../src/bible/refs.ts";
import { blocks, excerptText, passage, passageText } from "../src/bible/text.ts";
import { phraseInPassage } from "../src/content/markup.ts";

describe("references", () => {
  test("parses single verses, ranges and chapters", () => {
    expect(formatRef(parseRef("Luke 15:20"))).toBe("Luke 15:20");
    expect(formatRef(parseRef("Luke 15:11-32"))).toBe("Luke 15:11–32");
    expect(formatRef(parseRef("Genesis 1:1–2:3"))).toBe("Genesis 1:1–2:3");
    expect(formatRef(parseRef("1 Cor 5:7"))).toBe("1 Corinthians 5:7");
    expect(formatRef(parseRef("Jonah 1"))).toBe("Jonah 1");
  });

  test("adds Septuagint Psalm numbers", () => {
    expect(formatRef(parseRef("Psalm 119:105"))).toBe("Psalm 119:105 (LXX 118)");
    expect(formatRef(parseRef("Psalm 23:1"))).toBe("Psalm 23:1 (LXX 22)");
    expect(formatRef(parseRef("Psalm 1:1"))).toBe("Psalm 1:1");
    expect(lxxPsalm(10)).toBe(9);
    expect(lxxPsalm(116, 10)).toBe(115);
    expect(lxxPsalm(147, 12)).toBe(147);
    expect(formatRef(parseRef("Psalm 151:1"))).toBe("Psalm 151:1");
  });

  test("rejects unknown books and backwards ranges", () => {
    expect(() => parseRef("Hezekiah 1:1")).toThrow();
    expect(() => parseRef("Luke 15:20-11")).toThrow();
  });
});

describe("WEBBE text", () => {
  test("returns exact verse text", () => {
    expect(passageText("Psalm 119:105")).toBe(
      "Your word is a lamp to my feet, and a light for my path.",
    );
    expect(passageText("John 11:35")).toBe("Jesus wept.");
  });

  test("uses “the LORD” for the divine name", () => {
    expect(passageText("Psalm 23:1")).toContain("The LORD is my shepherd");
  });

  test("includes the deuterocanonical books", () => {
    expect(passage("Tobit 1:1").verses).toHaveLength(1);
    expect(passage("Sirach 38:1–4").verses).toHaveLength(4);
  });

  test("drops only a dangling outer quote mark from excerpts", () => {
    expect(passageText("Luke 15:20").startsWith("“He arose")).toBe(true);
    expect(excerptText("Luke 15:20").startsWith("He arose")).toBe(true);
    expect(excerptText("John 2:5")).toBe(passageText("John 2:5"));
  });

  test("splits passages into the translators' paragraphs", () => {
    const prose = blocks(passage("Luke 15:11–32").verses);
    expect(prose.map((b) => b.verses[0]!.verse)).toEqual([11, 20, 22, 25, 31]);
    expect(prose.every((b) => b.kind === "prose")).toBe(true);

    const poetry = blocks(passage("Psalm 23").verses);
    expect(poetry).toHaveLength(1);
    expect(poetry[0]!.kind).toBe("poetry");
    expect(poetry[0]!.verses).toHaveLength(6);
  });

  test("rejects verses that do not exist", () => {
    expect(() => passage("Jude 2:1")).toThrow();
    expect(() => passage("John 11:99")).toThrow();
  });

  test("checks quoted phrases, ignoring quote-mark style", () => {
    expect(phraseInPassage("Luke 15:17", "came to himself")).toBe(true);
    expect(phraseInPassage("Matthew 5:37", "let your 'Yes' be 'Yes'")).toBe(true);
    expect(phraseInPassage("Luke 15:20", "his father saw him … kissed him")).toBe(true);
    expect(phraseInPassage("Luke 15:20", "his father ignored him")).toBe(false);
    expect(phraseInPassage("Luke 15:20", "kissed him … his father saw him")).toBe(false);
  });
});
