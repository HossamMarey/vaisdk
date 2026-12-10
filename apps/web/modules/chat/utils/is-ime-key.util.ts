/** The key code a browser gives a key that the input method is using. */
const IME_KEY_CODE = 229;

/**
 * Whether a key press belongs to an input method, such as the Enter that
 * confirms a word. Safari can report that one with `isComposing` false, so its
 * key code counts too.
 */
export const isImeKey = ({ isComposing, keyCode }: KeyboardEvent): boolean =>
  isComposing || keyCode === IME_KEY_CODE;
