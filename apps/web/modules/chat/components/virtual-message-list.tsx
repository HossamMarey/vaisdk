"use client";

import type { ReactNode, Ref } from "react";

import { useVirtualMessages } from "../hooks/use-virtual-messages";
import type { FollowScroll } from "../services/follow-scroll.service";
import type { MessageScroller } from "../types/message-scroller.interface";

interface VirtualMessageListProps {
  /** The Messages' ids, oldest first. */
  ids: string[];
  followScroll: FollowScroll;
  /** For taking the Conversation to a Message that isn't drawn. */
  scrollerRef?: Ref<MessageScroller> | undefined;
  renderMessage: (id: string) => ReactNode;
}

/**
 * The Conversation's Messages, only those near the view drawn. Scrolling
 * renders this and none of the Messages that stay.
 */
export const VirtualMessageList = ({
  ids,
  followScroll,
  scrollerRef,
  renderMessage,
}: VirtualMessageListProps) => {
  const { listRef, rows } = useVirtualMessages(ids, followScroll, scrollerRef);

  return (
    <div ref={listRef} role="list" className="flex flex-col">
      {rows.map(({ id, index, ref, spaceBefore, spaceAfter }) => (
        <div
          key={id}
          ref={ref}
          role="listitem"
          // Said here, because the other Messages may not be on the page.
          aria-posinset={index + 1}
          aria-setsize={ids.length}
          data-index={index}
          data-message-id={id}
          style={{ marginTop: spaceBefore, marginBottom: spaceAfter }}
          // The gap is inside the row, so it's part of the row's height.
          className={index > 0 ? "pt-xl" : undefined}
        >
          {renderMessage(id)}
        </div>
      ))}
    </div>
  );
};
