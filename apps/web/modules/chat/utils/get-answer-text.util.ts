import type { ChatMessage } from "@sahm/shared";

/**
 * An Answer's text and nothing else: no Tool calls, Sources or notes. Where a
 * Tool call split the text, a blank line joins the stretches.
 */
export const getAnswerText = (answer: ChatMessage): string =>
  answer.parts
    .flatMap((part) => (part.type === "text" && part.text ? [part.text] : []))
    .join("\n\n");
