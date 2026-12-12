/**
 * How many of its first prose words decide a stretch of text's direction (the
 * settling rule). A tuning knob: the tests pin the rule, not this number.
 */
export const SETTLING_WORD_COUNT = 10;

/** A run of letters: a word, with the marks, digits and apostrophes inside it. */
export const WORD = /\p{L}[\p{L}\p{M}\p{N}_'’]*/gu;

/**
 * How many words that aren't Arabic make a line of plain text left to right,
 * when they outnumber its Arabic ones: more than the one or two English names
 * an Arabic line often opens with.
 */
export const LATIN_LEAD_WORD_COUNT = 3;
