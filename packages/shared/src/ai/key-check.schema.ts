import { z } from "zod";

import { ERROR_CODES } from "./error-code.const";

/** What the key check route accepts. The API key travels in a header. */
export const keyCheckRequestSchema = z.object({ provider: z.string() });

export type KeyCheckRequest = z.infer<typeof keyCheckRequestSchema>;

/** The key works, or the Error code that says why not. */
export const keyCheckResponseSchema = z.union([
  z.object({ isValid: z.literal(true) }),
  z.object({ error: z.enum(ERROR_CODES).exclude(["aborted"]) }),
]);

export type KeyCheckResponse = z.infer<typeof keyCheckResponseSchema>;
