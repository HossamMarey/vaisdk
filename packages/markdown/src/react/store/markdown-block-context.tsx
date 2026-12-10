import { createContext } from "react";

import type { MarkdownBlockInfo } from "../types/markdown-block-info.interface";

export const MarkdownBlockContext = createContext<
  MarkdownBlockInfo | undefined
>(undefined);
