import type { ScriptedAnswer } from "./scripted-answer.schema";

const TEXT = `# Building a chat interface that stays fast while it streams

A chat answer that appears word by word looks simple. Underneath, the browser is receiving dozens of small updates every second, each one changing a document that is only half written. This guide walks through the whole path: getting the text across the network, drawing it without flicker, keeping the scroll position sensible, handling two writing directions, and letting the person stop at any moment.

## The shape of the problem

Three things make a streaming answer harder than a page that loads all at once:

1. **The text is incomplete.** At any instant a code block may be open, a link half typed or a table missing its last cells.
2. **Updates are frequent.** A fast model produces far more tokens per second than a screen needs to redraw.
3. **The person is still in charge.** They may scroll up to reread, press Stop, or start typing the next question while the answer is arriving.

Here is the path a single token takes:

\`\`\`mermaid
flowchart LR
    model["Model"] --> server["Server"]
    server --> network["Open HTTP response"]
    network --> parser["Event parser"]
    parser --> state["Message state"]
    state --> splitter["Block splitter"]
    splitter --> view["Rendered blocks"]
\`\`\`

Each step is small. The trouble comes from running all of them, over and over, for every token.

## Getting the text across the network

The common choice is **server-sent events**. The server keeps the response open, sets \`Content-Type: text/event-stream\`, and writes one short message at a time. Each message starts with \`data:\` and ends with a blank line.

The browser has a built-in \`EventSource\` for this, but it can only make \`GET\` requests. A chat needs to send the conversation in the request body, so most apps use \`fetch\` and read the response stream themselves:

\`\`\`ts
async function* readEvents(response: Response): AsyncGenerator<string> {
  if (!response.body) {
    throw new Error("The response has no body");
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += value;

    const events = buffer.split("\\n\\n");
    buffer = events.pop() ?? ""; // the last piece may be unfinished

    for (const event of events) {
      if (event.startsWith("data: ")) {
        yield event.slice("data: ".length);
      }
    }
  }
}
\`\`\`

The \`buffer\` matters. The network cuts the stream wherever it likes, so one chunk can hold three and a half messages. Only the complete ones are passed on; the rest waits for the next chunk. \`TextDecoderStream\` solves the same problem one level down: an Arabic letter takes two bytes in UTF-8, and those two bytes can arrive in different chunks.

## Drawing half-written Markdown

Models like to answer in Markdown. A normal Markdown renderer assumes the document is finished, so a streaming one needs help with the unfinished end:

| What has arrived so far | What a plain renderer shows | What to show instead |
| --- | --- | --- |
| \`This is **very impor\` | Two stray asterisks | The words in bold already |
| A code fence with no closing line | Colours that flicker on every token | Plain monospaced text until the fence closes |
| \`[the docs](https://exa\` | Brackets and half an address | Only the link text |
| \`$$ x = \\frac{1}\` | A red math error | Plain text until the formula closes |
| \`\\| Name \\| Pri\` | A broken table row | Nothing until the row is complete |

The idea is to **repair** the last piece of text temporarily, only for display. The real text stays untouched, so when the closing characters arrive nothing has to be undone.

A second rule keeps the page calm: reserve space for slow things. A diagram or a chart can't be drawn until its source is complete. If the page shows a placeholder of roughly the right height first, the text below doesn't jump when the drawing appears.

## Why the naive version gets slower and slower

The first version everyone writes keeps the answer in one string and renders all of it again for each new token. It works well for a short reply and badly for a long one.

Say each token adds about 4 characters, and the answer is $n$ tokens long. After token $i$ the renderer reads $4i$ characters, so over the whole answer it reads:

$$
C(n) = \\sum_{i=1}^{n} 4i = 2n(n + 1)
$$

The cost grows with the **square** of the length. Doubling the answer makes the total work roughly four times larger. For $n = 3000$ tokens that is about 18 million characters parsed to show 12 thousand.

Now split the answer into blocks (paragraphs, lists, code blocks, tables) and only redraw the one that is still growing. If a block is about $b$ tokens long, the total becomes:

$$
C_b(n) \\approx 2n(b + 1)
$$

That grows in a straight line. With blocks of 100 tokens, the same answer costs about 0.6 million characters, around thirty times less.

\`\`\`chart
{
  "type": "line",
  "xKey": "tokens",
  "series": [
    { "key": "wholeAnswer", "label": "Redraw the whole answer (million characters)" },
    { "key": "lastBlock", "label": "Redraw the last block (million characters)" }
  ],
  "data": [
    { "tokens": "500", "wholeAnswer": 0.5, "lastBlock": 0.1 },
    { "tokens": "1000", "wholeAnswer": 2.0, "lastBlock": 0.2 },
    { "tokens": "1500", "wholeAnswer": 4.5, "lastBlock": 0.3 },
    { "tokens": "2000", "wholeAnswer": 8.0, "lastBlock": 0.4 },
    { "tokens": "2500", "wholeAnswer": 12.5, "lastBlock": 0.5 },
    { "tokens": "3000", "wholeAnswer": 18.0, "lastBlock": 0.6 }
  ]
}
\`\`\`

These numbers come from the two formulas, not from a stopwatch. Real timings depend on the device and on what is inside the answer, so measure your own.

## Splitting the answer into blocks

A rough splitter only needs to know one subtlety: a blank line ends a block, unless it sits inside a code fence.

\`\`\`ts
export function splitBlocks(markdown: string): string[] {
  const blocks: string[] = [];
  let current: string[] = [];
  let isInFence = false;

  for (const line of markdown.split("\\n")) {
    if (line.startsWith("\`\`\`")) {
      isInFence = !isInFence;
    }
    if (line.trim() === "" && !isInFence) {
      if (current.length > 0) blocks.push(current.join("\\n"));
      current = [];
    } else {
      current.push(line);
    }
  }
  if (current.length > 0) blocks.push(current.join("\\n"));

  return blocks;
}
\`\`\`

## Skipping the work in React

Once the answer is a list of strings, React can skip every block whose string didn't change:

\`\`\`tsx
import { memo } from "react";

const MarkdownBlock = memo(function MarkdownBlock({ source }: { source: string }) {
  return <Markdown>{source}</Markdown>;
});

export function Answer({ text }: { text: string }) {
  return splitBlocks(text).map((source, index) => (
    <MarkdownBlock key={index} source={source} />
  ));
}
\`\`\`

Using the index as a key is usually a warning sign, but here it is correct: blocks are only ever added at the end, so block number three stays block number three.

You can also batch updates. A screen that refreshes 60 times a second has about 16.7 milliseconds per frame, and there is no point updating the page twice inside one of them:

\`\`\`ts
let pending = "";
let isScheduled = false;

export function queueToken(token: string, append: (text: string) => void) {
  pending += token;
  if (isScheduled) return;

  isScheduled = true;
  requestAnimationFrame(() => {
    append(pending);
    pending = "";
    isScheduled = false;
  });
}
\`\`\`

## Following the text without fighting the reader

While an answer grows, the view should stay at the bottom. But the moment the person scrolls up to reread something, it must stop pulling them back down. Nothing annoys a reader more.

The rule fits in one sentence: **follow only if they were already at the bottom.**

\`\`\`ts
export function followBottom(scroller: HTMLElement, content: HTMLElement) {
  let isAtBottom = true;

  const handleScroll = () => {
    const distance =
      scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
    isAtBottom = distance < 24;
  };
  const observer = new ResizeObserver(() => {
    if (isAtBottom) scroller.scrollTop = scroller.scrollHeight;
  });

  scroller.addEventListener("scroll", handleScroll, { passive: true });
  observer.observe(content);

  return () => {
    observer.disconnect();
    scroller.removeEventListener("scroll", handleScroll);
  };
}
\`\`\`

\`ResizeObserver\` fires when the content actually changes height, which also covers images loading and diagrams appearing. Add a small "New content" button for people who have scrolled away, so they can jump back when they are ready.

## Two writing directions in one conversation

A bilingual chat has a twist: the interface may be in Arabic while one answer is in English, or the other way round. Set the direction on each paragraph from its own content:

\`\`\`html
<p dir="rtl" lang="ar">React هو مكتبة لبناء الواجهات.</p>
<p dir="ltr" lang="en">Hello! How can I help you today?</p>
\`\`\`

The browser's own \`dir="auto"\` looks only at the first letter that has a clear direction, so the Arabic sentence above, which opens with "React", would read left to right. Sahm counts words instead: a paragraph takes the direction most of its first words have, and a tie goes to the first letter, so that same sentence reads right to left. Sahm sets \`dir\` and \`lang\` on each paragraph itself. Code, math and diagrams are the exception: they always read left to right, even in the middle of an Arabic answer.

\`\`\`css
pre,
.math,
.diagram {
  direction: ltr;
  unicode-bidi: isolate;
}

.message {
  padding-inline: 1rem;
  text-align: start;
}
\`\`\`

Notice \`padding-inline\` and \`text-align: start\`. These are **logical** properties: they follow the direction of the text, so one stylesheet serves both languages. A physical property such as \`padding-left\` would be on the wrong side half of the time.

Mixed sentences need care too. In «نستخدم React 19 مع TypeScript» the English names and the number must stay in their own order inside a sentence that runs from right to left. The Unicode Bidirectional Algorithm handles most of this. When it guesses wrong, wrapping the foreign fragment in a \`<bdi>\` element isolates it from its neighbours.

## Letting the person stop

Stop should be instant, and it should save work on both sides. In the browser, an \`AbortController\` cancels the request:

\`\`\`ts
const controller = new AbortController();

stopButton.addEventListener("click", () => controller.abort());

const response = await fetch("/api/chat", {
  method: "POST",
  body: JSON.stringify({ messages }),
  signal: controller.signal,
});
\`\`\`

On the server, watch the request's own signal and pass it on to the model call. Without that, the model keeps generating tokens that nobody will ever read, and someone pays for them.

Keep whatever text already arrived. A half answer is often enough, and throwing it away feels like a punishment for pressing the button. Offer **Regenerate** next to it.

## When something goes wrong

Streams fail in two different places:

- **Before the first byte.** The request is rejected or the network is down. Show an error where the answer would have been, with a way to retry.
- **In the middle.** Some text is already on screen. Leave it there, say that the answer was cut off, and offer to try again.

In both cases keep what the person has typed into the composer. Losing a carefully written follow-up question is worse than the original error.

## A checklist

| Area | Check |
| --- | --- |
| Network | Partial events are buffered until they are complete |
| Rendering | Only the last block redraws while text arrives |
| Markdown | Unfinished syntax never shows as raw symbols or errors |
| Layout | Diagrams and charts have space reserved before they load |
| Scrolling | Scrolling up stops the auto-follow |
| Direction | Each message sets its own direction; code is always left to right |
| Control | Stop works mid-answer and keeps the text |
| Errors | Typed text survives, and retry doesn't repeat the message |
| Access | Finished answers are announced, not single tokens |

> A good streaming interface is one nobody notices. The words arrive, the page stays still, and the reader just reads.

## Further reading

- [Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) (MDN)
- [Using readable streams](https://developer.mozilla.org/en-US/docs/Web/API/Streams_API/Using_readable_streams) (MDN)
- [\`memo\`](https://react.dev/reference/react/memo) (React)
- [\`ResizeObserver\`](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver) (MDN)
- [\`AbortController\`](https://developer.mozilla.org/en-US/docs/Web/API/AbortController) (MDN)
- [The \`dir\` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/dir) (MDN)
- [Unicode Bidirectional Algorithm](https://www.unicode.org/reports/tr9/) (Unicode Consortium)`;

/** About 3,000 tokens, for the bench page to measure rendering. It isn't in `SCRIPTED_ANSWERS`, so no Message ever gets it. */
export const LONG_ANSWER = {
  id: "long-answer",
  language: "en",
  prompt: "Replay the long answer for the rendering benchmark",
  keywords: ["benchmark", "bench"],
  steps: [{ type: "text", text: TEXT }],
} satisfies ScriptedAnswer;
