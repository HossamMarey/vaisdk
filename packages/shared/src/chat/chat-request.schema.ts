import { z } from "zod";

import { EFFORTS } from "../ai/effort.const";

const textPartSchema = z.looseObject({
  type: z.literal("text"),
  text: z.string(),
});

/** Any other part, such as a Tool call or a Source, passes through as it is. */
const otherPartSchema = z.looseObject({
  type: z.string().refine((type) => type !== "text"),
});

export const chatRequestMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  parts: z.array(z.union([textPartSchema, otherPartSchema])),
});

export type ChatRequestMessage = z.infer<typeof chatRequestMessageSchema>;

const hasText = ({ parts }: ChatRequestMessage) =>
  parts.some(
    (part) =>
      part.type === "text" && "text" in part && /\S/.test(String(part.text)),
  );

/** The Conversation so far. The last Message is the person's, and holds text. */
const messagesSchema = z.array(chatRequestMessageSchema).refine((messages) => {
  const last = messages.at(-1);

  return last?.role === "user" && hasText(last);
});

/**
 * What the chat route accepts. In Live mode the API key travels in a header,
 * and the route checks the Provider and Model against the allowlist.
 */
export const chatRequestSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("demo"), messages: messagesSchema }),
  z.object({
    mode: z.literal("live"),
    provider: z.string(),
    model: z.string(),
    effort: z.enum(EFFORTS),
    messages: messagesSchema,
  }),
]);

export type ChatRequest = z.infer<typeof chatRequestSchema>;
