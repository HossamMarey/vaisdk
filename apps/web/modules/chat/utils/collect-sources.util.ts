import type { ChatMessage } from "@sahm/shared";

import type { SourceLink } from "@/modules/tool-calls";

/**
 * An Answer's combined list of Sources, in the order Citations number them,
 * each with the snippet its Tool call found.
 */
export const collectSources = (message: ChatMessage): SourceLink[] => {
  const snippetsByUrl = new Map<string, string>();

  for (const part of message.parts) {
    if (part.type === "tool-webSearch" && part.state === "output-available") {
      for (const source of part.output.sources) {
        snippetsByUrl.set(source.url, source.snippet);
      }
    }
  }

  const seenUrls = new Set<string>();
  const sources: SourceLink[] = [];

  for (const part of message.parts) {
    if (part.type !== "source-url" || seenUrls.has(part.url)) {
      continue;
    }
    seenUrls.add(part.url);
    const snippet = snippetsByUrl.get(part.url);

    sources.push({
      id: part.sourceId,
      url: part.url,
      title: part.title ?? part.url,
      ...(snippet !== undefined ? { snippet } : {}),
    });
  }

  return sources;
};
