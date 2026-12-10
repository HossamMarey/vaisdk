import { z } from "zod";

import { nonBlankStringSchema } from "../chat/source.schema";
import {
  webSearchInputSchema,
  webSearchResultSchema,
} from "../chat/tool-call.schema";

const textStepSchema = z.strictObject({
  type: z.literal("text"),
  text: nonBlankStringSchema,
});

const toolCallFields = {
  type: z.literal("tool-call"),
  toolName: z.literal("webSearch"),
  input: webSearchInputSchema,
};

/** A Tool call ends with a result, which holds its Sources, or with an error. */
const toolCallStepSchema = z.union([
  z.strictObject({ ...toolCallFields, result: webSearchResultSchema }),
  z.strictObject({ ...toolCallFields, error: nonBlankStringSchema }),
]);

const scriptedAnswerStepSchema = z.union([textStepSchema, toolCallStepSchema]);

export const scriptedAnswerSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  language: z.enum(["en", "ar"]),
  /** The exact prompt this answer belongs to. */
  prompt: nonBlankStringSchema,
  keywords: z.array(nonBlankStringSchema).min(1),
  steps: z.array(scriptedAnswerStepSchema).min(1),
});

export type ScriptedAnswer = z.infer<typeof scriptedAnswerSchema>;
export type ScriptedAnswerStep = z.infer<typeof scriptedAnswerStepSchema>;
export type ToolCallStep = z.infer<typeof toolCallStepSchema>;
