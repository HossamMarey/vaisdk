import type { MascotInputValues } from "../types/mascot-signals.types";
import type { MascotReaction } from "../types/mascot-signals.types";
import { getMascotReaction } from "./get-mascot-reaction.util";

/** Where the placeholder's parts are, in units of its 56 by 56 drawing. */
export type PlaceholderPose = {
  name: MascotReaction | "asleep" | "still";
  /** Across the screen: the head turns the way the line starts. */
  headX: number;
  headY: number;
  /** In degrees. */
  tilt: number;
  /** Where the pupils are: across follows the caret. */
  eyesX: number;
  eyesY: number;
  /** 1 is open, near 0 is shut. */
  eyesOpen: number;
  /** The crest's height, 1 when raised. */
  crest: number;
  /** How far it bobs, and how many bobs to one `loop`. */
  bob: number;
  bobSpeed: number;
  /** What goes round and round, if anything. */
  motion: "none" | "blink" | "look-around" | "read";
};

export const STILL_POSE: PlaceholderPose = {
  name: "still",
  headX: 0,
  headY: 0,
  tilt: 0,
  eyesX: 0,
  eyesY: 0,
  eyesOpen: 1,
  crest: 1,
  bob: 0,
  bobSpeed: 1,
  motion: "none",
};

const HEAD_TURN = 2.5;
const EYE_REACH = 1.4;
const SHUT = 0.1;

export const getPlaceholderPose = (
  inputs: MascotInputValues,
  isAsleep: boolean,
): PlaceholderPose => {
  const reaction = getMascotReaction(inputs);
  const pose: PlaceholderPose = {
    ...STILL_POSE,
    name: reaction,
    headX: inputs.direction === 1 ? HEAD_TURN : -HEAD_TURN,
    eyesX: (inputs.caretX - 0.5) * 2 * EYE_REACH,
    motion: "blink",
  };

  switch (reaction) {
    case "searching":
      return { ...pose, motion: "look-around" };
    case "streaming":
      return { ...pose, eyesY: 1, bob: 1.5, motion: "read" };
    case "typing":
      return {
        ...pose,
        headY: 1,
        eyesY: 1,
        bob: 1 + inputs.typingPace * 2,
        bobSpeed: 1 + inputs.typingPace * 2,
      };
    case "thoughtful":
      return { ...pose, tilt: 10, eyesY: -1.2 };
    case "sad":
      return { ...pose, headY: 3, eyesY: 1, eyesOpen: 0.7, crest: 0.4 };
    case "awake":
      return { ...pose, headY: -1, crest: 1.15 };
    case "idle":
      return isAsleep
        ? {
            ...pose,
            name: "asleep",
            headY: 3,
            tilt: -8,
            eyesOpen: SHUT,
            crest: 0.6,
            bob: 1,
            bobSpeed: 0.5,
            motion: "none",
          }
        : { ...pose, bob: 1, bobSpeed: 0.5 };
  }
};
