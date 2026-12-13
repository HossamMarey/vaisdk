/**
 * The seam between the app and whatever draws the Mascot. A renderer is a
 * component that fills the box it's given: the app places, moves, hides and
 * labels that box.
 */
import type { ComponentType } from "react";

import type { MascotSignals } from "../services/mascot-signals.interface";
import type {
  MascotInputValues,
  MascotTrigger,
} from "../types/mascot-signals.types";

/**
 * A drawing's inputs, under the names and types of the contract in
 * `docs/mascot-contract.md`. `connectMascotInputs` feeds them.
 */
export interface MascotInputs {
  set: <Name extends keyof MascotInputValues>(
    name: Name,
    value: MascotInputValues[Name],
  ) => void;
  fire: (name: MascotTrigger) => void;
}

export interface MascotRendererProps {
  signals: MascotSignals;
  /** Less motion is asked for: show the still pose and play nothing. */
  isStill: boolean;
}

export type MascotRenderer = ComponentType<MascotRendererProps>;
