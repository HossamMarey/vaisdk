"use client";

import type { ComponentProps } from "react";

import { ToolCallCard } from "@/modules/tool-calls";

import { useOpenDetail } from "../hooks/use-open-detail";

type ChatToolCallProps = Omit<
  ComponentProps<typeof ToolCallCard>,
  "isOpen" | "onToggle"
> & {
  /** Names this Tool call among all those in the Conversation. */
  id: string;
};

/** A Tool call card that stays open once the person has opened it. */
export const ChatToolCall = ({ id, ...props }: ChatToolCallProps) => {
  const { isOpen, toggle } = useOpenDetail(id);

  return <ToolCallCard {...props} isOpen={isOpen} onToggle={toggle} />;
};
