import { useSyncExternalStore } from "react";

import { INITIAL_MASCOT_VALUES } from "../constants/mascot.const";
import type { MascotSignals } from "../services/mascot-signals.interface";
import type { MascotReaction } from "../types/mascot-signals.types";
import { getMascotReaction } from "../utils/get-mascot-reaction.util";

const getServerReaction = () => getMascotReaction(INITIAL_MASCOT_VALUES);

/** It renders again only when the reaction changes, not on every input. */
export const useMascotReaction = (signals: MascotSignals): MascotReaction =>
  useSyncExternalStore(
    signals.subscribe,
    () => getMascotReaction(signals.read()),
    getServerReaction,
  );
