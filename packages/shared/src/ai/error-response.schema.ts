import { z } from "zod";

import { ERROR_CODES } from "./error-code.const";

/**
 * All the server says about a failure: the Error code, and for two of them one
 * thing more. It's the body of a refused request, and the `errorText` (as JSON)
 * of a stream that fails.
 */
export const errorResponseSchema = z.object({
  error: z.enum(ERROR_CODES).exclude(["aborted"]),
  /** Seconds to wait before asking again, on `rate_limited`. */
  retryAfter: z.number().positive().optional(),
  /**
   * What the server's log knows an `unknown` failure by. A failure that comes
   * with none, such as one not from our server, gets one from the app.
   */
  errorId: z.string().optional(),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
