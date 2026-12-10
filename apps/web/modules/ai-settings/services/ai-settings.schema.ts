import { z } from "zod";

import { EFFORTS, findModel, isProviderId } from "@sahm/shared";
import type { ProviderId } from "@sahm/shared";

const liveSettingsSchema = z
  .object({
    mode: z.literal("live"),
    provider: z.custom<ProviderId>(
      (value) => typeof value === "string" && isProviderId(value),
    ),
    apiKey: z.string().regex(/\S/),
    model: z.string(),
    effort: z.enum(EFFORTS),
  })
  // A Model that has left the allowlist makes the settings out of date.
  .refine(({ provider, model }) => findModel(provider, model) !== undefined);

/** The person's choice of mode, and in Live mode what to call and how. */
export const aiSettingsSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("demo") }),
  liveSettingsSchema,
]);

export type AiSettings = z.infer<typeof aiSettingsSchema>;
