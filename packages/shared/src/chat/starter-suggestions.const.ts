/**
 * The six prompts that greet a visitor in an empty Conversation. Kept outside
 * the demo entry point so the browser can render them without loading any
 * Scripted answer text.
 */
export const STARTER_PROMPTS = {
  reactComponents:
    "Compare React Server Components and Client Components in a table, with a code example",
  quadraticFormula:
    "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step",
  llmStreaming:
    "Draw a flowchart of how an LLM answer streams from server to browser",
  egyptPopulation: "Show Egypt's population over the last 5 decades as a chart",
  react19Features: "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر",
  reverseMixedText: "اكتب دالة TypeScript لعكس نص عربي وإنجليزي مختلط واشرحها",
} as const;

export const STARTER_SUGGESTIONS = [
  {
    id: "react-components",
    language: "en",
    prompt: STARTER_PROMPTS.reactComponents,
  },
  {
    id: "quadratic-formula",
    language: "en",
    prompt: STARTER_PROMPTS.quadraticFormula,
  },
  {
    id: "llm-streaming",
    language: "en",
    prompt: STARTER_PROMPTS.llmStreaming,
  },
  {
    id: "egypt-population",
    language: "en",
    prompt: STARTER_PROMPTS.egyptPopulation,
  },
  {
    id: "react-19-features",
    language: "ar",
    prompt: STARTER_PROMPTS.react19Features,
  },
  {
    id: "reverse-mixed-text",
    language: "ar",
    prompt: STARTER_PROMPTS.reverseMixedText,
  },
] as const;

export type StarterSuggestion = (typeof STARTER_SUGGESTIONS)[number];
