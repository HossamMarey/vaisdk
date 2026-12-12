/**
 * What is selected in a plain box. `head` is where its caret is, which is the
 * earlier end of a selection made backwards.
 */
export const readBoxSelection = ({
  selectionStart,
  selectionEnd,
  selectionDirection,
}: HTMLTextAreaElement): { anchor: number; head: number } =>
  selectionDirection === "backward"
    ? { anchor: selectionEnd, head: selectionStart }
    : { anchor: selectionStart, head: selectionEnd };
