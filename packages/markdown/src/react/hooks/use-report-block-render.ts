import { useLayoutEffect } from "react";

import type { BlockRenderListener } from "../types/block-render-listener.types";

/** Tells `onBlockRender` each time the component calling this has rendered. */
export const useReportBlockRender = (
  key: number,
  isLive: boolean,
  onBlockRender: BlockRenderListener | undefined,
): void => {
  // No dependencies: every render counts, also one that changes nothing.
  useLayoutEffect(() => {
    onBlockRender?.(key, isLive);
  });
};
