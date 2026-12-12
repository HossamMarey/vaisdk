/** What decides where a plain box's characters land. */
const COPIED_PROPERTIES = [
  "box-sizing",
  "direction",
  "unicode-bidi",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "font-feature-settings",
  "font-kerning",
  "letter-spacing",
  "word-spacing",
  "line-height",
  "text-align",
  "text-indent",
  "text-transform",
  "tab-size",
  "white-space",
  "overflow-wrap",
  "word-break",
  "padding-left",
  "padding-right",
];

/**
 * How far a place in a plain box's text is across the box, from 0 at the left to
 * 1. A box doesn't say where its caret is, so its text is laid out again in a
 * hidden copy of it, with a mark at that place. Unset when nothing is laid out.
 */
export const measureBoxCaret = (
  box: HTMLTextAreaElement,
  offset: number,
): number | undefined => {
  const copy = document.createElement("div");
  const mark = document.createElement("span");
  mark.dataset["caretMarker"] = "";
  // A word joiner: it has no width, and doesn't part joined Arabic letters.
  mark.textContent = "\u2060";
  copy.append(box.value.slice(0, offset), mark, box.value.slice(offset));

  const styles = getComputedStyle(box);
  for (const property of COPIED_PROPERTIES) {
    copy.style.setProperty(property, styles.getPropertyValue(property));
  }
  copy.style.position = "absolute";
  copy.style.visibility = "hidden";
  copy.style.top = "0";
  copy.style.left = "0";
  copy.style.width = `${box.clientWidth}px`;

  document.body.append(copy);
  const frame = copy.getBoundingClientRect();
  const { left } = mark.getBoundingClientRect();
  copy.remove();

  return frame.width === 0
    ? undefined
    : Math.min(1, Math.max(0, (left - frame.left) / frame.width));
};
