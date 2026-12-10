import type { Components } from "hast-util-to-jsx-runtime";

/**
 * What draws each HTML element, by tag name. An element with none is drawn as
 * itself. Each component also gets its HTML tree node, as `node`.
 */
export type MarkdownComponents = Partial<Components>;
