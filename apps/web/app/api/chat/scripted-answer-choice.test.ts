/** Which Scripted answer the chat route replays, and whether it says it's a sample. */
import { describe, expect, it } from "vitest";

import { LONG_ANSWER, SCRIPTED_ANSWERS } from "@sahm/shared/demo";
import type { ScriptedAnswer } from "@sahm/shared/demo";

import {
  buildChatRequest,
  createChatTestServer,
  joinText,
  readChunks,
  userMessage,
} from "./chat-test-server";

const textOf = (answer: ScriptedAnswer) =>
  answer.steps.map((step) => (step.type === "text" ? step.text : "")).join("");

const earlierAnswer = (index: number) => ({
  id: `answer-${index}`,
  role: "assistant",
  parts: [{ type: "text", text: "An earlier Answer.", state: "done" }],
});

/**
 * Sends a Conversation in which the person wrote these Messages, in order, with
 * an Answer between each, and reads what comes back.
 */
const ask = async (...texts: string[]) => {
  const messages = texts.flatMap((text, index) => [
    ...(index > 0 ? [earlierAnswer(index)] : []),
    userMessage(text, `message-${index}`),
  ]);
  const response = await createChatTestServer().handle(
    buildChatRequest({ mode: "demo", messages }),
  );
  const chunks = await readChunks(response);
  const text = joinText(chunks);
  /** The script whose whole text was streamed. */
  const script = SCRIPTED_ANSWERS.find((answer) => textOf(answer) === text);

  return { chunks, text, id: script?.id, language: script?.language };
};

/** How the stream starts when the Scripted answer stands in for a real one. */
const SAMPLE_START = {
  type: "start",
  messageMetadata: { isSampleAnswer: true },
};

/** A Markdown table's header rule, such as `| --- | --- |`. */
const TABLE = /\n\|( *:?-{3,}:? *\|)+\n/;

/** The prompts of the Starter suggestions, and what each Answer must show. */
const PROMPTS = [
  {
    id: "react-components",
    prompt:
      "Compare React Server Components and Client Components in a table, with a code example",
    contains: [TABLE, /\n```tsx\n[\s\S]+?\n```/],
  },
  {
    id: "quadratic-formula",
    prompt:
      "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step",
    contains: [TABLE, /\$[^$\n]+\$/, /\n\$\$\n[\s\S]+?\n\$\$\n/],
  },
  {
    id: "llm-streaming",
    prompt:
      "Draw a flowchart of how an LLM answer streams from server to browser",
    contains: [/\n```mermaid\nflowchart [\s\S]+?\n```/],
  },
  {
    id: "egypt-population",
    prompt: "Show Egypt's population over the last 5 decades as a chart",
    contains: [/\n```chart\n[\s\S]+?\n```/],
  },
  {
    id: "reverse-mixed-text",
    prompt: "اكتب دالة TypeScript لعكس نص عربي وإنجليزي مختلط واشرحها",
    // Arabic prose, English terms, numbers, a URL and code.
    contains: [
      /\p{Script=Arabic}{3,}/u,
      /Unicode/,
      /\d{2,}/,
      /https:\/\/developer\.mozilla\.org\//,
      /\n```ts\n[\s\S]+?\n```/,
    ],
  },
];

describe("POST /api/chat asked a Starter suggestion's exact prompt", () => {
  it.each(PROMPTS)(
    "streams all of $id, with no note",
    async ({ id, prompt, contains }) => {
      const answer = await ask(prompt);

      expect(answer.id).toBe(id);
      expect(answer.chunks.at(0)).toEqual({ type: "start" });
      expect(answer.chunks.at(-1)).toMatchObject({ type: "finish" });
      for (const pattern of contains) {
        expect(answer.text).toMatch(pattern);
      }
    },
  );
});

describe("the Egypt population chart", () => {
  it("is JSON in the shape the chart renderer will read", async () => {
    const { text } = await ask(
      "Show Egypt's population over the last 5 decades as a chart",
    );
    const json = /\n```chart\n([\s\S]+?)\n```/.exec(text)?.[1] ?? "";

    // World Bank, indicator SP.POP.TOTL, in millions.
    expect(JSON.parse(json)).toEqual({
      type: "bar",
      xKey: "year",
      series: [{ key: "population", label: "Population (millions)" }],
      data: [
        { year: "1975", population: 38.9 },
        { year: "1985", population: 50.7 },
        { year: "1995", population: 65.7 },
        { year: "2005", population: 81.1 },
        { year: "2015", population: 99.6 },
        { year: "2025", population: 118.4 },
      ],
    });
  });
});

describe("POST /api/chat asked a prompt typed a little differently", () => {
  it("still counts it as exact, ignoring case and extra spaces", async () => {
    const answer = await ask(
      "  show EGYPT'S population over\nthe last   5 decades as a CHART ",
    );

    expect(answer.id).toBe("egypt-population");
    expect(answer.chunks.at(0)).toEqual({ type: "start" });
  });
});

describe("POST /api/chat asked about a topic in other words", () => {
  it.each([
    ["How do I solve a quadratic equation?", "quadratic-formula"],
    ["What are client components?", "react-components"],
    ["Why does an LLM stream its tokens?", "llm-streaming"],
    ["How many people live in Egypt?", "egypt-population"],
    // Arabic words keep their keyword behind a joined "ب" or "ال".
    ["في React، كيف أقوم بعكس النص؟", "reverse-mixed-text"],
  ])("sends the closest sample to %j", async (question, id) => {
    const answer = await ask(question);

    expect(answer.id).toBe(id);
    expect(answer.chunks.at(0)).toEqual(SAMPLE_START);
  });

  it("picks the script that matches the most keywords", async () => {
    const answer = await ask("Can React draw a chart of Egypt's population?");

    expect(answer.id).toBe("egypt-population");
  });

  it.each(["React or Egypt?", "Egypt or React?"])(
    "breaks a tie in %j by the order of the scripts",
    async (question) => {
      expect((await ask(question)).id).toBe("react-components");
    },
  );

  it("only matches whole words", async () => {
    // "reactions" is not "react", so this is the second Message with no match.
    const answer = await ask("Hello", "Why do chemical reactions happen?");

    expect(answer.id).toBe("quadratic-formula");
  });

  it("goes by the person's latest Message alone", async () => {
    const answer = await ask("Tell me about Egypt", "Now a quadratic one");

    expect(answer.id).toBe("quadratic-formula");
  });
});

describe("POST /api/chat asked about something no script covers", () => {
  it.each([
    [1, "react-components"],
    [2, "quadratic-formula"],
    [3, "llm-streaming"],
    [4, "egypt-population"],
    [5, "react-components"],
  ])(
    "takes the English scripts in turn: Message %i gets %s",
    async (count, id) => {
      const questions = Array.from({ length: count }, () => "Tell me a joke");
      const answer = await ask(...questions);

      expect(answer.id).toBe(id);
      expect(answer.chunks.at(0)).toEqual(SAMPLE_START);
    },
  );

  it.each([["احكِ لي نكتة"], ["What does شكرا mean?"]])(
    "sends an Arabic sample to %j",
    async (question) => {
      for (const conversation of [[question], ["Hello", question]]) {
        const answer = await ask(...conversation);

        expect(answer.language).toBe("ar");
        expect(answer.chunks.at(0)).toEqual(SAMPLE_START);
      }
    },
  );

  it("gives the same Conversation the same script every time", async () => {
    const first = await ask("Hello", "Tell me a joke");
    const again = await ask("Hello", "Tell me a joke");

    expect(again.chunks).toEqual(first.chunks);
  });
});

describe("the long Scripted answer", () => {
  /** Another script came back whole, so the long one wasn't picked. */
  const expectAnotherScript = async (...conversation: string[]) => {
    const answer = await ask(...conversation);

    expect(answer.text).not.toBe(textOf(LONG_ANSWER));
    expect(answer.id).toBeDefined();
  };

  it.each([
    ["its exact prompt", LONG_ANSWER.prompt],
    ["all its keywords", LONG_ANSWER.keywords.join(" ")],
    ["its own text", textOf(LONG_ANSWER)],
    ...LONG_ANSWER.keywords.map((keyword) => [
      `its keyword "${keyword}"`,
      keyword,
    ]),
  ])("isn't chosen for %s", async (_, question) => {
    await expectAnotherScript(question);
  });

  it.each([
    ["English", "Tell me a joke"],
    ["Arabic", "احكِ لي نكتة"],
  ])("never gets a turn among the %s scripts", async (_, question) => {
    // One Message more than there are scripts goes all the way round.
    for (let count = 1; count <= SCRIPTED_ANSWERS.length + 1; count += 1) {
      await expectAnotherScript(
        ...Array.from({ length: count }, () => question),
      );
    }
  });
});
