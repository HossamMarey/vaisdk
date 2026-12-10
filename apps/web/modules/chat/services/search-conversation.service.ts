/**
 * Finds text in the Conversation's data, so Messages that aren't on the page
 * are searched too. What it reads has to be what `get-match-ranges.util.ts`
 * reads from a drawn Message, so that the count and the highlights agree.
 */
import { getReadableText } from "@sahm/markdown";
import type { ChatMessage } from "@sahm/shared";

import { findCitedSource } from "@/modules/tool-calls";

import { collectSources } from "../utils/collect-sources.util";
import { findInText } from "../utils/find-in-text.util";
import {
  foldSearchText,
  type FoldedText,
} from "../utils/fold-search-text.util";

/** One place the text was found. */
export interface FindMatch {
  messageId: string;
  /** Which of that Message's matches it is, from 0. */
  ordinal: number;
}

/** A Message's words: its text, and nothing of its Reasoning or Tool calls. */
const readMessage = (
  message: ChatMessage,
  isStreaming: boolean,
): FoldedText[] => {
  // Only an Answer has Sources, so only its markers can be Citations.
  const sources =
    message.role === "assistant" ? collectSources(message) : undefined;
  const isCitation = sources
    ? (number: number) => findCitedSource(sources, number) !== undefined
    : undefined;

  return message.parts.flatMap((part, index) =>
    part.type === "text"
      ? getReadableText(part.text, {
          // Only the last part can still grow.
          isStreaming: isStreaming && index === message.parts.length - 1,
          isCitation,
        }).map(foldSearchText)
      : [],
  );
};

export interface ConversationSearch {
  /** Every match of `needle`, already folded, from the first Message on. */
  find: (
    messages: ChatMessage[],
    needle: string,
    /** The Answer that is still arriving, if one is. */
    streamingId: string | undefined,
  ) => FindMatch[];
}

/** Remembers each Message's words, which are read again only if it changes. */
export const createConversationSearch = (): ConversationSearch => {
  const read = new WeakMap<ChatMessage, FoldedText[]>();

  return {
    find: (messages, needle, streamingId) =>
      messages.flatMap((message) => {
        const isStreaming = message.id === streamingId;
        let pieces = isStreaming ? undefined : read.get(message);

        if (!pieces) {
          pieces = readMessage(message, isStreaming);
          if (!isStreaming) {
            read.set(message, pieces);
          }
        }
        const count = pieces.reduce(
          (total, piece) => total + findInText(piece, needle).length,
          0,
        );

        return Array.from({ length: count }, (_, ordinal) => ({
          messageId: message.id,
          ordinal,
        }));
      }),
  };
};
