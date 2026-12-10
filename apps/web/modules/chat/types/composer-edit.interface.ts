/** How the composer shows that it's editing, instead of writing a new Message. */
export interface ComposerEdit {
  /** Says what is being edited. */
  title: string;
  cancelLabel: string;
  /** Set when the edit is saved. Left out, it's sent. */
  saveLabel?: string | undefined;
  /** Ends the edit and changes nothing. */
  onCancel: () => void;
}
