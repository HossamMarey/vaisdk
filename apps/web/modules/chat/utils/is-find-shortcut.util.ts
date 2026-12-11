/** A letter of the Latin alphabet, as a keyboard layout that has one gives it. */
const LATIN_LETTER = /^[a-z]$/i;

/**
 * Whether a key press is Ctrl+F, or Cmd+F on an Apple device. A layout with no
 * Latin letters, such as Arabic, gives another letter for that key, so there
 * the physical key counts.
 */
export const isFindShortcut = ({
  key,
  code,
  ctrlKey,
  metaKey,
  altKey,
  shiftKey,
}: KeyboardEvent): boolean => {
  // On Apple devices Ctrl+F moves the cursor.
  const isApple = /Mac|iP(?:hone|ad|od)/.test(navigator.platform);

  if (altKey || shiftKey || (isApple ? !metaKey : !ctrlKey)) {
    return false;
  }
  return (
    key.toLowerCase() === "f" || (code === "KeyF" && !LATIN_LETTER.test(key))
  );
};
