/** Whole words, with long ones cut up. */
const TOKEN = /\s*\S{1,6}|\s+/gu;

/**
 * Cuts text into pieces about the size of a Model's tokens, which is how a
 * Scripted answer is streamed. Joining them gives back the text.
 */
export const splitIntoTokens = (text: string): string[] =>
  text.match(TOKEN) ?? [];
