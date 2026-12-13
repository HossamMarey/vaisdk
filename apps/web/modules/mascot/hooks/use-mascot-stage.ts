import { type RefObject, useCallback, useRef, useState } from "react";

import type { MascotStage } from "../types/mascot-stage.types";

/** The ref of one slot: it remembers the element, and the box that left it. */
const useSlotRef = (
  departedRef: RefObject<DOMRect | null>,
): [HTMLElement | null, (element: HTMLElement) => () => void] => {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const ref = useCallback(
    (next: HTMLElement) => {
      setElement(next);

      return () => {
        // Still on screen here: React removes it only after this.
        const rect = next
          .querySelector("[data-mascot]")
          ?.getBoundingClientRect();

        departedRef.current = rect && rect.width > 0 ? rect : null;
        setElement(null);
      };
    },
    [departedRef],
  );

  return [element, ref];
};

/** Make one for the screen: give it to each `MascotSlot` and the `Mascot`. */
export const useMascotStage = (): MascotStage => {
  const departedRef = useRef<DOMRect | null>(null);
  const [hero, heroRef] = useSlotRef(departedRef);
  const [perched, perchedRef] = useSlotRef(departedRef);

  return {
    placement: hero ? "hero" : "perched",
    slot: hero ?? perched,
    slotRefs: { hero: heroRef, perched: perchedRef },
    departedRef,
  };
};
