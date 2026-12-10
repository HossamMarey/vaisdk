import { z } from "zod";

import { nonBlankStringSchema, sourceSchema } from "./source.schema";

export const webSearchInputSchema = z.strictObject({
  query: nonBlankStringSchema,
});

export const webSearchResultSchema = z.strictObject({
  sources: z.array(sourceSchema),
});

export type WebSearchInput = z.infer<typeof webSearchInputSchema>;
export type WebSearchResult = z.infer<typeof webSearchResultSchema>;
