import type { RefCallback, RefObject } from "react";

import type { MascotPlacement } from "./mascot-signals.types";

/**
 * The places the one Mascot can stand in. It's drawn once and moved between
 * them, so whatever draws it lives through the change from hero to perched.
 */
export type MascotStage = {
  /** Where it stands now: the hero's slot while there is one. */
  placement: MascotPlacement;
  /** The element it stands in, once that is on screen. */
  slot: HTMLElement | null;
  /** The ref each slot gives its element. */
  slotRefs: Record<MascotPlacement, RefCallback<HTMLElement>>;
  /** Its box as it was in a slot that has since left the screen. */
  departedRef: RefObject<DOMRect | null>;
};
