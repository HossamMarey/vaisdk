import type {
  MascotReaction,
  MascotValues,
} from "../types/mascot-signals.types";

/**
 * What the body does: the first that applies, in the order of
 * `docs/mascot-contract.md`. A renderer adds sleep to `idle` itself.
 */
export const getMascotReaction = (
  values: Pick<
    MascotValues,
    | "isSearching"
    | "isStreaming"
    | "isTyping"
    | "isFocused"
    | "isEmpty"
    | "hasError"
    | "isStopped"
  >,
): MascotReaction => {
  if (values.isSearching) return "searching";
  if (values.isStreaming) return "streaming";
  if (values.isTyping) return "typing";
  if (values.isFocused && !values.isEmpty) return "thoughtful";
  if (values.hasError || values.isStopped) return "sad";

  return values.isFocused ? "awake" : "idle";
};
