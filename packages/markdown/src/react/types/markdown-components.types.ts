import type { Components, ExtraProps } from "hast-util-to-jsx-runtime";

/**
 * What draws each HTML element, by tag name. An element with none is drawn as
 * itself.
 */
export type MarkdownComponents = Partial<Components>;

/** What each of those components gets besides its HTML attributes: `node`. */
export type MarkdownElementProps = ExtraProps;
