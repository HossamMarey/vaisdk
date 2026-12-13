import { createCn } from "cn/config";

import { tokens } from "@sahm/brand/tokens";

const durations = Object.keys(tokens.motion.durations);

/**
 * The merger shadcn components and app code share. It has to be told the Brand
 * type sizes, or it reads `text-body-sm` as a color and drops it when a real
 * color follows. It has to be told the Motion tokens too, or it keeps both of
 * `duration-micro duration-enter`.
 */
export const cn = createCn({
  extend: {
    theme: {
      spacing: Object.keys(tokens.spacing),
      ease: Object.keys(tokens.motion.easings),
    },
    classGroups: {
      "font-size": [{ text: Object.keys(tokens.typography) }],
      duration: [{ duration: durations }],
      delay: [{ delay: durations }],
    },
  },
});
