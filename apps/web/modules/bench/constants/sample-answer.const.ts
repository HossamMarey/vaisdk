import { splitBlocks } from "@sahm/markdown";
import { LONG_ANSWER, splitIntoTokens } from "@sahm/shared/demo";

/** The long Scripted answer, which is what every run streams. */
export const SAMPLE_TEXT = LONG_ANSWER.steps.map(({ text }) => text).join("");

export const SAMPLE_TOKENS = splitIntoTokens(SAMPLE_TEXT);

export const SAMPLE_BLOCKS = splitBlocks(SAMPLE_TEXT);
