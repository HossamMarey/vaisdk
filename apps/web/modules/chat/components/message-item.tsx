import { AI_SETTINGS_COPY, CHAT_COPY } from "@sahm/i18n";
import { Markdown, type MarkdownComponents } from "@sahm/markdown/react";
import type { ChatMessage } from "@sahm/shared";

import { MARKDOWN_COMPONENTS } from "@/common/components/features/markdown/markdown-components";
import { Button } from "@/common/components/ui/button";
import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";
import {
  SourceChip,
  SourcesList,
  SourcesProvider,
  type SourceLink,
  type ToolCallStatus,
} from "@/modules/tool-calls";

import { getMessageLang } from "../utils/get-message-lang.util";
import { isVisiblePart } from "../utils/has-visible-part.util";
import { ChatToolCall } from "./chat-tool-call";
import { FoldableUserMessage } from "./foldable-user-message";
import { ReasoningBlock } from "./reasoning-block";

interface MessageItemProps {
  message: ChatMessage;
  locale: Locale;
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

const collectSources = (message: ChatMessage): SourceLink[] => {
  const snippetsByUrl = new Map<string, string>();

  for (const part of message.parts) {
    if (part.type === "tool-webSearch" && part.state === "output-available") {
      for (const source of part.output.sources) {
        snippetsByUrl.set(source.url, source.snippet);
      }
    }
  }

  const seenUrls = new Set<string>();
  const sources: SourceLink[] = [];

  for (const part of message.parts) {
    if (part.type !== "source-url" || seenUrls.has(part.url)) {
      continue;
    }
    seenUrls.add(part.url);
    const snippet = snippetsByUrl.get(part.url);

    sources.push({
      id: part.sourceId,
      url: part.url,
      title: part.title ?? part.url,
      ...(snippet !== undefined ? { snippet } : {}),
    });
  }

  return sources;
};

const ANSWER_MARKDOWN_COMPONENTS: MarkdownComponents = {
  ...MARKDOWN_COMPONENTS,
  "citation-marker": SourceChip,
};

/** One Message, its parts in the order they arrived. */
export const MessageItem = ({
  message,
  locale,
  onConnectAi,
  isStreaming = false,
}: MessageItemProps) => {
  const isUser = message.role === "user";
  const sources = isUser ? [] : collectSources(message);
  const copy = CHAT_COPY[locale];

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
          components={isUser ? MARKDOWN_COMPONENTS : ANSWER_MARKDOWN_COMPONENTS}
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
          label={copy.reasoningLabel}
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

  return (
    <article
      dir="auto"
      // Picks the typography; `dir="auto"` alone can't be styled in every browser.
      lang={getMessageLang(message, isStreaming)}
      aria-label={isUser ? copy.userMessageLabel : copy.answerLabel}
      className={cn(
        "min-w-0 space-y-md wrap-break-word text-start font-body-md text-body-md leading-body-md tracking-body-md text-on-surface rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar rtl:tracking-body-md-ar",
        isUser
          ? "max-w-5/6 self-end rounded-lg bg-surface-muted p-lg"
          : "w-full bg-surface py-sm",
      )}
    >
      {message.metadata?.isSampleAnswer && (
        <div
          role="note"
          lang={locale}
          dir={LOCALE_DIRECTIONS[locale]}
          className="flex flex-wrap items-baseline gap-x-sm gap-y-xs"
        >
          <p className="font-body-sm text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar">
            {copy.demoNote}
          </p>
          {onConnectAi ? (
            <Button
              type="button"
              variant="link"
              size="sm"
              onClick={onConnectAi}
              className="h-auto p-0 font-label text-label leading-label rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
            >
              {AI_SETTINGS_COPY[locale].connectAiLabel}
            </Button>
          ) : null}
        </div>
      )}
      {isUser ? (
        <FoldableUserMessage messageId={message.id} locale={locale}>
          {parts}
        </FoldableUserMessage>
      ) : (
        parts
      )}
      <SourcesList sources={sources} locale={locale} />
    </article>
  );
};
