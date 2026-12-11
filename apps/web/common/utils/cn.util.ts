import { createCn } from "cn/config";

import { tokens } from "@sahm/brand/tokens";

/**
 * The merger shadcn components and app code share. It has to be told the Brand
 * type sizes, or it reads `text-body-sm` as a color and drops it when a real
 * color follows.
 */
export const cn = createCn({
  extend: {
    theme: {
      spacing: Object.keys(tokens.spacing),
    },
    classGroups: {
      "font-size": [{ text: Object.keys(tokens.typography) }],
    },
  },
});
