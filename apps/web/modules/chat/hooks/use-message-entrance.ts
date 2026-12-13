"use client";

import { useEffect, useState } from "react";

/**
 * Tracks which Messages have already been shown in this Conversation, so only
 * newly arrived Messages animate in — never ones already present on load, and
 * never a virtualised row that scrolls back into view. The list that uses this
 * can mount with the first Message already in it (the hero was there before),
 * so what counts as old is what the screen opened with, not what it mounts on.
 */
export const useMessageEntrance = (ids: string[], openedWith: string[]) => {
  const [seenIds] = useState(() => new Set(openedWith));

  useEffect(() => {
    for (const id of ids) {
      seenIds.add(id);
    }
  }, [ids, seenIds]);

  return (id: string): boolean => !seenIds.has(id);
};
