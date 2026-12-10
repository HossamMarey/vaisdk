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
export const MessageItem = ({ message, label, demoNote }: MessageItemProps) => {
  const isUser = message.role === "user";

  return (
    <article
      dir="auto"
      aria-label={label}
      className={cn(
        "min-w-0 space-y-md whitespace-pre-wrap wrap-break-word text-start font-body-md text-body-md leading-body-md tracking-body-md text-on-surface rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar rtl:tracking-body-md-ar",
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
      {message.parts.map((part, index) =>
        part.type === "text" ? <p key={index}>{part.text}</p> : null,
      )}
    </article>
  );
};
