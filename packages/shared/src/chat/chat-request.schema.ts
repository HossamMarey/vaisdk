import { z } from "zod";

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

/** What the chat route accepts: the mode, and the Conversation so far. */
export const chatRequestSchema = z.object({
  mode: z.enum(["live", "demo"]),
  /** The last Message is the person's new one, and holds text. */
  messages: z.array(chatRequestMessageSchema).refine((messages) => {
    const last = messages.at(-1);

    return last?.role === "user" && hasText(last);
  }),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
