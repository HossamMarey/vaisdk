// The Scripted answers stay on the server, and out of every page's scripts.
import "server-only";

import type { ChatMessage } from "@sahm/shared";
import { SCRIPTED_ANSWERS } from "@sahm/shared/demo";
import type { ScriptedAnswer } from "@sahm/shared/demo";

import { LONG_USER_MESSAGES } from "../constants/long-user-messages.const";

/** A question and its Answer each, so twice as many Messages. */
const EXCHANGE_COUNT = 100;
/**
 * How often the person's question is a long one. It shares no divisor with the
 * number of Scripted answers, so long ones turn up in both languages.
 */
const LONG_QUESTION_EVERY = 7;

/** A Scripted answer's steps, as the parts its replay would have left. */
const toAnswerParts = (
  { steps }: ScriptedAnswer,
  messageId: string,
): ChatMessage["parts"] =>
  steps.flatMap((step, index): ChatMessage["parts"] => {
    if (step.type === "text") {
      return [{ type: "text", text: step.text, state: "done" }];
    }
    const toolCallId = `${messageId}-${index}`;
    const call = {
      type: `tool-${step.toolName}`,
      toolCallId,
      input: step.input,
    } as const;

    if ("error" in step) {
      return [{ ...call, state: "output-error", errorText: step.error }];
    }
    return [
      { ...call, state: "output-available", output: step.result },
      ...step.result.sources.map(({ url, title }, sourceIndex) => ({
        type: "source-url" as const,
        sourceId: `${toolCallId}-source-${sourceIndex}`,
        url,
        title,
      })),
    ];
  });

const toExchange = (
  answer: ScriptedAnswer,
  index: number,
): [ChatMessage, ChatMessage] => {
  const isLong = index % LONG_QUESTION_EVERY === LONG_QUESTION_EVERY - 1;
  const answerId = `long-conversation-answer-${index}`;

  return [
    {
      id: `long-conversation-question-${index}`,
      role: "user",
      parts: [
        {
          type: "text",
          text: isLong ? LONG_USER_MESSAGES[answer.language] : answer.prompt,
        },
      ],
    },
    {
      id: answerId,
      role: "assistant",
      parts: toAnswerParts(answer, answerId),
    },
  ];
};

/**
 * A long Conversation, for trying long history without writing it: the
 * Scripted answers taking turns, with a long question now and then.
 */
export const buildLongConversation = (): ChatMessage[] =>
  Array.from({ length: EXCHANGE_COUNT }, (_, index) =>
    toExchange(
      // The remainder is always a position in the list, which is never empty.
      SCRIPTED_ANSWERS[index % SCRIPTED_ANSWERS.length]!,
      index,
    ),
  ).flat();
