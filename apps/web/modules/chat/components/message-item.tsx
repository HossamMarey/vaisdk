import type { ChatMessage } from "@sahm/shared";

import { cn } from "@/common/utils/cn.util";

interface MessageItemProps {
  message: ChatMessage;
  /** Names the Message for screen readers. */
  label: string;
  /** Shown on an Answer that is only a sample, in the UI locale. */
  demoNote: string;
}

/** One Message, its parts in the order they arrived. */
export const MessageItem = ({ message, label, demoNote }: MessageItemProps) => (
  <article
    aria-label={label}
    className={cn(
      "whitespace-pre-wrap wrap-break-word",
      message.role === "user" && "self-end rounded-lg bg-muted p-lg",
    )}
  >
    {message.metadata?.isSampleAnswer && (
      <p role="note" dir="auto" className="text-body-sm text-muted-foreground">
        {demoNote}
      </p>
    )}
    {message.parts.map((part, index) =>
      part.type === "text" ? <p key={index}>{part.text}</p> : null,
    )}
  </article>
);
