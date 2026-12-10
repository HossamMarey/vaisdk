/**
 * Remembers which long user Messages the person opened, outside the Message
 * components so virtualisation can unmount them without losing state and find
 * can open a folded Message before scrolling to it.
 */
export interface MessageFoldStore {
  isExpanded: (id: string) => boolean;
  expand: (id: string) => void;
  collapse: (id: string) => void;
  toggle: (id: string) => void;
  reset: () => void;
  subscribe: (listener: () => void) => () => void;
}

export const createMessageFoldStore = (): MessageFoldStore => {
  const expandedIds = new Set<string>();
  const listeners = new Set<() => void>();

  const notify = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    isExpanded: (id) => expandedIds.has(id),
    expand: (id) => {
      if (expandedIds.has(id)) {
        return;
      }
      expandedIds.add(id);
      notify();
    },
    collapse: (id) => {
      if (!expandedIds.delete(id)) {
        return;
      }
      notify();
    },
    toggle: (id) => {
      if (expandedIds.has(id)) {
        expandedIds.delete(id);
      } else {
        expandedIds.add(id);
      }
      notify();
    },
    reset: () => {
      if (expandedIds.size === 0) {
        return;
      }
      expandedIds.clear();
      notify();
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};
