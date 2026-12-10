import { z } from "zod";

import { errorResponseSchema } from "./error-response.schema";

/** What the key check route accepts. The API key travels in a header. */
export const keyCheckRequestSchema = z.object({ provider: z.string() });

export type KeyCheckRequest = z.infer<typeof keyCheckRequestSchema>;

/** The key works, or the Error code that says why not. */
export const keyCheckResponseSchema = z.union([
  z.object({ isValid: z.literal(true) }),
  errorResponseSchema,
]);

export type KeyCheckResponse = z.infer<typeof keyCheckResponseSchema>;
