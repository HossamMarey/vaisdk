import { z } from "zod";

/** Text with at least one visible character. */
export const nonBlankStringSchema = z.string().regex(/\S/);

/** One web page a Tool call found. */
export const sourceSchema = z.strictObject({
  title: nonBlankStringSchema,
  url: z.url({ protocol: /^https?$/ }),
  snippet: nonBlankStringSchema,
});

export type Source = z.infer<typeof sourceSchema>;
