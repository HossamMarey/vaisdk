const UP_KEYS = new Set(["ArrowUp", "PageUp", "Home"]);
const DOWN_KEYS = new Set(["ArrowDown", "PageDown", "End"]);

/** Which way this key press scrolls the page, if it scrolls it at all. */
export const getScrollKeyDirection = (
  { key, shiftKey, altKey }: KeyboardEvent,
  target: Element,
): "up" | "down" | undefined => {
  // In a text field these move the cursor.
  if (altKey || target.closest("input, textarea, select, [contenteditable]")) {
    return undefined;
  }
  if (key === " ") {
    // Space presses a button or a link instead.
    if (target.closest("button, a, summary, [role=button]")) {
      return undefined;
    }
    return shiftKey ? "up" : "down";
  }
  if (UP_KEYS.has(key)) {
    return "up";
  }
  return DOWN_KEYS.has(key) ? "down" : undefined;
};
