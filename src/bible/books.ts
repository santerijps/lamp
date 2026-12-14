/**
 * Books of the Bible as they appear in the WEBBE verse-per-line file (data/webbe).
 * `code` is the eBible VPL book code, `name` is the display name, and `aliases`
 * are the extra spellings accepted in content references (case-insensitive).
 */
export interface Book {
  code: string;
  name: string;
  aliases: string[];
  testament: "OT" | "DC" | "NT";
}

const b = (
  code: string,
  name: string,
  testament: Book["testament"],
  aliases: string[] = [],
): Book => ({ code, name, testament, aliases });

export const BOOKS: Book[] = [
  b("GEN", "Genesis", "OT", ["Gen"]),
  b("EXO", "Exodus", "OT", ["Exod", "Ex"]),
  b("LEV", "Leviticus", "OT", ["Lev"]),
  b("NUM", "Numbers", "OT", ["Num"]),
  b("DEU", "Deuteronomy", "OT", ["Deut"]),
  b("JOS", "Joshua", "OT", ["Josh"]),
  b("JDG", "Judges", "OT", ["Judg"]),
  b("RUT", "Ruth", "OT"),
  b("1SA", "1 Samuel", "OT", ["1 Sam", "1 Kingdoms"]),
  b("2SA", "2 Samuel", "OT", ["2 Sam", "2 Kingdoms"]),
  b("1KI", "1 Kings", "OT", ["1 Kgs", "3 Kingdoms"]),
  b("2KI", "2 Kings", "OT", ["2 Kgs", "4 Kingdoms"]),
  b("1CH", "1 Chronicles", "OT", ["1 Chr", "1 Paralipomenon"]),
  b("2CH", "2 Chronicles", "OT", ["2 Chr", "2 Paralipomenon"]),
  b("EZR", "Ezra", "OT"),
  b("NEH", "Nehemiah", "OT", ["Neh"]),
  b("EST", "Esther", "OT", ["Esth"]),
  b("JOB", "Job", "OT"),
  b("PSA", "Psalm", "OT", ["Psalms", "Ps"]),
  b("PRO", "Proverbs", "OT", ["Prov"]),
  b("ECC", "Ecclesiastes", "OT", ["Eccl"]),
  b("SOL", "Song of Songs", "OT", ["Song of Solomon", "Song"]),
  b("ISA", "Isaiah", "OT", ["Isa"]),
  b("JER", "Jeremiah", "OT", ["Jer"]),
  b("LAM", "Lamentations", "OT", ["Lam"]),
  b("EZE", "Ezekiel", "OT", ["Ezek"]),
  b("DAN", "Daniel", "OT", ["Dan"]),
  b("HOS", "Hosea", "OT", ["Hos"]),
  b("JOE", "Joel", "OT"),
  b("AMO", "Amos", "OT"),
  b("OBA", "Obadiah", "OT", ["Obad"]),
  b("JON", "Jonah", "OT"),
  b("MIC", "Micah", "OT", ["Mic"]),
  b("NAH", "Nahum", "OT", ["Nah"]),
  b("HAB", "Habakkuk", "OT", ["Hab"]),
  b("ZEP", "Zephaniah", "OT", ["Zeph"]),
  b("HAG", "Haggai", "OT", ["Hag"]),
  b("ZEC", "Zechariah", "OT", ["Zech"]),
  b("MAL", "Malachi", "OT", ["Mal"]),
  b("TOB", "Tobit", "DC", ["Tob"]),
  b("JDT", "Judith", "DC", ["Jdt"]),
  b("ESG", "Esther (Greek)", "DC", ["Greek Esther"]),
  b("WIS", "Wisdom of Solomon", "DC", ["Wisdom", "Wis"]),
  b("SIR", "Sirach", "DC", ["Ecclesiasticus", "Sir"]),
  b("BAR", "Baruch", "DC", ["Bar"]),
  b("1MA", "1 Maccabees", "DC", ["1 Macc"]),
  b("2MA", "2 Maccabees", "DC", ["2 Macc"]),
  b("1ES", "1 Esdras", "DC"),
  b("PRM", "Prayer of Manasseh", "DC", ["Manasseh"]),
  b("PSX", "Psalm 151", "DC"),
  b("3MA", "3 Maccabees", "DC", ["3 Macc"]),
  b("4ES", "2 Esdras", "DC"),
  b("4MA", "4 Maccabees", "DC", ["4 Macc"]),
  b("DNG", "Daniel (Greek)", "DC", ["Greek Daniel"]),
  b("MAT", "Matthew", "NT", ["Matt", "Mt"]),
  b("MAR", "Mark", "NT", ["Mk"]),
  b("LUK", "Luke", "NT", ["Lk"]),
  b("JOH", "John", "NT", ["Jn"]),
  b("ACT", "Acts", "NT"),
  b("ROM", "Romans", "NT", ["Rom"]),
  b("1CO", "1 Corinthians", "NT", ["1 Cor"]),
  b("2CO", "2 Corinthians", "NT", ["2 Cor"]),
  b("GAL", "Galatians", "NT", ["Gal"]),
  b("EPH", "Ephesians", "NT", ["Eph"]),
  b("PHI", "Philippians", "NT", ["Phil"]),
  b("COL", "Colossians", "NT", ["Col"]),
  b("1TH", "1 Thessalonians", "NT", ["1 Thess"]),
  b("2TH", "2 Thessalonians", "NT", ["2 Thess"]),
  b("1TI", "1 Timothy", "NT", ["1 Tim"]),
  b("2TI", "2 Timothy", "NT", ["2 Tim"]),
  b("TIT", "Titus", "NT"),
  b("PHM", "Philemon", "NT", ["Phlm"]),
  b("HEB", "Hebrews", "NT", ["Heb"]),
  b("JAM", "James", "NT", ["Jas"]),
  b("1PE", "1 Peter", "NT", ["1 Pet"]),
  b("2PE", "2 Peter", "NT", ["2 Pet"]),
  b("1JO", "1 John", "NT", ["1 Jn"]),
  b("2JO", "2 John", "NT", ["2 Jn"]),
  b("3JO", "3 John", "NT", ["3 Jn"]),
  b("JUD", "Jude", "NT"),
  b("REV", "Revelation", "NT", ["Rev", "Apocalypse"]),
];

const byName = new Map<string, Book>();
for (const book of BOOKS) {
  for (const n of [book.name, book.code, ...book.aliases]) byName.set(n.toLowerCase(), book);
}

export function findBook(name: string): Book | undefined {
  return byName.get(name.trim().replace(/\.$/, "").toLowerCase());
}
