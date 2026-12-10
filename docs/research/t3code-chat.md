# T3 Code's chat UI: what Sahm could borrow

Research for Phases 3 to 7 of `plan.md`. It reports and rates fit; it doesn't decide.

**Source read:** [pingdotgg/t3code](https://github.com/pingdotgg/t3code) at commit [`dea2bb3`](https://github.com/pingdotgg/t3code/commit/dea2bb39338957d27143fdf97f73678147972b08) (2026-12-10). All code links are pinned to it. The code was read, never installed or run.

**Marks:** *(inferred)* is my reading of the code, not something it or its docs state. *(not found)* means a search turned up nothing, which doesn't prove it isn't there.

## Summary

T3 Code is a client for coding agents (Codex, Claude and others) with its own server and database. Its web chat is React 19 with the React Compiler.

It stays fast on long sessions by doing less work at every layer:

1. **The server sends less.** By default, text arrives in Markdown-sized chunks at most every 400 ms, not token by token. Only a recent window of history is sent.
2. **Only one row re-renders while text streams.** The screen and the list subscribe to a copy of the data that doesn't change on text deltas; the streaming row alone subscribes to its text.
3. **The list is always virtualised** (LegendList 3.9.0, with a local patch), with unchanged rows kept as the same objects.
4. **Only the last Markdown Block is parsed again.** Finished Blocks and finished code highlighting are cached.
5. **Follow-scroll releases on the person's input** (wheel, touch, keys, scrollbar), not on scroll position alone.

What looks most transferable to Sahm: the intent-based follow release, "only the streaming row subscribes", the index-keyed Block cache (close to [ADR 0004](../adr/0004-hand-written-streaming-markdown-engine.md)), the IME guards, per-conversation drafts and scroll position, and the screen-reader announcer. Most of the composer's extras (queue and steer, approvals, `@` file mentions, branch pickers) exist because an agent runs for minutes inside a code workspace.

T3 Code has **no Arabic UI and no RTL layout** *(not found)*. It does handle Arabic *content*, by majority vote and per block, which differs from Sahm's first-strong-character rule.

**License:** MIT, "Copyright (c) 2026 T3 Tools Inc." ([`LICENSE`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/LICENSE)). Copied code must keep that notice. The name, logos and look are not covered ([`TRADEMARK.md`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/TRADEMARK.md)).

---

## 1. How it keeps long sessions from lagging

### 1.1 List virtualisation

- **Library:** `@legendapp/list` **3.9.0** ([`pnpm-workspace.yaml:62`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/pnpm-workspace.yaml#L62)), with a local patch ([`pnpm-workspace.yaml:250`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/pnpm-workspace.yaml#L250); I didn't analyse what it changes). Imported from `@legendapp/list/react` ([`MessagesTimeline.tsx:68-71`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L68-L71)).
- **Always on.** There's no length threshold; only the empty state skips the list ([`MessagesTimeline.tsx:1680-1702`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L1680-L1702)). The streaming row is **inside** the list ([`MessagesTimeline.tsx:1729-1779`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L1729-L1779)).
- **Size estimate:** one `estimatedItemSize={90}` ([`MessagesTimeline.tsx:1736`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L1736)). LegendList estimates unmeasured rows from the average of their *type*, so `getItemType` puts short messages in length buckets per role and gives each long message its own type: equal-length messages can differ hugely in height, and a shared estimate caused nested-update loops ([`MessagesTimeline.tsx:1941-1956`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L1941-L1956)).
- **Measuring** is LegendList's job. Because estimates are off, T3 corrects programmatic scrolls against the real DOM for up to 60 frames ([`useTimelinePositionRestore.ts:8-53`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelinePositionRestore.ts#L8-L53)).
- **Rows pinned as mounted** (`alwaysRender`): rows covered by a text selection, since recycling would move the selection's ends ([`MessagesTimeline.tsx:1889-1895`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L1889-L1895)); the first and last messages, so screen-reader heading navigation can wrap; a cited row, a full-screen row, and rows playing audio ([`MessagesTimeline.tsx:904-928`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L904-L928)).
- **Memory:** a new `keyExtractor` per mount, so LegendList's size cache can be garbage-collected ([`MessagesTimeline.tsx:484-486`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L484-L486)).
- Native browser scroll anchoring is off (`[overflow-anchor:none]`, [`MessagesTimeline.tsx:1774`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L1774)); the list does its own.
- The side minimap's updates are batched per animation frame and written to DOM attributes instead of React state ([`MessagesTimeline.tsx:960-1032`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L960-L1032)).

### 1.2 The streaming row

The main trick:

- The chat screen reads "quiet" versions of the Conversation that don't change on text deltas ([`entities.ts:280-289`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/state/entities.ts#L280-L289), [`models.ts:73-85`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/state/models.ts#L73-L85)).
- The timeline reads a list that holds its previous value while only assistant text has changed ([`threadDetail.ts:397-409`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/state/threadDetail.ts#L397-L409)).
- Each assistant row subscribes to just its own text ([`threadDetail.ts:411-421`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/state/threadDetail.ts#L411-L421), [`TimelineAssistantRows.tsx:33-45`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/TimelineAssistantRows.tsx#L33-L45)).

So a text delta re-renders one row; the screen, the list and the other rows do nothing ([`ThreadTimeline.tsx:14-19`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ThreadTimeline.tsx#L14-L19)). New blocks fade in with a CSS opacity transition that respects reduced motion and isn't replayed when a row remounts ([`index.css:2427-2443`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/index.css#L2427-L2443), [`ChatMarkdown.tsx:2285-2292`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/ChatMarkdown.tsx#L2285-L2292)).

### 1.3 Batching tokens

- **Provider to server:** deltas are coalesced every 50 ms in the Codex adapter ([`CodexAdapterV2.ts:336`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L336)), to avoid a database write per token ([`CodexAdapterV2.ts:4500`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L4500)). Database commits are batched too (64 events, 1 MiB, 100 ms; [`ProviderCommitBatch.ts:15-18`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/server/src/orchestration-v2/ProviderCommitBatch.ts#L15-L18)).
- **Server to screen:** `responseStreamingMode` is `"paragraph"` by default ([`settings.ts:1206`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/contracts/src/settings.ts#L1206), [`settings.ts:1472-1473`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/contracts/src/settings.ts#L1472-L1473)). It delivers at Markdown boundaries, at most every **400 ms**, and flushes whatever is held after **800 ms** of silence ([`assistantStreaming.ts:216-220`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/server/src/orchestration-v2/assistantStreaming.ts#L216-L220), [`assistantStreaming.ts:176`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/server/src/orchestration-v2/assistantStreaming.ts#L176), [`assistantStreaming.ts:268`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/server/src/orchestration-v2/assistantStreaming.ts#L268)). The other mode, `"turn"`, holds the text until it's complete.
- **Client:** whatever has arrived is applied in one state update, and a batch that changes nothing keeps the same state object ([`threads.ts:1631`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/state/threads.ts#L1631), [`threads.ts:749`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/state/threads.ts#L749)). A replay after reconnecting renders once ([`threads.ts:876`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/state/threads.ts#L876)).
- I found no client-side `requestAnimationFrame` or timer throttle on text *(not found)*.

For Sahm, the matching knob is the AI SDK's `useChat` option [`throttle`](https://github.com/vercel/ai/blob/f8c7da41b65fd473397384dec47013fad0afbdcd/content/docs/07-reference/02-ai-sdk-ui/01-use-chat.mdx), which slows re-renders without slowing the stream. Sahm doesn't set it today. (Doc read from the repo's `main`; check it exists in the installed version.)

### 1.4 Memoisation and stable rows

- React Compiler is on for every file ([`vite.config.ts:437`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/vite.config.ts#L437)), and a lint rule bans `useMemo`/`useCallback` ([`10_web-ui.md:84-95`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/internals/10_web-ui.md#L84-L95)).
- Rows are derived from the data, then compared with the previous ones; an unchanged row keeps the same object so its component skips rendering ([`MessagesTimeline.logic.ts:2996-3016`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.logic.ts#L2996-L3016), [`useTimelineRows.ts:129`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelineRows.ts#L129)).
- Fast path: if only streamed text changed, just those rows are patched instead of deriving the whole list again ([`MessagesTimeline.logic.ts:2806`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.logic.ts#L2806)), cached by input identity ([`useTimelineRows.ts:83`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelineRows.ts#L83)).
- Shared row data and fast-changing activity data are two separate contexts ([`timelineRowContext.ts:126-128`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/timelineRowContext.ts#L126-L128)), and per-event run timestamps are kept out of the shared one ([`MessagesTimeline.tsx:815-816`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L815-L816)).

### 1.5 State store and selectors

Server data lives in Effect atoms (`@effect/atom-react`), derived into the narrow views above. UI state such as drafts is in Zustand 5 ([`package.json:92`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/package.json#L92), [`composerDraftStore.ts:4690`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/composerDraftStore.ts#L4690)). Follow-scroll state sits in an external store read with `useSyncExternalStore`, so scrolling doesn't re-render the chat screen ([`useTimelineFollow.ts:96`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelineFollow.ts#L96), [`useTimelineFollow.ts:206`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelineFollow.ts#L206)).

### 1.6 Markdown

- While streaming, the text is cut into Blocks and each is a memoised component keyed by index. Every Block but the last is cached ([`ChatMarkdown.tsx:2293-2298`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/ChatMarkdown.tsx#L2293-L2298), [`ChatMarkdown.tsx:2328-2337`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/ChatMarkdown.tsx#L2328-L2337)). This is the idea in ADR 0004.
- The splitter cuts only at blank lines that close every open block. It gives up and renders the whole text for syntax that reaches across Blocks: footnotes, raw HTML, display math, reference definitions, some headings, and others ([`markdownStreamBlocks.ts:48-61`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/markdownStreamBlocks.ts#L48-L61)). *(Inferred: an Answer with display math loses the per-Block saving while it streams.)*
- Parsed elements are kept in a module-level cache of up to 500,000 source characters, so a row scrolled back into view isn't parsed again; its comment says parsing is most of the cost ([`markdownRenderer.ts:18-45`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/markdownRenderer.ts#L18-L45)). Streaming prefixes aren't cached ([`ChatMarkdown.tsx:2255-2263`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/ChatMarkdown.tsx#L2255-L2263)).
- The parser is a WASM one, `@pierre/words`, not remark ([`wordsHast.ts:1-7`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/markdown/wordsHast.ts#L1-L7)). It runs on the main thread *(inferred)*.
- No step that repairs half-written syntax, like Sahm's Repair, turned up *(not found)*. The 400 ms paragraph delivery probably hides most of the need *(inferred)*. It does detect an unclosed code fence ([`MarkdownCodeBlock.logic.ts:47`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownCodeBlock.logic.ts#L47)).

### 1.7 Code highlighting and diagrams

- Code is highlighted **while it streams**, incrementally: a stream tokenizer keeps finished lines, and each line is a memoised component ([`MarkdownCodeBlock.tsx:324-344`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownCodeBlock.tsx#L324-L344), [`incrementalHighlighting.ts:64-85`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/lib/incrementalHighlighting.ts#L64-L85), [`HighlightedCodeLines.tsx:20-28`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/HighlightedCodeLines.tsx#L20-L28)).
- Finished blocks are cached as HTML (500 entries, 50 MB; [`MarkdownCodeBlock.tsx:31-37`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownCodeBlock.tsx#L31-L37), [`MarkdownCodeBlock.tsx:355-363`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownCodeBlock.tsx#L355-L363)). A block that has streamed keeps its line-by-line renderer, so switching doesn't clear a text selection ([`MarkdownCodeBlock.tsx:289-292`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownCodeBlock.tsx#L289-L292)).
- The highlighter is "highlights" (WASM lexers; the comment claims 10 to 40 times faster than Shiki on large files), loaded lazily per language with Suspense ([`syntaxHighlighting.ts:11-16`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/lib/syntaxHighlighting.ts#L11-L16), [`MarkdownCodeBlock.tsx:332`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownCodeBlock.tsx#L332)).
- Chat code highlighting runs on the main thread; the Web Worker pool is for diffs ([`DiffWorkerPoolProvider.tsx:23-26`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/DiffWorkerPoolProvider.tsx#L23-L26)) *(inferred from imports)*.
- Diagrams use `pele`, not Mermaid, loaded only when needed; KaTeX too. SVG is sanitised with DOMPurify and failures offer Retry ([`MermaidDiagram.tsx:18-24`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MermaidDiagram.tsx#L18-L24), [`MermaidDiagram.tsx:50`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MermaidDiagram.tsx#L50), [`MermaidDiagram.tsx:160-170`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MermaidDiagram.tsx#L160-L170), [`MermaidDiagram.tsx:312-314`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MermaidDiagram.tsx#L312-L314)).

### 1.8 Follow-scroll and anchoring

- **Scroll up mid-stream:** follow is a small state machine (following or released). It releases only on a real user action: wheel up, keys, scrollbar drag, touch away from the end. The reason given: streaming growth makes "am I at the end?" flicker false for a frame, and a false release never recovers ([`timelineViewport.ts:257-283`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/timelineViewport.ts#L257-L283), [`timelineViewport.ts:307`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/timelineViewport.ts#L307)).
- **Staying at the end** uses LegendList's `maintainScrollAtEnd`, turned off when released, while restoring a position, and in a few other cases ([`MessagesTimeline.tsx:1746-1756`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L1746-L1756)).
- **Sending** scrolls the new user message to near the **top** of the view, leaving room for the Answer below ([`useTimelineFollow.ts:377-384`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelineFollow.ts#L377-L384), [`timelineScrollAnchoring.ts:38-40`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/timelineScrollAnchoring.ts#L38-L40)).
- **Jump to bottom:** a "Scroll to end" button, shown after a 150 ms debounce ([`TimelineOverlays.tsx:27-46`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/TimelineOverlays.tsx#L27-L46), [`useTimelineFollow.ts:68`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelineFollow.ts#L68), [`ChatView.tsx:4180-4181`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/ChatView.tsx#L4180-L4181)).
- A composer that grows while following scrolls the list so it doesn't cover the last rows ([`useTimelineFollow.ts:334-342`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelineFollow.ts#L334-L342)).
- **Loading older Messages:** the visible content is held in place ([`MessagesTimeline.tsx:955-958`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L955-L958)). Expanding a fold anchors the content too ([`MessagesTimeline.tsx:548-553`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L548-L553)).
- **Switching Conversations:** each one's position (row, offset within it, open folds) is remembered, for the last 100, and restored; the list instance is reused ([`timelineScrollAnchoring.ts:94-130`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/timelineScrollAnchoring.ts#L94-L130), [`useTimelinePositionRestore.ts:54`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelinePositionRestore.ts#L54)). A remembered timeline shows while the real one loads ([`ThreadTimeline.tsx:39-60`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ThreadTimeline.tsx#L39-L60)).
- **Width changes** (resizing) keep the line you were reading, found by caret position ([`preserveReadingPosition.ts:32-71`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/lib/preserveReadingPosition.ts#L32-L71)).

For comparison, TanStack Virtual (Sahm's planned library) now documents [`anchorTo: 'end'` and `followOnAppend`](https://github.com/TanStack/virtual/blob/0741dc6fc67a7103e7012d66fc7276d915bd7a8b/docs/chat.md) for this: stable on prepend, pinned while the last item grows. LegendList's equivalents are in its [README](https://github.com/LegendApp/legend-list/blob/8ac8fd1af7a247fd478e895355b87ea54c370a80/README.md). Both are the libraries' `main` docs, not pinned versions.

### 1.9 Folding and long Messages

- Finished agent work (tool runs, retries, thinking) is folded into single rows; folded entries aren't in the list data at all ([`MessagesTimeline.logic.ts:586-645`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.logic.ts#L586-L645), [`MessagesTimeline.logic.ts:2146`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.logic.ts#L2146)).
- Long **user** messages are clipped at 11rem with "Show full message", only when that hides at least half ([`useTallEnoughToFold.ts`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTallEnoughToFold.ts), [`TimelineUserMessageRow.tsx:1280-1329`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/TimelineUserMessageRow.tsx#L1280-L1329)).
- Long **assistant** answers aren't folded *(not found)*.

### 1.10 History loading and persistence

- The server sends a first window of 10 user turns, 75 items or 1 MiB ([`threadHistoryPaging.ts:27-30`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/server/src/orchestration-v2/threadHistoryPaging.ts#L27-L30)); older pages are 40 turns, 150 items or 2 MiB ([`threadHistoryPaging.ts:40-46`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/server/src/orchestration-v2/threadHistoryPaging.ts#L40-L46)).
- Older pages load before you reach the top: 1.25 screens ahead (700 to 2400 px), plus 0.6 s of scroll speed, at most 4 in a row ([`threadHistoryAutoLoad.ts:110-116`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/state/threadHistoryAutoLoad.ts#L110-L116)). Manual "Load earlier turns" dividers are the fallback ([`MessagesTimeline.tsx:1816-1850`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L1816-L1850)).
- Conversations are cached in IndexedDB ([`storage.ts:181-200`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/connection/storage.ts#L181-L200)), saved at most every 2 minutes because each save rewrites the whole snapshot ([`threads.ts:432-434`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/state/threads.ts#L432-L434)).
- Hovering a Conversation for 150 ms, or pressing on it, preloads it ([`useThreadIntentPrefetch.ts:7-50`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/sidebar/useThreadIntentPrefetch.ts#L7-L50)). Unused ones are dropped from memory after 5 minutes ([`threadRetention.ts:1`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/state/threadRetention.ts#L1)).

### 1.11 Benchmarks and tests

- A client benchmark script times thread switching, typing in the composer and scrolling a long thread, with React render counts (`--renders`), leak detection (`--soak`) and CPU profiles (`--trace`) ([`16_performance-regressions.md:80-128`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/internals/16_performance-regressions.md#L80-L128), [`client-metrics.ts:921-923`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/scripts/metrics/web/client-metrics.ts#L921-L923)).
- CI enforces payload size budgets ([`16_performance-regressions.md:23-30`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/internals/16_performance-regressions.md#L23-L30)).
- Behaviour tests cover the splitter, the parse cache, follow-scroll, position restore and incremental highlighting, e.g. [`markdownStreamBlocks.test.ts:63`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/markdownStreamBlocks.test.ts#L63), [`timelineViewport.test.ts`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/timelineViewport.test.ts), [`useTimelinePositionRestore.test.ts`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelinePositionRestore.test.ts), [`incrementalHighlighting.test.ts`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/lib/incrementalHighlighting.test.ts).
- I found no published performance numbers *(not found)*.

---

## 2. What the chat text area can do

Fit lines read: **who it's for** · needs · RTL/IME risk · cost. Cost is a rough guess for Sahm: **S** under half a day, **M** one to two days, **L** more.

Sahm today has a textarea with `dir="auto"`, Enter to send, Shift+Enter, an `isComposing` guard, and a Send button that becomes Stop (`apps/web/modules/chat/components/composer.tsx`).

### 2.1 Editor

**Rich Markdown editor.** Markdown styles itself as you type and shows raw markers when the cursor enters it; lists continue, Tab indents, code blocks have a language picker; can be switched off ([`composer.md:10-17`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L10-L17)). Tiptap 3 on ProseMirror ([`ComposerPromptEditorTiptap.tsx:1117`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/ComposerPromptEditorTiptap.tsx#L1117), [`ComposerPromptEditorTiptap.tsx:1556`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/ComposerPromptEditorTiptap.tsx#L1556)).
*Fit:* nice for any chat, mostly valued by people writing code · Tiptap · IME and bidi in a rich editor need real work; T3 carries several fixes · **L**.

**Length limit.** 120,000 characters, with a plural-aware message saying how far over you are ([`composerSubmission.ts:15-37`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/composerSubmission.ts#L15-L37), [`chatAttachment.ts:14`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/contracts/src/chatAttachment.ts#L14)).
*Fit:* any chat · a chosen limit · Arabic needs all six plural forms · **S**.

### 2.2 Sending while an Answer streams

**Stop.** A Stop button that shows "Stopping…" until it takes effect, and once it lands, ignores clicks on whatever takes its place for 500 ms, so a repeat click can't trigger it ([`ComposerPrimaryActions.tsx:99-101`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerPrimaryActions.tsx#L99-L101), [`ComposerPrimaryActions.tsx:112-181`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerPrimaryActions.tsx#L112-L181)).
*Fit:* any chat; Sahm has Stop, the click guard is the new bit · nothing · none · **S**.

**Queue and Steer.** You can keep typing and sending. Queue holds the message for the next turn; Steer injects it into the running one; Cmd/Ctrl+Enter does the other one ([`composer.md:38-52`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L38-L52), [`ComposerPrimaryActions.tsx:405-439`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerPrimaryActions.tsx#L405-L439)).
*Fit:* Queue is useful anywhere; Steer is agent-specific · a client-side queue · none · **M** (Queue only).

**Queued message list.** Queued messages show with Send now, Edit and Remove; Option/Alt+Up edits the latest; stopping pauses the queue ([`composer.md:156-164`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L156-L164), [`QueuedRunsControl.tsx:319-400`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/QueuedRunsControl.tsx#L319-L400), [`useQueuedRunEdit.ts:225`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useQueuedRunEdit.ts#L225)).
*Fit:* only with Queue · Queue · none · **M**.

**Optimistic user message.** Your message appears at once, before the server confirms it ([`optimisticUserMessages.ts:30-55`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/optimisticUserMessages.ts#L30-L55)).
*Fit:* AI SDK's `useChat` already does this *(inferred)* · nothing · none · **none**.

**Configurable send key.** Enter or Cmd/Ctrl+Enter; Shift+Enter is always a new line ([`keybindings.md:25`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/keybindings.md#L25)).
*Fit:* any chat · a setting · keep the IME guard on both · **S**.

### 2.3 Drafts, stash, history, suggestions

**Per-Conversation drafts.** Switch away and your unsent text is still there, also after a reload. Zustand persisted to browser storage, written 300 ms after typing stops and flushed on page close, merged across tabs ([`composerDraftStore.ts:120-128`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/composerDraftStore.ts#L120-L128), [`composerDraftStore.ts:250`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/composerDraftStore.ts#L250), [`composerDraftStore.ts:4690`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/composerDraftStore.ts#L4690)).
*Fit:* very useful for a browser-only chat · Phase 6 Conversation list · none · **S**.

**Prompt stash.** Cmd/Ctrl+S puts the draft aside; again on an empty composer brings it back; up to 100 ([`composer.md:103-108`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L103-L108), [`promptStashStore.ts:16-18`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/promptStashStore.ts#L16-L18), [`useComposerStash.ts:99`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useComposerStash.ts#L99)).
*Fit:* power-user feature · browser storage · none · **S**.

**Prompt history.** ArrowUp in an empty composer recalls earlier prompts; ArrowDown goes forward ([`composer.md:82-84`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L82-L84), [`composerCommandKey.ts:149-215`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/composerCommandKey.ts#L149-L215)).
*Fit:* any chat · the Conversation's Messages · skip while composing, as they do ([`composerCommandKey.ts:153`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/composerCommandKey.ts#L153)) · **S**.

**Suggested next prompt** (off by default). Grey predicted text in the empty composer; Tab or Right accepts, Esc dismisses ([`composer.md:86-92`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L86-L92), [`usePromptSuggestion.ts:54-70`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/usePromptSuggestion.ts#L54-L70)).
*Fit:* any AI chat, but costs a Model call (a Demo mode script could fake it) · API key · "Right accepts" should flip in RTL · **M**.

### 2.4 Attachments, paste, drop

**Attachments.** Up to 100 files: images to 10 MiB (HEIC converted, large ones resized), other files to 50 MiB; thumbnails and inline chips; upload starts at once ([`composer.md:19-29`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L19-L29), [`chatAttachment.ts:15-18`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/contracts/src/chatAttachment.ts#L15-L18), [`imageCompression.ts`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/lib/imageCompression.ts), [`ComposerAttachmentStrip.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerAttachmentStrip.tsx)).
*Fit:* useful for any AI chat · multimodal Models, a way to send files with no server storage (inline data URLs, size-limited) · file names need `<bdi>` · **M** (images only), **L** (all).

**Large paste becomes a file.** Pasting 32 KiB or more turns into a text attachment; Cmd/Ctrl+Shift+V keeps it inline ([`composer.md:8`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L8), [`textPaste.ts:1`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/textPaste.ts#L1), [`useComposerAttachmentIntake.ts:602`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useComposerAttachmentIntake.ts#L602)).
*Fit:* any chat with attachments · attachments · none · **S** after attachments.

**Drag and drop.** Drop files on the composer; also folders (desktop) and Conversations from the sidebar ([`ChatComposer.tsx:4384-4400`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ChatComposer.tsx#L4384-L4400), [`composer.md:31-34`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L31-L34)).
*Fit:* files: any chat; folders: agent-specific · attachments · none · **S**.

**Paste or type anywhere.** Paste or start typing with nothing focused and it goes to the composer ([`usePasteToFocusComposer.ts:14`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/usePasteToFocusComposer.ts#L14), [`composerFocusRedirect.ts:99-127`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/composerFocusRedirect.ts#L99-L127)).
*Fit:* any chat · nothing · check that an IME's first keystroke isn't lost *(inferred risk)* · **S**.

### 2.5 Mentions and commands

**Slash commands.** `/` opens a menu: `/model`, `/side`, `/clear`, `/compact`, `/goal`, provider commands ([`composer.md:166-184`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L166-L184), [`composer-logic.ts:285-320`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/composer-logic.ts#L285-L320), [`useComposerMenuItems.ts:267-343`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useComposerMenuItems.ts#L267-L343)).
*Fit:* a few (`/model`, `/clear`) would work; most are agent-specific · a menu component · RTL menu placement; Arabic command names need a decision · **M**.

**Skills** with `$` (any currency sign; [`composer-logic.ts:300`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/composer-logic.ts#L300)).
*Fit:* agent-specific · skills · none · skip.

**`@` mentions** of files, threads, projects and models; `#` of pull requests; each becomes a chip ([`composer.md:186-194`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L186-L194), [`composer-logic.ts:29`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/composer-logic.ts#L29)).
*Fit:* agent-specific; only "mention another Conversation" would translate · rich editor · chips in mixed-direction text are hard · **L**.

**Quote a selection.** Select text in an Answer, press Cite, and it becomes a quoted chip you can comment on ([`composer.md:75-80`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L75-L80), [`AssistantSelectionToolbar.tsx:239-263`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/AssistantSelectionToolbar.tsx#L239-L263)).
*Fit:* very useful for any AI chat (naming note: "Citation" already means something else in `GLOSSARY.md`) · selection toolbar · quoted text needs its own direction · **M**.

### 2.6 Menus and pickers

**Model picker** with search and favourites, plus Effort and other options; keyboard driven ([`ProviderModelPicker.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ProviderModelPicker.tsx), [`ModelPickerContent.tsx:149-155`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ModelPickerContent.tsx#L149-L155), [`ComposerModelEffort.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerModelEffort.tsx), [`TraitsPicker.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/TraitsPicker.tsx), [`keybindings.md:27`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/keybindings.md#L27)).
*Fit:* Sahm gets Model and Effort pickers in Phase 2.5; search and favourites are extras · more Models · Left/Right key navigation should flip in RTL · **S**.

**Compact controls menu** on narrow screens ([`CompactComposerControlsMenu.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/CompactComposerControlsMenu.tsx)).
*Fit:* any chat on phones · a menu · none · **S**.

**Permission, branch, workspace and host pickers** ([`composerShortcuts.ts:8-18`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/composerShortcuts.ts#L8-L18)).
*Fit:* agent-specific · a workspace · none · skip.

### 2.7 Shortcuts

All remappable, each with a context condition. The defaults most relevant here: Cmd/Ctrl+K command palette, Cmd/Ctrl+F find, Cmd/Ctrl+S stash, Cmd/Ctrl+Shift+O new chat, Cmd/Ctrl+Shift+M model picker, Cmd/Ctrl+Shift+[ and ] previous and next Conversation, Cmd/Ctrl+Shift+D dictation ([`keybindings.ts:76-146`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/shared/src/keybindings.ts#L76-L146), [`keybindings.md`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/keybindings.md)). PageUp and PageDown in the composer scroll the chat ([`useTimelineFollow.ts:285-303`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelineFollow.ts#L285-L303)).
*Fit:* a fixed handful is useful; remapping is overkill · Phase 6 · `[` `]` and symbol keys are awkward on Arabic layouts *(inferred)* · **S** fixed, **L** remappable.

### 2.8 Voice

**Dictation.** A mic button records (up to 5 minutes) and puts the transcript in the draft; Esc discards; Send finishes and submits. Transcription is local, on your own server, or a cloud provider ([`voice-input.md:1-37`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/voice-input.md#L1-L37), [`ComposerSpeechButton.tsx:122-260`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerSpeechButton.tsx#L122-L260), [`browserVoiceInput.ts`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/speech/browserVoiceInput.ts)).
*Fit:* useful, especially on phones and for Arabic · a transcription service with the user's API key, or the browser's speech API · Arabic dialect quality · **M**.

**Read aloud.** Reads an Answer with the current word highlighted and a small player ([`composer.md:110-148`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L110-L148), [`readAloud.ts`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/speech/readAloud.ts), [`ReadAloudBar.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ReadAloudBar.tsx)).
*Fit:* nice for accessibility · a speech voice · T3 notes non-Latin word timing is only estimated · **S** with the browser's voices and no highlighting, **L** like theirs.

### 2.9 Context meter

A bar of used versus maximum tokens with a mark where auto-compaction happens. It lives in the thread details panel, off by default, not in the composer ([`ThreadDetailsUsage.tsx:184-216`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ThreadDetailsUsage.tsx#L184-L216), [`composer.md:175`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L175)). Plan usage limits show separately ([`ComposerUsageLimits.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerUsageLimits.tsx)).
*Fit:* marginal for a demo chat · token usage from the Provider, so Live mode only · number formatting per locale · **S**.

### 2.10 Editing and resending

**Edit from here.** Rewinds the Conversation to before one of your messages and puts it back in the composer, optionally reverting files ([`composer.md:94-101`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L94-L101), [`TimelineUserMessageRow.tsx:1251-1256`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/TimelineUserMessageRow.tsx#L1251-L1256), [`useTimelineRewind.ts:63`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useTimelineRewind.ts#L63)).
*Fit:* very useful for any AI chat, and simple with client-side history · `setMessages` and resend · none · **S**.

### 2.11 Approvals and questions

**Approval buttons** in the composer area: Cancel, Decline, Always allow this session, Approve ([`ComposerPendingApprovalActions.tsx:27-40`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerPendingApprovalActions.tsx#L27-L40)).
*Fit:* agent-specific · Tool calls that need consent · none · skip.

**Questions with options**, answered by click or number key ([`ComposerPendingUserInputPanel.tsx:173-200`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerPendingUserInputPanel.tsx#L173-L200), [`ComposerPendingUserInputPanel.tsx:356`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerPendingUserInputPanel.tsx#L356)).
*Fit:* possible as a Demo mode Tool call · a new tool · Arabic keyboards may send Arabic-Indic digits, which their parse wouldn't match *(inferred)* · **M**.

**Typing guard.** A request that arrives while you type waits until you pause for 1.5 s, so a keystroke can't answer it by accident ([`composerTypingGuard.ts:1`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/composerTypingGuard.ts#L1)).
*Fit:* only with such prompts · the above · none · **S**.

### 2.12 Mobile web and IME

**Keyboard handling.** `interactive-widget=resizes-content` and `viewport-fit=cover` ([`index.html:6-7`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/index.html#L6-L7)), plus `visualViewport` detection of the on-screen keyboard ([`softwareKeyboard.ts:10-50`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/lib/softwareKeyboard.ts#L10-L50)).
*Fit:* matches Phase 4 · nothing · none · **S**.

**Collapsed composer** on small screens until focused ([`ChatComposer.tsx:1300-1305`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ChatComposer.tsx#L1300-L1305)).
*Fit:* any chat on phones · nothing · none · **S**.

**Native apps:** the on-screen Return key inserts a new line ([`keybindings.md:45-46`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/keybindings.md#L45-L46)); messages can queue offline ([`composer.md:54-56`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/composer.md#L54-L56)).
*Fit:* relevant to Phase 7 · Expo · none · **S** / **M**.

**IME guards.** Enter is ignored when `isComposing` **or `keyCode === 229`** ([`ComposerPromptEditorTiptap.tsx:1711`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/ComposerPromptEditorTiptap.tsx#L1711), [`composerCommandKey.ts:258`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/composerCommandKey.ts#L258)); Escape and arrow shortcuts check it too ([`ChatComposer.tsx:2919`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ChatComposer.tsx#L2919), [`composerCommandKey.ts:153`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/composerCommandKey.ts#L153)).
*Fit:* directly useful: Sahm checks `isComposing` and composition events but not 229 (from general knowledge, not T3's source: Safari can report the Enter that ends a composition with `isComposing` false and `keyCode` 229) · nothing · this is the IME fix · **S**.

### 2.13 Accessibility and direction

**ARIA.** The editor is a multiline textbox wired to its suggestion list (`aria-autocomplete`, `aria-controls`, `aria-activedescendant`); options set `aria-selected` ([`ComposerPromptEditorTiptap.tsx:1414-1434`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/ComposerPromptEditorTiptap.tsx#L1414-L1434), [`ComposerCommandMenu.tsx:314`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ComposerCommandMenu.tsx#L314)).
*Fit:* needed with any suggestion menu · a menu · none · **S**.

**Direction per line.** Each block of the draft gets its own direction by majority of words; lines with no letters inherit the one above; code stays LTR ([`composer-text-direction.ts:20-65`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/composer-text-direction.ts#L20-L65), [`textDirection.ts:36-59`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/shared/src/textDirection.ts#L36-L59)).
*Fit:* directly relevant to a bilingual chat; a textarea can only have one direction · rich editor · this is the RTL fix, but conflicts with our rule (section 4) · **S** for whole-draft majority, **L** per line.

---

## 3. What else around the chat helps

### 3.1 Message actions

**Copy**, with a check mark and an error toast; user messages also "Copy prompt link" ([`MessageCopyButton.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessageCopyButton.tsx), [`TimelineUserMessageRow.tsx:938-953`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/TimelineUserMessageRow.tsx#L938-L953)).
*Fit:* Sahm has copy; links need addressable Messages · nothing · none · **S**.

**Fork from this response** starts a new Conversation from that point; **Reply to this response** quotes it ([`TimelineAssistantRows.tsx:185-190`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/TimelineAssistantRows.tsx#L185-L190), [`TimelineAssistantRows.tsx:310-315`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/TimelineAssistantRows.tsx#L310-L315)).
*Fit:* both useful for any AI chat · Phase 6 Conversation list · none · **S** each.

**Selection toolbar:** Cite, Ask in side chat, Read from here ([`AssistantSelectionToolbar.tsx:239-263`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/AssistantSelectionToolbar.tsx#L239-L263)).
*Fit:* Cite is general; the others depend on side chats and speech · toolbar · position it by logical side · **M**.

**Side chats** (`/side`): a temporary branch beside the main Conversation, with "Add to chat" to bring a result back ([`thread-sidebar.md:128-136`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/thread-sidebar.md#L128-L136)).
*Fit:* general idea, heavy to build · multiple Conversations on screen · panel must mirror · **L**.

**Code block actions:** wrap toggle, copy, run in terminal (refused if the code has hidden or bidi control characters) ([`MarkdownCodeBlock.tsx:132-270`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownCodeBlock.tsx#L132-L270), [`MarkdownCodeBlock.tsx:181-183`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownCodeBlock.tsx#L181-L183)). Frames are forced `dir="ltr"` ([`MarkdownCodeBlock.tsx:66`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownCodeBlock.tsx#L66)).
*Fit:* wrap and copy fit Phase 3; run is agent-specific · nothing · LTR island, as we plan · **S**.

**Table copy** and export as image ([`MarkdownTable.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownTable.tsx), [`tablePng.ts`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/tablePng.ts)).
*Fit:* nice for any AI chat · nothing · exported image must keep direction · **S** copy, **M** image.

### 3.2 Timestamps

Shown under Messages, with the date only when it isn't today, a full tooltip, and a 12/24-hour setting ([`timestampFormat.ts:156`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/timestampFormat.ts#L156), [`timestampFormat.ts:271`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/timestampFormat.ts#L271), [`TimelineAssistantRows.tsx:266-268`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/TimelineAssistantRows.tsx#L266-L268)).
*Fit:* any chat · timestamps stored with Messages · `Intl` formatting and digit choice per UI locale · **S**.

### 3.3 Moving around

**Minimap.** A thin rail with one mark per user message; hover previews, click jumps ([`TimelineMinimap.tsx:36`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/TimelineMinimap.tsx#L36), [`timelineMinimapItems.ts:24`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/timelineMinimapItems.ts#L24), [`MessagesTimeline.tsx:1780-1796`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L1780-L1796)).
*Fit:* useful in long Conversations · virtualiser's scroll-to-index · must move to the other side in RTL · **M**.

**Find in conversation** (Cmd/Ctrl+F). A find bar with a match count that searches every message in the thread, loaded or not, by asking the server; matches are highlighted with the CSS Custom Highlight API ([`keybindings.md:38`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/keybindings.md#L38), [`useThreadFind.ts:77-85`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useThreadFind.ts#L77-L85), [`ThreadFindBar.tsx:73-110`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ThreadFindBar.tsx#L73-L110), [`threadFindHighlights.ts:439-446`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/threadFindHighlights.ts#L439-L446)).
*Fit:* matters **because** virtualisation breaks the browser's own find · own search over Message text · Arabic needs normalisation (diacritics, alef forms) *(inferred)* · **M**.

**Command palette** (Cmd/Ctrl+K). Jump to recent Conversations, search titles and message text, run actions (`>` for actions only) ([`thread-sidebar.md:99`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/thread-sidebar.md#L99), [`CommandPalette.tsx:611`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/CommandPalette.tsx#L611), [`CommandPalette.logic.ts:636`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/CommandPalette.logic.ts#L636), [`CommandPalette.logic.ts:862-874`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/CommandPalette.logic.ts#L862-L874)).
*Fit:* useful once there's history · Conversation list, a command component · Arabic search normalisation · **M**.

**Keyboard areas.** F6 cycles sidebar, chat, composer and panels; each remembers focus ([`keyboard-focus.md`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/keyboard-focus.md)).
*Fit:* good accessibility, more than a two-area app needs · nothing · none · **S**.

### 3.4 Conversation list

Pin, drag to reorder, rename (F2), regenerate title, archive, snooze, "settle" (done for now), and a 5-second Undo ([`thread-sidebar.md:34-40`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/thread-sidebar.md#L34-L40), [`thread-sidebar.md:69-75`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/thread-sidebar.md#L69-L75), [`keyboard-focus.md`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/docs/user/keyboard-focus.md), [`SidebarThreadRow.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/sidebar/SidebarThreadRow.tsx)).
*Fit:* rename (already planned), pin and Undo are general; snooze and settle are for long-running agents · Phase 6 sidebar · drag and swipe directions · **S** pin and Undo, **M** reorder.

**Automatic titles** *(inferred from "Regenerate title")*.
*Fit:* any AI chat · a Model call in Live mode, a script or first line in Demo mode · none · **S**.

### 3.5 Empty states

"Send a message to start the conversation." ([`MessagesTimeline.tsx:1697`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MessagesTimeline.tsx#L1697)), "Pick a thread to continue" ([`NoActiveThreadState.tsx:29`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/NoActiveThreadState.tsx#L29)), and a large headline with a project picker for a new thread ([`DraftHeroHeadline.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/DraftHeroHeadline.tsx)). No Starter suggestion chips *(not found)*.
*Fit:* Sahm's plan with Starter suggestions already goes further · nothing · none · none.

### 3.6 Errors and reconnecting

**Error banner** above the chat: pulls the readable message out of a JSON error, expandable, dismissable for the session ([`ThreadErrorBanner.tsx:35-80`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ThreadErrorBanner.tsx#L35-L80)). Usage limits get their own recovery banner ([`UsageLimitRecoveryBanner.tsx`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/UsageLimitRecoveryBanner.tsx)).
*Fit:* Sahm maps errors to Error codes instead, which suits translation better · Phase 2.5 · never show raw English Provider text unisolated in Arabic · **S**.

**Reconnect.** Retries with exponential backoff and jitter (1 s up to 5 min, reset after 30 s of stability), watches online/offline, and shows "is reconnecting" or "is offline" after a short grace period with a retry button ([`supervisor.ts:53-55`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/connection/supervisor.ts#L53-L55), [`supervisor.ts:96`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/connection/supervisor.ts#L96), [`supervisor.ts:234`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/client-runtime/src/connection/supervisor.ts#L234), [`platform.ts:73-94`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/connection/platform.ts#L73-L94), [`useSystemComposerBanners.tsx:86-91`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useSystemComposerBanners.tsx#L86-L91), [`useSystemComposerBanners.tsx:189-215`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/useSystemComposerBanners.tsx#L189-L215)).
*Fit:* Sahm has no standing connection; only an offline notice and Retry apply. The AI SDK has stream resumption, but it needs server storage *(inferred)* · nothing · none · **S**.

### 3.7 Notifications

When a thread finishes, fails or needs input: nothing if you're watching it, an in-app toast if you're elsewhere in the app, a system notification if the window isn't focused; optional sound and a favicon badge ([`ThreadNotificationCoordinator.tsx:212-265`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/ThreadNotificationCoordinator.tsx#L212-L265), [`threadNotifications.ts:9-71`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/threadNotifications.ts#L9-L71)).
*Fit:* little value when Answers take seconds; maybe for long Reasoning · browser permission · none · **S**.

### 3.8 Screen reader announcements

Two polite live regions (one for messages, one for status) announce finished text and state changes, spaced so one doesn't cut off another: at least 2 s, or 50 ms per character up to 15 s ([`ThreadActivityAnnouncer.tsx:21-45`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ThreadActivityAnnouncer.tsx#L21-L45), [`ThreadActivityAnnouncer.tsx:183-187`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/ThreadActivityAnnouncer.tsx#L183-L187), [`announce.ts:43-65`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/lib/announce.ts#L43-L65)). They avoid `role="status"` because one screen reader dropped its updates.
*Fit:* directly relevant to Phase 6, and works with virtualisation where `role="log"` on the list may not *(inferred)* · nothing · set `lang` on the announced text so Arabic is read as Arabic · **S**.

### 3.9 Language and direction

The UI is translated into 10 languages, none right-to-left ([`gt.config.json:3`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/gt.config.json#L3)); I found no code setting the document direction *(not found)*, and chat components mix `pl-`/`pr-` with logical classes ([`MarkdownCodeBlock.tsx:74`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/MarkdownCodeBlock.tsx#L74)). Content direction is handled: majority vote per sentence then per text, with code and URLs ignored, because `dir="auto"` misreads Arabic that opens with an English term ([`textDirection.ts:36-59`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/packages/shared/src/textDirection.ts#L36-L59)); each top-level Markdown block gets its own direction and inline code is forced LTR ([`markdownTextDirection.ts:40-75`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/chat/markdownTextDirection.ts#L40-L75)).
*Fit:* the heuristic and per-Block direction are useful to a bilingual chat · `packages/shared` · see section 4 · **S** to **M**.

---

## 4. Where T3 Code differs from our plan and ADRs

| Topic | T3 Code | Sahm today | What's at stake |
| --- | --- | --- | --- |
| Virtualiser | LegendList; streaming row inside | Phase 4: TanStack Virtual, streaming Message outside | Their approach needs a list built for it; TanStack's `anchorTo: 'end'` may make "outside" unnecessary |
| Follow release | On user input | Phase 4: "only if the user is at the bottom", `ResizeObserver` | Position alone can misfire while text grows |
| After sending | New user message goes to the top | Phase 4 follows the bottom | A different reading experience |
| Delivery | Paragraph chunks every 400 ms by default | Token by token; Live block with Repair | Chunks are cheaper and hide broken syntax, but hide the effect Phase 3 is built to show |
| Block splitting | Blank lines; whole-text fallback; no Repair found | ADR 0004: per-Block, index keys, Repair on the Live block | Same core idea. Their fallback list is a useful set of test cases |
| Highlighting | Incremental while streaming | Phase 3: plain until the fence closes | Theirs looks better, costs more code |
| Parser, highlighter, diagrams | `@pierre/words`, "highlights", `pele` | remark, Shiki, Mermaid | Different libraries; ADR 0004 and 0005 don't depend on theirs |
| Direction | Majority vote, per block | `GLOSSARY.md`: Message direction is its first strong character | Their case (Arabic opening with an English term) renders LTR under our rule. Changing it changes the glossary and Phase 5's `detectDir` |
| Composer | Tiptap; stays open while streaming | Phase 4: textarea; "becomes Stop button" | Sahm already lets you type while it streams; only Queue would change behaviour |
| React and state | React Compiler, Effect atoms, Zustand | Phase 3: `React.memo`; plan 3.4: TanStack Query + Zustand | "Only the streaming row subscribes" can be done with a Zustand selector or by isolating `useChat` state *(inferred)* |
| Storage | Server database, IndexedDB cache | Browser only, localStorage | localStorage is small (about 5 MB) and synchronous; long Conversations or attachments would push towards IndexedDB |

## 5. What I couldn't confirm

- Nothing was run, so every description of behaviour and speed comes from source and docs.
- No published performance numbers.
- Library docs (AI SDK, TanStack Virtual, LegendList) were read from `main`, not from the versions either project installs. I didn't read LegendList's source or T3's patch to it.
- "Not found" claims: a Repair step, a client-side text throttle, folding of assistant answers, Starter suggestion chips, any RTL UI.
- Whether the main sidebar list is virtualised. A comment says its search results aren't ([`Sidebar.tsx:1497`](https://github.com/pingdotgg/t3code/blob/dea2bb39338957d27143fdf97f73678147972b08/apps/web/src/components/Sidebar.tsx#L1497)).
- The native mobile apps weren't examined beyond their docs.
- Fit lines, costs and RTL/IME risks are my estimates.
