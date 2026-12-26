import type { SectionId } from "../content/sections.ts";

export interface SectionStrings {
  title: string;
  description: string;
  /** Sub-heading titles and descriptions, keyed by the ids in SECTION_GROUPS. */
  groups?: Record<string, { title: string; description: string }>;
}

export interface Strings {
  langName: string;
  tagline: string;
  description: string;
  skipToContent: string;
  nav: { label: string; browse: string; about: string };
  theme: { toDark: string; toLight: string; dark: string; light: string };
  home: {
    title: string;
    ask: string;
    explore: string;
    needsLabel: string;
    sectionsLabel: string;
    epigraph: string;
  };
  browse: { title: string; intro: string; tags: string };
  tags: {
    title: string;
    intro: string;
    tagged: (tag: string) => string;
    /** For search results; `titles` are the entries with the tag. */
    description: (tag: string, titles: string[]) => string;
    count: (n: number) => string;
  };
  entry: {
    back: (section: string) => string;
    readPassage: (label: string) => string;
    seeAlso: string;
    tags: string;
    sources: string;
    pager: string;
    previous: string;
    next: string;
  };
  section: { count: (n: number) => string; empty: string };
  notFound: { title: string; body: string; home: string };
  footer: { scripture: string; trademark: string };
  sections: Record<SectionId, SectionStrings>;
}

export const en: Strings = {
  langName: "English",
  tagline: "Scripture for what you are carrying today",
  description:
    "Bible stories, parables, miracles, prophecies and teaching, with context and commentary from the Orthodox Christian tradition.",
  skipToContent: "Skip to content",
  nav: { label: "Main", browse: "Browse", about: "About" },
  theme: {
    toDark: "Switch to dark theme",
    toLight: "Switch to light theme",
    dark: "Dark",
    light: "Light",
  },
  home: {
    title: "Lamp",
    ask: "What are you carrying today?",
    explore: "Or explore",
    needsLabel: "Needs",
    sectionsLabel: "Sections",
    epigraph: "Psalm 119:105",
  },
  browse: {
    title: "Browse",
    intro: "Every section of Lamp, and the topics that run through them.",
    tags: "Topics",
  },
  tags: {
    title: "Topics",
    intro: "Themes that run through the entries.",
    tagged: (tag) => `Topic: ${tag}`,
    description: (tag, titles) => {
      const shown = titles.slice(0, 4).join(", ");
      const more = titles.length > 4 ? " and more" : "";
      return `What Scripture says on the topic “${tag}”: ${shown}${more}.`;
    },
    count: (n) => (n === 1 ? "1 entry" : `${n} entries`),
  },
  entry: {
    back: (section) => `Back to ${section}`,
    readPassage: (label) => `Read ${label}`,
    seeAlso: "See also",
    tags: "Topics",
    sources: "Sources",
    pager: "More in this section",
    previous: "Previous",
    next: "Next",
  },
  section: {
    count: (n) => (n === 1 ? "1 entry" : `${n} entries`),
    empty: "Entries for this section are being written.",
  },
  notFound: {
    title: "Page not found",
    body: "The page you were looking for is not here. It may have moved.",
    home: "Go to the home page",
  },
  footer: {
    scripture:
      "Scripture quotations are from the World English Bible British Edition, which is in the public domain.",
    trademark: "“World English Bible” is a trademark of eBible.org.",
  },
  sections: {
    stories: {
      title: "Bible Stories",
      description:
        "From Creation to Pentecost: what happened, why it matters, and how the Church reads it.",
    },
    parables: {
      title: "Parables of Jesus",
      description:
        "What Christ taught in stories, the words He used, and what the Fathers heard in them.",
    },
    miracles: {
      title: "Miracles of Jesus",
      description:
        "Signs that reveal who He is: healings, nature miracles and raisings from the dead.",
    },
    theophanies: {
      title: "Theophanies",
      description:
        "Where God shows Himself: from the burning bush and Sinai to the Jordan, Tabor and Pentecost.",
    },
    "prophecies-and-types": {
      title: "Prophecies & Types",
      description:
        "Christ foreshadowed in the Old Testament, in the prophets’ words and in people, events and objects.",
      groups: {
        prophecies: {
          title: "Prophecies",
          description: "Spoken: what the prophets foretold of Christ.",
        },
        types: {
          title: "Types & Shadows",
          description:
            "Shown: people, events and objects that point forward to Christ and the Church.",
        },
      },
    },
    people: {
      title: "People of the Bible",
      description: "The lives that shaped the story, and where to find them in Scripture.",
    },
    genealogies: {
      title: "Genealogies",
      description: "The family lines of Scripture, and why they were written down.",
    },
    "end-times": {
      title: "End Times",
      description: "What has been revealed about the last things, and what has not.",
    },
    wisdom: {
      title: "Wisdom",
      description:
        "Practical counsel from Scripture for speech, work, money, friendship and the heart.",
    },
    "the-way": {
      title: "The Way",
      description:
        "Salvation and the Christian life: repentance, prayer, fasting, the sacraments and the virtues.",
    },
    needs: {
      title: "Needs",
      description: "Scripture and counsel for what you are carrying today.",
    },
  },
};
