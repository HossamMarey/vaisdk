import { highlightCode } from "@/lib/shiki.lib";
import { renderMermaidDiagram } from "@/lib/mermaid.lib";
import { loadRecharts } from "@/lib/recharts.lib";

const FENCE_LANGUAGE = /^```(\w+)/gm;

/**
 * Loads what draws the code, diagrams and charts in `text` before a run, so the
 * first run doesn't pay for downloads that the second one gets for free.
 */
export const loadRenderers = async (text: string): Promise<void> => {
  const languages = new Set(
    Array.from(text.matchAll(FENCE_LANGUAGE), (match) => match[1] ?? ""),
  );

  // One that fails to load shows as plain code, in either run.
  await Promise.allSettled([
    loadRecharts(),
    renderMermaidDiagram("flowchart LR\n    first --> second", false),
    ...Array.from(languages, (language) => highlightCode("", language)),
  ]);
};
