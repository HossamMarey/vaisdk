import { createStore } from "zustand/vanilla";

/** The edit under way: which Message or Queued message is in the composer. */
export interface MessageEdit {
  /** A Message already sent, or a Queued message. */
  target: "sent" | "queued";
  id: string;
  /** What the person was writing before, which comes back afterwards. */
  draft: string;
}

export interface MessageEditState {
  /** Unset when nothing is being edited. */
  edit: MessageEdit | undefined;
  /**
   * Starts an edit, in place of any other. `composerText` is set aside, unless
   * an earlier edit already set the person's draft aside.
   */
  start: (
    target: MessageEdit["target"],
    id: string,
    composerText: string,
  ) => void;
  /** Ends the edit, and gives back the one that was under way. */
  end: () => MessageEdit | undefined;
}

export const createMessageEditStore = () =>
  createStore<MessageEditState>()((set, get) => ({
    edit: undefined,
    start: (target, id, composerText) =>
      set(({ edit }) => ({
        edit: { target, id, draft: edit ? edit.draft : composerText },
      })),
    end: () => {
      const { edit } = get();
      set({ edit: undefined });
      return edit;
    },
  }));

export type MessageEditStore = ReturnType<typeof createMessageEditStore>;
