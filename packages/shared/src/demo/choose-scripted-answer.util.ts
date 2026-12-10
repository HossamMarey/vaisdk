import type { ChatRequestMessage } from "../chat/chat-request.schema";
import type { ScriptedAnswer } from "./scripted-answer.schema";
import { SCRIPTED_ANSWERS } from "./scripted-answers.const";

export interface ScriptedAnswerChoice {
  answer: ScriptedAnswer;
  /** False when the answer stands in for a question it wasn't written for. */
  isExactMatch: boolean;
}

/** Picks the Scripted answer for a Conversation. Pure: no state is kept. */
export type ChooseScriptedAnswer = (
  messages: readonly ChatRequestMessage[],
) => ScriptedAnswerChoice;

/** Ignores case and extra spaces. */
const normalize = (text: string) =>
  text.trim().replace(/\s+/g, " ").toLowerCase();

const getText = ({ parts }: ChatRequestMessage) =>
  parts
    .map((part) =>
      part.type === "text" && "text" in part ? String(part.text) : "",
    )
    .join(" ");

/** A letter, a mark on one, or a digit: what a word is made of. */
const WORD_CHARACTER = String.raw`[\p{L}\p{M}\p{N}]`;

/** Arabic writes words such as "and", "in" and "the" onto the next word. */
const ARABIC_PREFIX = "[وف]?(?:لل|[بكل]?(?:ال)?)";

/** Whole words only, also in the plural: "component" finds "components". */
const hasKeyword = (question: string, keyword: string) => {
  const escaped = normalize(keyword).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return new RegExp(
    `(?<!${WORD_CHARACTER})${ARABIC_PREFIX}${escaped}s?(?!${WORD_CHARACTER})`,
    "u",
  ).test(question);
};

/** The script with the most keywords in the question; the first one on a tie. */
const findClosest = (question: string): ScriptedAnswer | undefined => {
  let closest: ScriptedAnswer | undefined;
  let mostMatches = 0;

  for (const answer of SCRIPTED_ANSWERS) {
    const matches = answer.keywords.filter((keyword) =>
      hasKeyword(question, keyword),
    ).length;

    if (matches > mostMatches) {
      closest = answer;
      mostMatches = matches;
    }
  }
  return closest;
};

const ARABIC_LETTER = /(?=\p{L})\p{Script=Arabic}/u;

/**
 * The scripts in the question's language, one after another as the person's
 * Messages add up.
 */
const takeTurn = (question: string, messageCount: number): ScriptedAnswer => {
  const language = ARABIC_LETTER.test(question) ? "ar" : "en";
  const scripts = SCRIPTED_ANSWERS.filter(
    (answer) => answer.language === language,
  );

  return scripts[(messageCount - 1) % scripts.length] ?? SCRIPTED_ANSWERS[0];
};

/**
 * By the person's last Message: the script whose prompt it is, or else the one
 * whose keywords it matches best, or else the next one in its language.
 */
export const chooseScriptedAnswer: ChooseScriptedAnswer = (messages) => {
  const sent = messages.filter((message) => message.role === "user");
  const last = sent.at(-1);
  const question = last ? normalize(getText(last)) : "";
  const exact = SCRIPTED_ANSWERS.find(
    (answer) => normalize(answer.prompt) === question,
  );

  if (exact) {
    return { answer: exact, isExactMatch: true };
  }
  return {
    answer: findClosest(question) ?? takeTurn(question, sent.length),
    isExactMatch: false,
  };
};
