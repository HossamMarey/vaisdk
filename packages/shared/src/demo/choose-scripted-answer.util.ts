import type { ChatRequestMessage } from "../chat/chat-request.schema";
import { QUADRATIC_FORMULA_ANSWER } from "./quadratic-formula-answer.const";
import type { ScriptedAnswer } from "./scripted-answer.schema";

/** Picks the Scripted answer for a Conversation. Pure: no state is kept. */
export type ChooseScriptedAnswer = (
  messages: readonly ChatRequestMessage[],
) => ScriptedAnswer;

/** Every Message gets the quadratic formula until there are more answers. */
export const chooseScriptedAnswer: ChooseScriptedAnswer = () =>
  QUADRATIC_FORMULA_ANSWER;
