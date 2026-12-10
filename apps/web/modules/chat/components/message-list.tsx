import type { ChatMessage } from "@sahm/shared";

import { MessageItem } from "./message-item";

interface MessageListProps {
  messages: ChatMessage[];
  userMessageLabel: string;
  answerLabel: string;
  demoNote: string;
}

export const MessageList = ({
  messages,
  userMessageLabel,
  answerLabel,
  demoNote,
}: MessageListProps) => (
  <div className="flex flex-1 flex-col gap-lg">
    {messages.map((message) => (
      <MessageItem
        key={message.id}
        message={message}
        label={message.role === "user" ? userMessageLabel : answerLabel}
        demoNote={demoNote}
      />
    ))}
  </div>
);
