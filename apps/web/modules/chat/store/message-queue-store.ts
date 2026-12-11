import { generateId } from "ai";
import { createStore } from "zustand/vanilla";

export interface QueuedMessage {
  id: string;
  text: string;
}

export interface MessageQueueState {
  /** The Queued messages, next one first. */
  messages: QueuedMessage[];
  /**
   * While true, nothing is sent until the person resumes the queue. An empty
   * queue is never paused.
   */
  isPaused: boolean;
  add: (text: string) => void;
  /** Changes what one says, and leaves it where it is. */
  update: (id: string, text: string) => void;
  remove: (id: string) => void;
  clear: () => void;
  /** For an Answer that was stopped or failed. */
  pause: () => void;
  /**
   * Takes the next one out to be sent, unless the queue is paused, or that one
   * is `editedId`, which it waits for.
   */
  takeNext: (editedId?: string) => QueuedMessage | undefined;
  /** Ends a pause, and takes the next one out to be sent. */
  resume: () => QueuedMessage | undefined;
}

/** The Queued messages. They live only in memory, so a reload drops them. */
export const createMessageQueueStore = () =>
  createStore<MessageQueueState>()((set, get) => ({
    messages: [],
    isPaused: false,
    add: (text) =>
      set(({ messages }) => ({
        messages: [...messages, { id: generateId(), text }],
      })),
    update: (id, text) =>
      set(({ messages }) => ({
        messages: messages.map((message) =>
          message.id === id ? { id, text } : message,
        ),
      })),
    remove: (id) =>
      set(({ messages, isPaused }) => {
        const rest = messages.filter((message) => message.id !== id);

        return { messages: rest, isPaused: isPaused && rest.length > 0 };
      }),
    clear: () => set({ messages: [], isPaused: false }),
    pause: () => set(({ messages }) => ({ isPaused: messages.length > 0 })),
    takeNext: (editedId) => {
      const { messages, isPaused } = get();
      const [next, ...rest] = messages;

      if (isPaused || !next || next.id === editedId) {
        return undefined;
      }
      set({ messages: rest });
      return next;
    },
    resume: () => {
      set({ isPaused: false });
      return get().takeNext();
    },
  }));

export type MessageQueueStore = ReturnType<typeof createMessageQueueStore>;
