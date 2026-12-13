import type {
  MascotCaret,
  MascotConversation,
  MascotListener,
  MascotValues,
} from "../types/mascot-signals.types";

/**
 * The channel between the chat and whatever draws the Mascot. It isn't React
 * state, so telling it something renders nothing. Its functions can be passed
 * around on their own.
 */
export interface MascotSignals {
  /** The values now. A new object after each change. */
  read: () => Readonly<MascotValues>;
  /** Returns what ends it. Start from `read`: only changes are told. */
  subscribe: (listener: MascotListener) => () => void;
  setFocused: (isFocused: boolean) => void;
  setEmpty: (isEmpty: boolean) => void;
  setCaret: (caret: MascotCaret) => void;
  setConversation: (conversation: MascotConversation) => void;
  /** For each character or other edit the person makes to the draft. */
  noteTyping: () => void;
  /** Fires `send`, which ends the typing. */
  send: () => void;
  /** Fires `flip`, for a UI locale switch. */
  flip: () => void;
}
