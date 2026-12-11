/** Text as find compares it, and where each of its characters came from. */
export interface FoldedText {
  text: string;
  /** For each character of `text`, where it starts in the original. */
  starts: number[];
  /** And where it ends. */
  ends: number[];
}

/**
 * Marks that are written over or under a letter, in Arabic and in Latin
 * script: harakat and the rest of tashkeel, and accents.
 */
const DIACRITIC = /[̀-ͯؐ-ًؚ-ٰٟۖ-ۜ۟-۪ۤۧۨ-ۭ࣓-ࣿ]/g;
/** The stroke that stretches an Arabic word. */
const TATWEEL = /ـ/g;
/** Alef with madda or hamza, wasla, and the wavy and high-hamza forms. */
const ALEF_FORMS = /[آأإٱٲٳٵ]/g;
const ALEF = "ا";
const LATIN = /\p{Script=Latin}/u;
/** A character, with any marks written on it. */
const CLUSTER = /\P{Mn}\p{Mn}*|\p{Mn}+/gu;

const foldCluster = (cluster: string): string =>
  Array.from(
    // Composed, so that a letter and its hamza are one character, however
    // they were typed.
    cluster.normalize("NFC").replace(ALEF_FORMS, ALEF),
    // Only a Latin letter is taken apart: Arabic would lose the hamza on
    // waw and yeh, which makes them other letters.
    (character) =>
      LATIN.test(character) ? character.normalize("NFD") : character,
  )
    .join("")
    .replace(DIACRITIC, "")
    .replace(TATWEEL, "")
    .toLowerCase();

/**
 * Folds text for comparing: diacritics, tatweel and case don't count, every
 * form of alef is one letter, and a run of spaces is one space.
 */
export const foldSearchText = (original: string): FoldedText => {
  const folded: FoldedText = { text: "", starts: [], ends: [] };

  for (const { 0: cluster, index } of original.matchAll(CLUSTER)) {
    const end = index + cluster.length;

    if (/\s/.test(cluster)) {
      // A run of spaces is one, and there is none at the start.
      if (folded.text !== "" && !folded.text.endsWith(" ")) {
        append(folded, " ", index, end);
      }
      continue;
    }
    const text = foldCluster(cluster);

    if (text !== "") {
      append(folded, text, index, end);
    } else if (folded.ends.length > 0) {
      // What's left out, such as tatweel, belongs to the letter before it.
      folded.ends[folded.ends.length - 1] = end;
    }
  }
  if (folded.text.endsWith(" ")) {
    folded.text = folded.text.slice(0, -1);
  }
  return folded;
};

const append = (
  folded: FoldedText,
  text: string,
  start: number,
  end: number,
) => {
  folded.text += text;
  for (let unit = 0; unit < text.length; unit++) {
    folded.starts[folded.text.length - text.length + unit] = start;
    folded.ends[folded.text.length - text.length + unit] = end;
  }
};
