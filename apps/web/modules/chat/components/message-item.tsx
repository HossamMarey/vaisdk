import type { ChatMessage } from "@sahm/shared";

import { cn } from "@/common/utils/cn.util";
import type { Locale } from "@/config/locales.const";
import {
  SourcesList,
  ToolCallCard,
  type SourceLink,
  type ToolCallStatus,
} from "@/modules/tool-calls";

interface MessageItemProps {
  message: ChatMessage;
  locale: Locale;
  /** Names the Message for screen readers. */
  label: string;
  /** Shown on an Answer that is only a sample, in the UI locale. */
  demoNote: string;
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

/** One Message, its parts in the order they arrived. */
export const MessageItem = ({
  message,
  locale,
  label,
  demoNote,
  isStreaming = false,
}: MessageItemProps) => {
  const isUser = message.role === "user";
  const sources = isUser ? [] : collectSources(message);

  return (
    <article
      dir="auto"
      aria-label={label}
      className={cn(
        "min-w-0 space-y-md wrap-break-word text-start font-body-md text-body-md leading-body-md tracking-body-md text-on-surface rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar rtl:tracking-body-md-ar",
        isUser
          ? "max-w-5/6 self-end rounded-lg bg-surface-muted p-lg"
          : "w-full bg-surface py-sm",
      )}
    >
      {message.metadata?.isSampleAnswer && (
        <p
          role="note"
          dir="auto"
          className="text-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
        >
          {demoNote}
        </p>
      )}
      {message.parts.map((part, index) => {
        if (part.type === "text") {
          return (
            <p key={index} className="whitespace-pre-wrap">
              {part.text}
            </p>
          );
        }

        if (part.type === "tool-webSearch") {
          const status = getToolCallStatus(part.state, isStreaming);
          const query = part.input?.query;
          const sourceCount =
            part.state === "output-available"
              ? part.output.sources.length
              : undefined;
          const errorText =
            part.state === "output-error" ? part.errorText : undefined;

          return (
            <ToolCallCard
              key={part.toolCallId}
              status={status}
              locale={locale}
              {...(query !== undefined ? { query } : {})}
              {...(sourceCount !== undefined ? { sourceCount } : {})}
              {...(errorText !== undefined ? { errorText } : {})}
            />
          );
        }

        return null;
      })}
      <SourcesList sources={sources} locale={locale} />
    </article>
  );
};
