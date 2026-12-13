// The Public API of the `mascot` Module: other code imports only from here.
export { Mascot } from "./components/mascot";
export { IS_MASCOT_ART_READY } from "./constants/mascot.const";
export { connectMascotInputs } from "./services/connect-mascot-inputs.service";
export type { MascotSignals } from "./services/mascot-signals.interface";
export { createMascotSignals } from "./services/mascot-signals.service";
export type {
  MascotInputs,
  MascotRenderer,
  MascotRendererProps,
} from "./types/mascot-renderer.interface";
export type {
  MascotCaret,
  MascotConversation,
  MascotInputName,
  MascotInputValues,
  MascotListener,
  MascotPlacement,
  MascotReaction,
  MascotTrigger,
  MascotValues,
} from "./types/mascot-signals.types";
