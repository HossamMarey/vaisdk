/**
 * The composer's draft: the plain text waiting to be sent. The editor and the
 * plain box both offer this, so nothing outside the composer cares which one is
 * there.
 */
export interface ComposerDraft {
  /** The text, character for character. */
  getText: () => string;
  /** Replaces the text and leaves the cursor at its end. */
  setText: (text: string) => void;
  focus: () => void;
}
