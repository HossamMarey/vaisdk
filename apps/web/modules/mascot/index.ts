// The Public API of the `mascot` Module: other code imports only from here.
export type { MascotSignals } from "./services/mascot-signals.interface";
export { createMascotSignals } from "./services/mascot-signals.service";
export type {
  MascotCaret,
  MascotConversation,
  MascotInputName,
  MascotListener,
  MascotTrigger,
  MascotValues,
} from "./types/mascot-signals.types";
