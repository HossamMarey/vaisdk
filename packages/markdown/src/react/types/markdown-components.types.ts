import type { Components, ExtraProps } from "hast-util-to-jsx-runtime";
import type { ComponentType, ReactNode } from "react";

/** What each of those components gets besides its HTML attributes: `node`. */
export type MarkdownElementProps = ExtraProps;

/** Props passed to the `citation-marker` component for `[n]` markers. */
export interface CitationElementProps extends MarkdownElementProps {
  "data-citation"?: string | undefined;
  children?: ReactNode;
}

/**
 * What draws each HTML element, by tag name. An element with none is drawn as
 * itself.
 */
export type MarkdownComponents = Partial<Components> & {
  "citation-marker"?: ComponentType<CitationElementProps> | undefined;
};
