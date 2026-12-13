/** Server environment variables, read when asked so one build serves them all. */
import { z } from "zod";

const envSchema = z.object({
  /** `1` shows the placeholder Mascot, for its tests. See `IS_MASCOT_ART_READY`. */
  SHOW_PLACEHOLDER_MASCOT: z.string().optional(),
});

/**
 * What a chat page gives `ChatScreen` as `isMascotEnabled`: true where the
 * placeholder is asked for, otherwise unset, so the screen's own default holds.
 */
export const readMascotOverride = (): true | undefined =>
  envSchema.parse(process.env).SHOW_PLACEHOLDER_MASCOT === "1" || undefined;
