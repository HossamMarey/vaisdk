import { STARTER_PROMPTS } from "../chat/starter-suggestions.const";
import type { ScriptedAnswer } from "./scripted-answer.schema";

const TEXT = `A model writes its answer one **token** at a time (a word or part of a word). Instead of waiting for the last one, the server forwards each token to the browser as soon as it exists.

\`\`\`mermaid
flowchart TD
    send["Browser: send the conversation in a POST request"] --> check["Server: check the request"]
    check --> callModel["Server: call the model with streaming on"]
    callModel --> token["Model: produce the next token"]
    token --> event["Server: write it to the response as an event"]
    event --> done{"Is the answer finished?"}
    done -- No --> token
    done -- Yes --> close["Server: send a finish event and close the response"]
    event -. over the open connection .-> read["Browser: read the new chunk"]
    read --> render["Browser: add the text to the screen"]
\`\`\`

## What travels over the network

The response stays open and arrives as **server-sent events**: lines starting with \`data:\`, separated by blank lines. With the Vercel AI SDK it looks like this:

\`\`\`text
data: {"type":"start"}

data: {"type":"text-start","id":"answer"}

data: {"type":"text-delta","id":"answer","delta":"Hello"}

data: {"type":"text-delta","id":"answer","delta":" there"}

data: {"type":"text-end","id":"answer"}

data: {"type":"finish"}

data: [DONE]
\`\`\`

## Why stream at all?

- **The wait feels short.** The first words appear almost at once, even when the whole answer takes many seconds.
- **You can stop early.** Pressing Stop closes the connection, and the server can stop the model so no more tokens are generated.
- **Progress is visible.** Steps such as a web search can be shown while they happen.

The price is on the browser side: it has to cope with half-written text, such as a code block that has opened but not yet closed.

Read more: [AI SDK stream protocol](https://ai-sdk.dev/docs/ai-sdk-ui/stream-protocol) and [Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) on MDN.`;

export const LLM_STREAMING_ANSWER = {
  id: "llm-streaming",
  language: "en",
  prompt: STARTER_PROMPTS.llmStreaming,
  keywords: [
    "llm",
    "stream",
    "streaming",
    "flowchart",
    "diagram",
    "token",
    "server-sent event",
    "sse",
  ],
  steps: [{ type: "text", text: TEXT }],
} satisfies ScriptedAnswer;
