"use client";

import { useEffect, useState } from "react";

/**
 * Tracks which Messages have already been shown in this Conversation, so only
 * newly arrived Messages animate in — never ones already present on load, and
 * never a virtualised row that scrolls back into view.
 */
export const useMessageEntrance = (ids: string[]) => {
  const [seenIds] = useState(() => new Set(ids));

  useEffect(() => {
    for (const id of ids) {
      seenIds.add(id);
    }
  }, [ids, seenIds]);

  return (id: string): boolean => !seenIds.has(id);
};
