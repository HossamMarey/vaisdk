"use client";

import type { Chat } from "@ai-sdk/react";
import { type RefObject, useCallback } from "react";
import { useStore } from "zustand";

import type { ChatMessage } from "@sahm/shared";

import { sendNextQueued } from "../services/send-next-queued.service";
import type {
  MessageEdit,
  MessageEditStore,
} from "../store/message-edit-store";
import type { MessageQueueStore } from "../store/message-queue-store";
import type { ComposerDraft } from "../types/composer-draft.interface";
import { getAnswerText } from "../utils/get-answer-text.util";

interface UseMessageEditOptions {
  chat: Chat<ChatMessage>;
  queue: MessageQueueStore;
  store: MessageEditStore;
  draftRef: RefObject<ComposerDraft | null>;
}

export interface UseMessageEditResult {
  /** Unset when nothing is being edited. */
  edit: MessageEdit | undefined;
  /** Puts a sent Message in the composer. The same function every render. */
  editMessage: (id: string) => void;
  /** Puts a Queued message in the composer. */
  editQueued: (id: string) => void;
  /**
   * Ends the edit with `text`: a sent Message is sent again in its place, and a
   * Queued message is saved where it is.
   */
  submit: (text: string) => void;
  /** Ends the edit and changes nothing. */
  cancel: () => void;
  /** Removes a Queued message, which ends its edit. */
  removeQueued: (id: string) => void;
}

/** Editing in the composer: what goes in it, and what happens to it after. */
export const useMessageEdit = ({
  chat,
  queue,
  store,
  draftRef,
}: UseMessageEditOptions): UseMessageEditResult => {
  const edit = useStore(store, (state) => state.edit);

  /** A Queued message whose turn came during an edit goes once it can. */
  const sendWaiting = useCallback(() => {
    if (chat.status !== "submitted" && chat.status !== "streaming") {
      sendNextQueued(chat, queue, store);
    }
  }, [chat, queue, store]);

  /** Puts `text` in the composer to be changed, setting the draft aside. */
  const begin = useCallback(
    (target: MessageEdit["target"], id: string, text: string) => {
      const draft = draftRef.current;

      if (!draft) {
        return;
      }
      const current = store.getState().edit;

      // Asked for again, it keeps the changes made so far.
      if (current?.target !== target || current.id !== id) {
        store.getState().start(target, id, draft.getText());
        draft.setText(text);
        // The edit this one replaced may have held the queue back.
        sendWaiting();
      }
      draft.focus();
    },
    [store, draftRef, sendWaiting],
  );
  const editMessage = useCallback(
    (id: string) => {
      const message = chat.messages.find((candidate) => candidate.id === id);

      if (message) {
        begin("sent", id, getAnswerText(message));
      }
    },
    [chat, begin],
  );
  const editQueued = (id: string) => {
    const queued = queue
      .getState()
      .messages.find((candidate) => candidate.id === id);

    if (queued) {
      begin("queued", id, queued.text);
    }
  };
  /** Ends the edit, and gives the person their draft back. */
  const finish = () => {
    const ended = store.getState().end();

    if (ended) {
      draftRef.current?.setText(ended.draft);
      draftRef.current?.focus();
    }
  };
  const submit = (text: string) => {
    const current = store.getState().edit;

    if (!current) {
      return;
    }
    if (current.target === "queued") {
      queue.getState().update(current.id, text);
      finish();
      sendWaiting();
      return;
    }
    finish();
    // The Message changes, and everything after it goes.
    void chat.sendMessage({ text, messageId: current.id });
  };
  const cancel = () => {
    finish();
    sendWaiting();
  };
  const removeQueued = (id: string) => {
    queue.getState().remove(id);
    const current = store.getState().edit;

    if (current?.target === "queued" && current.id === id) {
      cancel();
    }
  };

  return { edit, editMessage, editQueued, submit, cancel, removeQueued };
};
