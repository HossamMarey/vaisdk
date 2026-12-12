import { useTranslations } from "next-intl";

import { Markdown, type MarkdownComponents } from "@sahm/markdown/react";
import type { ChatMessage, TextDir } from "@sahm/shared";

import {
  MARKDOWN_BLOCK_CLASS,
  MARKDOWN_COMPONENTS,
} from "@/common/components/features/markdown/markdown-components";
import { Bubble, BubbleContent } from "@/common/components/ui/bubble";
import { Button } from "@/common/components/ui/button";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";
import {
  SourceChip,
  SourcesList,
  SourcesProvider,
  type SourceLink,
  type ToolCallStatus,
} from "@/modules/tool-calls";

import { collectSources } from "../utils/collect-sources.util";
import { getPartDirs } from "../utils/get-part-dirs.util";
import { isVisiblePart } from "../utils/has-visible-part.util";
import { ChatToolCall } from "./chat-tool-call";
import { FoldableUserMessage } from "./foldable-user-message";
import { ReasoningBlock } from "./reasoning-block";
import { UserParagraph } from "./user-paragraph";

interface MessageItemProps {
  message: ChatMessage;
  locale: Locale;
  /**
   * The direction before this Message: the Message an Answer answers ends in it.
   * Left out, it's the **UI locale**'s.
   */
  inheritedDir?: TextDir;
  /** Offered on a sample Answer's note, when there's a way to connect one. */
  onConnectAi?: (() => void) | undefined;
  isStreaming?: boolean;
}

const getToolCallStatus = (
  state: string,
  isStreaming: boolean,
): ToolCallStatus => {
  if (state === "output-available") {
    return "done";
  }
  if (state === "output-error") {
    return "error";
  }

  return isStreaming ? "pending" : "stopped";
};

const ANSWER_MARKDOWN_COMPONENTS: MarkdownComponents = {
  ...MARKDOWN_COMPONENTS,
  "citation-marker": SourceChip,
};

const USER_MARKDOWN_COMPONENTS: MarkdownComponents = {
  ...MARKDOWN_COMPONENTS,
  p: UserParagraph,
};

/** One Message, its parts in the order they arrived. */
export const MessageItem = ({
  message,
  locale,
  inheritedDir = LOCALE_DIRECTIONS[locale],
  onConnectAi,
  isStreaming = false,
}: MessageItemProps) => {
  const isUser = message.role === "user";
  const sources = isUser ? [] : collectSources(message);
  const t = useTranslations("chat");
  const tAi = useTranslations("aiSettings");
  const { before } = getPartDirs(message, inheritedDir, isStreaming);

  const parts = message.parts.map((part, index) => {
    if (part.type === "text") {
      const text = (
        <Markdown
          key={index}
          text={part.text}
          // Only the last part can still grow.
          isStreaming={isStreaming && index === message.parts.length - 1}
          // The person's own lines stay as they typed them.
          shouldKeepLineBreaks={isUser}
          inheritedDir={before[index] ?? inheritedDir}
          blockClassName={MARKDOWN_BLOCK_CLASS}
          components={
            isUser ? USER_MARKDOWN_COMPONENTS : ANSWER_MARKDOWN_COMPONENTS
          }
        />
      );

      // Only an Answer has Sources, so only its markers become Citations.
      return isUser ? (
        text
      ) : (
        <SourcesProvider key={index} sources={sources} locale={locale}>
          {text}
        </SourcesProvider>
      );
    }

    if (part.type === "reasoning" && isVisiblePart(part)) {
      // Still thinking until something follows the Reasoning.
      const isThinking =
        isStreaming && !message.parts.slice(index + 1).some(isVisiblePart);

      return (
        <ReasoningBlock
          key={index}
          id={`${message.id}:reasoning-${index}`}
          text={part.text}
          locale={locale}
          label={t("reasoningLabel")}
          isThinking={isThinking}
        />
      );
    }

    if (part.type === "tool-webSearch") {
      const status = getToolCallStatus(part.state, isStreaming);
      const query = part.input?.query;
      const toolSources: SourceLink[] | undefined =
        part.state === "output-available"
          ? part.output.sources.map((source, sourceIndex) => ({
              id: `${part.toolCallId}-${sourceIndex}`,
              url: source.url,
              title: source.title,
              snippet: source.snippet,
            }))
          : undefined;

      return (
        <ChatToolCall
          key={part.toolCallId}
          id={`${message.id}:${part.toolCallId}`}
          status={status}
          locale={locale}
          {...(query !== undefined ? { query } : {})}
          {...(toolSources !== undefined ? { sources: toolSources } : {})}
        />
      );
    }

    return null;
  });

  if (isUser) {
    return (
      <Bubble variant="muted" align="end" className="max-w-5/6">
        <BubbleContent
          asChild
          className="space-y-md rounded-lg border-0 p-lg text-start font-body-md text-body-md leading-body-md tracking-body-md text-on-surface rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar rtl:tracking-body-md-ar"
        >
          <article aria-label={t("userMessageLabel")}>
            <FoldableUserMessage messageId={message.id} locale={locale}>
              {parts}
            </FoldableUserMessage>
          </article>
        </BubbleContent>
      </Bubble>
    );
  }

  return (
    <article
      aria-label={t("answerLabel")}
      className="w-full min-w-0 space-y-md bg-surface py-sm wrap-break-word text-start font-body-md text-body-md leading-body-md tracking-body-md text-on-surface rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar rtl:tracking-body-md-ar"
    >
      {message.metadata?.isSampleAnswer && (
        <div
          role="note"
          lang={locale}
          dir={LOCALE_DIRECTIONS[locale]}
          className="flex flex-wrap items-baseline gap-x-sm gap-y-xs"
        >
          <p className="font-body-sm text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar">
            {t("demoNote")}
          </p>
          {onConnectAi ? (
            <Button
              type="button"
              variant="link"
              size="sm"
              onClick={onConnectAi}
              className="h-auto p-0 font-label text-label leading-label rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
            >
              {tAi("connectAiLabel")}
            </Button>
          ) : null}
        </div>
      )}
      {parts}
      <SourcesList sources={sources} locale={locale} />
    </article>
  );
};
