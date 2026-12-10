import type { ChatRequestMessage } from "../chat/chat-request.schema";
import { QUADRATIC_FORMULA_ANSWER } from "./quadratic-formula-answer.const";
import type { ScriptedAnswer } from "./scripted-answer.schema";
import { SCRIPTED_ANSWERS } from "./scripted-answers.const";

/** Picks the Scripted answer for a Conversation. Pure: no state is kept. */
export type ChooseScriptedAnswer = (
  messages: readonly ChatRequestMessage[],
) => ScriptedAnswer;

const getLastUserText = (messages: readonly ChatRequestMessage[]): string => {
  const lastUser = [...messages]
    .reverse()
    .find((message) => message.role === "user");

  if (!lastUser) {
    return "";
  }

  return lastUser.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("")
    .trim();
};

/** Exact prompt match, falling back to the quadratic formula until #20 lands choosing rules. */
export const chooseScriptedAnswer: ChooseScriptedAnswer = (messages) => {
  const prompt = getLastUserText(messages);
  const exactMatch = SCRIPTED_ANSWERS.find(
    (answer) => answer.prompt === prompt,
  );

  return exactMatch ?? QUADRATIC_FORMULA_ANSWER;
};
