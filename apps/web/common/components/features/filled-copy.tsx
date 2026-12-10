import type { ReactNode } from "react";

interface FilledCopyProps {
  /** Copy with one placeholder, such as "{provider} API key". */
  template: string;
  /**
   * What goes in its place. A name or number goes in a `<bdi>`, so that it
   * can't reorder the words around it in the other direction.
   */
  children: ReactNode;
}

/** Copy with an element where its placeholder is. */
export const FilledCopy = ({ template, children }: FilledCopyProps) => {
  const [before, after] = template.split(/\{\w+\}/);

  return (
    <>
      {before}
      {children}
      {after}
    </>
  );
};
