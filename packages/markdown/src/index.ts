/**
 * The streaming Markdown engine's core, imported as `@sahm/markdown`. It has no
 * React or browser code, so the mobile app can use it too (ADR 0005). The React
 * renderer is `@sahm/markdown/react`.
 */
export {
  chartSpecSchema,
  parseChartSpec,
  type ChartSeries,
  type ChartSpec,
} from "./schemas/chart-spec.schema";
export type { Block } from "./types/block.types";
export { findOpenFence } from "./utils/find-open-fence.util";
export { getReadableText } from "./utils/get-readable-text.util";
export { readProseText } from "./utils/read-prose-text.util";
export { rehypeCitations } from "./utils/rehype-citations.util";
export { repairIncomplete } from "./utils/repair-incomplete.util";
export { splitBlocks } from "./utils/split-blocks.util";
