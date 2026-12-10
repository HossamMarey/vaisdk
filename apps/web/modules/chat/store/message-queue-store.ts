import { generateId } from "ai";
import { createStore } from "zustand/vanilla";

export interface QueuedMessage {
  id: string;
  text: string;
}

export interface MessageQueueState {
  /** The Queued messages, next one first. */
  messages: QueuedMessage[];
  add: (text: string) => void;
  remove: (id: string) => void;
  /** Takes the next one out of the queue, to be sent. */
  takeNext: () => QueuedMessage | undefined;
}

/** The Queued messages. They live only in memory, so a reload drops them. */
export const createMessageQueueStore = () =>
  createStore<MessageQueueState>()((set, get) => ({
    messages: [],
    add: (text) =>
      set(({ messages }) => ({
        messages: [...messages, { id: generateId(), text }],
      })),
    remove: (id) =>
      set(({ messages }) => ({
        messages: messages.filter((message) => message.id !== id),
      })),
    takeNext: () => {
      const [next, ...rest] = get().messages;

      if (next) {
        set({ messages: rest });
      }
      return next;
    },
  }));

export type MessageQueueStore = ReturnType<typeof createMessageQueueStore>;
